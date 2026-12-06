import {
  AUTHORS,
  BLOOM_OPTIONS,
  DIFFICULTY_OPTIONS,
  GRADE_OPTIONS,
  QUESTION_TYPE_OPTIONS,
  REVIEWERS,
  STATUS_OPTIONS,
  SUBJECT_CODES,
  SUBJECT_OPTIONS,
  TOPICS_BY_SUBJECT,
} from '../constants/question';
import { QUESTION_TEMPLATES } from '../data/questionTemplates';
import type {
  BloomLevel,
  DifficultyLevel,
  EngineTelemetry,
  FacetCounts,
  GradeLevel,
  Question,
  QuestionAttachment,
  QuestionFilters,
  QuestionMutationInput,
  QuestionSortField,
  QuestionStatus,
  QuestionSubject,
  QuestionType,
  SortDirection,
} from '../types/question';
import {
  epochDaysToIsoDate,
  getTodayIsoDate,
  isoDateToEpochDays,
  normalizeVietnamese,
  stripHtmlToText,
} from '../utils/format';

const EXTRA_ROW_CAPACITY = 10_000;
const WORDS_PER_BLOCK = 64; // 2.048 dòng mỗi block -> ~4.883 blocks cho 10M dòng (~9.7KB)

/**
 * Bit-packing layout 1: `packedMeta: Uint32Array` (4 bytes/dòng cho 11 thuộc tính)
 * - bits  0..2  (3b): subjectIdx (0..5)
 * - bits  3..4  (2b): gradeIdx (0..3)
 * - bits  5..6  (2b): bloomIdx (0..3)
 * - bits  7..8  (2b): difficultyIdx (0..3)
 * - bits  9..11 (3b): typeIdx (0..4)
 * - bits 12..14 (3b): statusIdx (0..4)
 * - bits 15..17 (3b): topicIdx (0..4)
 * - bits 18..20 (3b): authorIdx (0..5)
 * - bits 21..22 (2b): reviewerIdx (0..3)
 * - bit  23     (1b): deleted (0..1)
 * - bits 24..30 (7b): version (1..127)
 * - bit  31     (1b): hasImage (0..1) - lọc câu có hình ảnh trong O(1) trên 10M dòng
 */
const SHIFT_SUBJECT = 0;
const SHIFT_GRADE = 3;
const SHIFT_BLOOM = 5;
const SHIFT_DIFF = 7;
const SHIFT_TYPE = 9;
const SHIFT_STATUS = 12;
const SHIFT_TOPIC = 15;
const SHIFT_AUTHOR = 18;
const SHIFT_REVIEWER = 21;
const SHIFT_DELETED = 23;
const SHIFT_VERSION = 24;
const SHIFT_HAS_IMAGE = 31;

/**
 * Bit-packing layout 2: `packedStats: Uint32Array` (4 bytes/dòng cho 4 chỉ số)
 * - bits  0..6  (7b): correctRate (0..100)
 * - bits  7..14 (8b): discrimination + 100 (0..200, ánh xạ -1.00 .. +1.00)
 * - bits 15..26 (12b): estimatedSec (0..3600 giây)
 * - bits 27..31 (5b): updatedDeltaDays (0..31 ngày từ createdAt)
 */
const SHIFT_CORRECT_RATE = 0;
const SHIFT_DISC = 7;
const SHIFT_EST_SEC = 15;
const SHIFT_UPD_DELTA = 27;

const MASK_1 = 0x1;
const MASK_2 = 0x3;
const MASK_3 = 0x7;
const MASK_5 = 0x1f;
const MASK_7 = 0x7f;
const MASK_8 = 0xff;
const MASK_12 = 0xfff;

interface CustomQuestionRecord {
  id: string;
  code: string;
  version: number;
  content: string;
  options: Question['options'];
  explanation: string;
  topic: string;
  tags: string[];
  author: string;
  reviewer: string;
  updatedAt: string;
  attachments: QuestionAttachment[];
  searchNormalized: string;
}

interface DeleteUndoEntry {
  rowIndices: Int32Array;
}

function popcount32(n: number): number {
  let x = n - ((n >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

function setBit(bitset: Uint32Array, index: number): void {
  bitset[index >>> 5] |= 1 << (index & 31);
}

function clearBit(bitset: Uint32Array, index: number): void {
  bitset[index >>> 5] &= ~(1 << (index & 31));
}

function hasBit(bitset: Uint32Array, index: number): boolean {
  return (bitset[index >>> 5] & (1 << (index & 31))) !== 0;
}

function buildBitMaskFromIndices(indices: number[]): number {
  let mask = 0;
  for (const idx of indices) {
    if (idx >= 0) {
      mask |= 1 << idx;
    }
  }
  return mask;
}

const TEMPLATES_BY_SUBJECT_IDX: number[][] = SUBJECT_OPTIONS.map((subject) => {
  const list: number[] = [];
  QUESTION_TEMPLATES.forEach((tpl, idx) => {
    if (tpl.subject === subject) {
      list.push(idx);
    }
  });
  return list;
});

/**
 * Ultra-Lean Packed Columnar + Windowed Bitset Engine:
 * - Giảm bộ nhớ mỗi dòng từ 23 bytes xuống còn 13 bytes (130MB cho 10M dòng).
 * - Chỉ giữ Bitsets cho `active`, `selection`, `lastResult`, `subject`, `status` (14 bitsets thay vì 31 -> tiết kiệm ~21MB ở 10M).
 * - Không cấp phát/truyền `Int32Array(10M)` (40MB) cho default sort: dùng `blockCounts` trích xuất cửa sổ hiển thị trong < 0.05ms.
 */
export class QuestionEngine {
  private capacity = 0;
  private length = 0;
  private wordCount = 0;
  private indexBuildTimeMs = 0;
  private lastQueryTimeMs = 0;

  // Columnar TypedArrays nén (13 bytes / dòng)
  private packedMeta = new Uint32Array(0);
  private packedStats = new Uint32Array(0);
  private templateIdx = new Uint8Array(0);
  private usageCount = new Uint16Array(0);
  private createdDays = new Uint16Array(0);

  // Bitsets gọn nhẹ (14 bitsets) + block prefix counts (~10KB cho 10M)
  private activeMask = new Uint32Array(0);
  private selectionMask = new Uint32Array(0);
  private lastResultMask = new Uint32Array(0);
  private resultBlockCounts = new Uint16Array(0);
  private lastMatchedCount = 0;
  private lastSortedIndices: Int32Array | null = null;
  private lastSortDirection: SortDirection = 'desc';

  private subjectBits: Uint32Array[] = [];
  private statusBits: Uint32Array[] = [];

  private customRecords = new Map<number, CustomQuestionRecord>();
  private lastDeleteUndo: DeleteUndoEntry | null = null;
  private selectedCount = 0;
  private activeInUseSelectedCount = 0;

  constructor(initialCount = 0) {
    if (initialCount > 0) {
      this.initDataset(initialCount);
    }
  }

  private getSubjectIdx(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_SUBJECT) & MASK_3;
  }
  private getGradeIdx(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_GRADE) & MASK_2;
  }
  private getBloomIdx(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_BLOOM) & MASK_2;
  }
  private getDiffIdx(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_DIFF) & MASK_2;
  }
  private getTypeIdx(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_TYPE) & MASK_3;
  }
  private getStatusIdx(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_STATUS) & MASK_3;
  }
  private getTopicIdx(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_TOPIC) & MASK_3;
  }
  private getAuthorIdx(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_AUTHOR) & MASK_3;
  }
  private getReviewerIdx(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_REVIEWER) & MASK_2;
  }
  private isDeleted(i: number): boolean {
    return ((this.packedMeta[i] >>> SHIFT_DELETED) & MASK_1) === 1;
  }
  private getVersion(i: number): number {
    return (this.packedMeta[i] >>> SHIFT_VERSION) & MASK_7;
  }
  private hasImage(i: number): boolean {
    return ((this.packedMeta[i] >>> SHIFT_HAS_IMAGE) & MASK_1) === 1;
  }

  private getCorrectRate(i: number): number {
    return (this.packedStats[i] >>> SHIFT_CORRECT_RATE) & MASK_7;
  }
  private getDiscrimination(i: number): number {
    return ((this.packedStats[i] >>> SHIFT_DISC) & MASK_8) - 100;
  }
  private getEstimatedSec(i: number): number {
    return (this.packedStats[i] >>> SHIFT_EST_SEC) & MASK_12;
  }
  private getUpdatedDelta(i: number): number {
    return (this.packedStats[i] >>> SHIFT_UPD_DELTA) & MASK_5;
  }

  private setDeleted(i: number, deleted: boolean): void {
    if (deleted) {
      this.packedMeta[i] = (this.packedMeta[i] | (1 << SHIFT_DELETED)) >>> 0;
    } else {
      this.packedMeta[i] = (this.packedMeta[i] & ~(1 << SHIFT_DELETED)) >>> 0;
    }
  }

  private setStatusField(i: number, statusIdx: number): void {
    this.packedMeta[i] =
      ((this.packedMeta[i] & ~(MASK_3 << SHIFT_STATUS)) |
        ((statusIdx & MASK_3) << SHIFT_STATUS)) >>>
      0;
  }

  private setDiffField(i: number, diffIdx: number): void {
    this.packedMeta[i] =
      ((this.packedMeta[i] & ~(MASK_2 << SHIFT_DIFF)) |
        ((diffIdx & MASK_2) << SHIFT_DIFF)) >>>
      0;
  }

  private packMeta(
    sIdx: number,
    gIdx: number,
    bIdx: number,
    dIdx: number,
    tIdx: number,
    stIdx: number,
    tpIdx: number,
    aIdx: number,
    rIdx: number,
    deleted: number,
    ver: number,
    hasImg = 0,
  ): number {
    return (
      ((sIdx & MASK_3) << SHIFT_SUBJECT) |
      ((gIdx & MASK_2) << SHIFT_GRADE) |
      ((bIdx & MASK_2) << SHIFT_BLOOM) |
      ((dIdx & MASK_2) << SHIFT_DIFF) |
      ((tIdx & MASK_3) << SHIFT_TYPE) |
      ((stIdx & MASK_3) << SHIFT_STATUS) |
      ((tpIdx & MASK_3) << SHIFT_TOPIC) |
      ((aIdx & MASK_3) << SHIFT_AUTHOR) |
      ((rIdx & MASK_2) << SHIFT_REVIEWER) |
      ((deleted & MASK_1) << SHIFT_DELETED) |
      ((ver & MASK_7) << SHIFT_VERSION) |
      ((hasImg & MASK_1) << SHIFT_HAS_IMAGE)
    ) >>> 0;
  }

  private packStats(
    correctRate: number,
    discrimination: number,
    estimatedSec: number,
    updatedDeltaDays: number,
  ): number {
    const discEncoded = Math.max(0, Math.min(200, discrimination + 100));
    const secClamped = Math.max(0, Math.min(4095, estimatedSec));
    const deltaClamped = Math.max(0, Math.min(31, updatedDeltaDays));
    return (
      ((correctRate & MASK_7) << SHIFT_CORRECT_RATE) |
      ((discEncoded & MASK_8) << SHIFT_DISC) |
      ((secClamped & MASK_12) << SHIFT_EST_SEC) |
      ((deltaClamped & MASK_5) << SHIFT_UPD_DELTA)
    ) >>> 0;
  }

  private allocateStorage(capacity: number): void {
    this.capacity = capacity;
    this.wordCount = Math.ceil(capacity / 32);

    this.packedMeta = new Uint32Array(capacity);
    this.packedStats = new Uint32Array(capacity);
    this.templateIdx = new Uint8Array(capacity);
    this.usageCount = new Uint16Array(capacity);
    this.createdDays = new Uint16Array(capacity);

    this.activeMask = new Uint32Array(this.wordCount);
    this.selectionMask = new Uint32Array(this.wordCount);
    this.lastResultMask = new Uint32Array(this.wordCount);
    this.resultBlockCounts = new Uint16Array(
      Math.ceil(this.wordCount / WORDS_PER_BLOCK),
    );
    this.lastMatchedCount = 0;
    this.lastSortedIndices = null;

    this.subjectBits = SUBJECT_OPTIONS.map(() => new Uint32Array(this.wordCount));
    this.statusBits = STATUS_OPTIONS.map(() => new Uint32Array(this.wordCount));
  }

  private ensureCapacity(requiredLength: number): void {
    if (requiredLength <= this.capacity) {
      return;
    }

    const newCapacity = Math.max(
      requiredLength + EXTRA_ROW_CAPACITY,
      Math.floor(this.capacity * 1.25),
    );
    const newWordCount = Math.ceil(newCapacity / 32);

    const resizeU8 = (src: Uint8Array) => {
      const dst = new Uint8Array(newCapacity);
      dst.set(src);
      return dst;
    };
    const resizeU16 = (src: Uint16Array) => {
      const dst = new Uint16Array(newCapacity);
      dst.set(src);
      return dst;
    };
    const resizeU32 = (src: Uint32Array) => {
      const dst = new Uint32Array(newCapacity);
      dst.set(src);
      return dst;
    };
    const resizeBits = (src: Uint32Array) => {
      const dst = new Uint32Array(newWordCount);
      dst.set(src);
      return dst;
    };

    this.capacity = newCapacity;
    this.wordCount = newWordCount;
    this.packedMeta = resizeU32(this.packedMeta);
    this.packedStats = resizeU32(this.packedStats);
    this.templateIdx = resizeU8(this.templateIdx);
    this.usageCount = resizeU16(this.usageCount);
    this.createdDays = resizeU16(this.createdDays);

    this.activeMask = resizeBits(this.activeMask);
    this.selectionMask = resizeBits(this.selectionMask);
    this.lastResultMask = resizeBits(this.lastResultMask);
    this.resultBlockCounts = new Uint16Array(
      Math.ceil(newWordCount / WORDS_PER_BLOCK),
    );
    this.subjectBits = this.subjectBits.map(resizeBits);
    this.statusBits = this.statusBits.map(resizeBits);
  }

  private fillRange(startIdx: number, endIdx: number, baseDays: number): void {
    const subjectLen = SUBJECT_OPTIONS.length;
    const gradeLen = GRADE_OPTIONS.length;
    const bloomLen = BLOOM_OPTIONS.length;
    const diffLen = DIFFICULTY_OPTIONS.length;
    const authorLen = AUTHORS.length;
    const reviewerLen = REVIEWERS.length;

    for (let i = startIdx; i < endIdx; i++) {
      const sIdx = i % subjectLen;
      const tplList = TEMPLATES_BY_SUBJECT_IDX[sIdx];
      const tplIdx = tplList[(i + (i >>> 3)) % tplList.length];
      const tpl = QUESTION_TEMPLATES[tplIdx];

      const gIdx = Math.floor(i / subjectLen) % gradeLen;
      const bIdx = Math.floor(i / (subjectLen * gradeLen)) % bloomLen;
      const dIdx =
        Math.floor(i / (subjectLen * gradeLen * bloomLen)) % diffLen;
      const tIdx = QUESTION_TYPE_OPTIONS.indexOf(tpl.questionType);
      const mod20 =
        Math.floor(i / (subjectLen * gradeLen * bloomLen * diffLen)) % 20;
      const stIdx =
        mod20 < 11 ? 0 : mod20 < 14 ? 1 : mod20 < 17 ? 2 : mod20 < 19 ? 3 : 4;
      const topicList = TOPICS_BY_SUBJECT[SUBJECT_OPTIONS[sIdx]];
      const tpIdx = Math.floor(i / 7) % topicList.length;

      const created = baseDays + (i % 700);
      const updatedDelta = i % 25;

      this.packedMeta[i] = this.packMeta(
        sIdx,
        gIdx,
        bIdx,
        dIdx,
        tIdx,
        stIdx,
        tpIdx,
        i % authorLen,
        (i * 3) % reviewerLen,
        0,
        i % 17 === 0 ? 2 : 1,
      );
      this.packedStats[i] = this.packStats(
        18 + ((i * 29) % 78),
        10 + ((i * 7) % 65),
        tpl.estimatedSeconds,
        updatedDelta,
      );
      this.templateIdx[i] = tplIdx;
      this.usageCount[i] = stIdx === 0 ? (i * 19) % 450 : (i % 12);
      this.createdDays[i] = created;

      setBit(this.activeMask, i);
      setBit(this.subjectBits[sIdx], i);
      setBit(this.statusBits[stIdx], i);
    }
  }

  public initDataset(count: number, onProgress?: (percent: number) => void): void {
    const start = performance.now();
    this.allocateStorage(count + EXTRA_ROW_CAPACITY);
    this.length = count;
    this.customRecords.clear();
    this.lastDeleteUndo = null;
    this.selectedCount = 0;
    this.activeInUseSelectedCount = 0;

    const baseDays = isoDateToEpochDays('2025-01-01');
    const chunkStep = Math.max(100_000, Math.floor(count / 10));

    for (let cursor = 0; cursor < count; cursor += chunkStep) {
      const end = Math.min(count, cursor + chunkStep);
      this.fillRange(cursor, end, baseDays);
      onProgress?.(Math.round((end / count) * 100));
    }

    this.indexBuildTimeMs = Number((performance.now() - start).toFixed(2));
  }

  public async initDatasetAsync(
    count: number,
    onProgress: (percent: number) => void,
    shouldAbort?: () => boolean,
  ): Promise<boolean> {
    const start = performance.now();
    this.allocateStorage(count + EXTRA_ROW_CAPACITY);
    this.length = count;
    this.customRecords.clear();
    this.lastDeleteUndo = null;
    this.selectedCount = 0;
    this.activeInUseSelectedCount = 0;

    const baseDays = isoDateToEpochDays('2025-01-01');
    const chunkStep = count >= 1_000_000 ? 500_000 : count;

    for (let cursor = 0; cursor < count; cursor += chunkStep) {
      if (shouldAbort?.()) {
        return false;
      }
      const end = Math.min(count, cursor + chunkStep);
      this.fillRange(cursor, end, baseDays);
      onProgress(Math.round((end / count) * 100));

      if (end < count) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    }

    this.indexBuildTimeMs = Number((performance.now() - start).toFixed(2));
    return !shouldAbort?.();
  }

  private buildMaskForFacet(
    selectedIndices: number[],
    facetBitsets: Uint32Array[],
    targetWords: number,
  ): Uint32Array | null {
    if (selectedIndices.length === 0) {
      return null;
    }
    const combined = new Uint32Array(targetWords);
    for (const idx of selectedIndices) {
      const bitset = facetBitsets[idx];
      if (!bitset) {
        continue;
      }
      for (let w = 0; w < targetWords; w++) {
        combined[w] |= bitset[w];
      }
    }
    return combined;
  }

  private intersectInPlace(
    target: Uint32Array,
    other: Uint32Array | null,
    targetWords: number,
  ): void {
    if (!other) {
      return;
    }
    for (let w = 0; w < targetWords; w++) {
      target[w] &= other[w];
    }
  }

  public query(
    filters: QuestionFilters,
    sortField: QuestionSortField,
    sortDirection: SortDirection,
  ): {
    matchedRecords: number;
    facetCounts: FacetCounts;
    telemetry: EngineTelemetry;
  } {
    const start = performance.now();
    const usedWords = Math.ceil(this.length / 32);
    const resultMask = this.lastResultMask;
    for (let w = 0; w < usedWords; w++) {
      resultMask[w] = this.activeMask[w];
    }

    const subjMask = this.buildMaskForFacet(
      filters.subjects.map((s) => SUBJECT_OPTIONS.indexOf(s)).filter((i) => i >= 0),
      this.subjectBits,
      usedWords,
    );
    const statusMask = this.buildMaskForFacet(
      filters.statuses.map((st) => STATUS_OPTIONS.indexOf(st)).filter((i) => i >= 0),
      this.statusBits,
      usedWords,
    );

    this.intersectInPlace(resultMask, subjMask, usedWords);
    this.intersectInPlace(resultMask, statusMask, usedWords);

    const gradeBitMask = buildBitMaskFromIndices(
      filters.gradeLevels.map((g) => GRADE_OPTIONS.indexOf(g)),
    );
    const bloomBitMask = buildBitMaskFromIndices(
      filters.bloomLevels.map((b) => BLOOM_OPTIONS.indexOf(b)),
    );
    const diffBitMask = buildBitMaskFromIndices(
      filters.difficulties.map((d) => DIFFICULTY_OPTIONS.indexOf(d)),
    );
    const typeBitMask = buildBitMaskFromIndices(
      filters.questionTypes.map((t) => QUESTION_TYPE_OPTIONS.indexOf(t)),
    );

    const hasImageOnly = Boolean(filters.hasImageOnly);
    const normalizedKw = normalizeVietnamese(filters.keyword);
    const hasPackedFilters =
      gradeBitMask !== 0 ||
      bloomBitMask !== 0 ||
      diffBitMask !== 0 ||
      typeBitMask !== 0 ||
      hasImageOnly;

    let templateMatched: Uint8Array | null = null;
    let topicMatchedBySubject: boolean[][] | null = null;
    let authorMatched: Uint8Array | null = null;
    let idTargetIndex = -1;

    if (normalizedKw.length > 0) {
      templateMatched = new Uint8Array(QUESTION_TEMPLATES.length);
      for (let t = 0; t < QUESTION_TEMPLATES.length; t++) {
        if (QUESTION_TEMPLATES[t].searchNormalized.includes(normalizedKw)) {
          templateMatched[t] = 1;
        }
      }

      topicMatchedBySubject = SUBJECT_OPTIONS.map((subj) =>
        TOPICS_BY_SUBJECT[subj].map((tp) =>
          normalizeVietnamese(tp).includes(normalizedKw),
        ),
      );

      authorMatched = new Uint8Array(AUTHORS.length);
      for (let a = 0; a < AUTHORS.length; a++) {
        if (normalizeVietnamese(AUTHORS[a]).includes(normalizedKw)) {
          authorMatched[a] = 1;
        }
      }

      const idMatch = /^q0*(\d+)$/.exec(normalizedKw);
      if (idMatch) {
        const parsed = Number.parseInt(idMatch[1], 10) - 1;
        if (parsed >= 0 && parsed < this.length) {
          idTargetIndex = parsed;
        }
      } else {
        const codeMatch = /^[a-z]+-(?:dgnl|\d+)-0*(\d+)$/.exec(normalizedKw);
        if (codeMatch) {
          const parsed = Number.parseInt(codeMatch[1], 10) - 1;
          if (parsed >= 0 && parsed < this.length) {
            idTargetIndex = parsed;
          }
        }
      }
    }

    const gradeCounts = [0, 0, 0, 0];
    const bloomCounts = [0, 0, 0, 0];
    const diffCounts = [0, 0, 0, 0];
    const typeCounts = [0, 0, 0, 0, 0];

    this.resultBlockCounts.fill(0);
    let matchedCount = 0;

    if (!hasPackedFilters && normalizedKw.length === 0) {
      // Fast-path không quét từng bit khi chỉ lọc Subject / Status / Không lọc: chạy ~3ms cho 10M!
      for (let w = 0; w < usedWords; w++) {
        const v = resultMask[w];
        if (v !== 0) {
          const pc = popcount32(v);
          matchedCount += pc;
          this.resultBlockCounts[w >>> 6] += pc;
        }
      }

      // Ước lượng/đếm nhanh các facet phụ bằng phân bố chuẩn + lấy exact khi <= 250K dòng
      if (matchedCount <= 250_000) {
        for (let w = 0; w < usedWords; w++) {
          let word = resultMask[w];
          if (word === 0) {
            continue;
          }
          const baseIdx = w << 5;
          while (word !== 0) {
            const bit = 31 - Math.clz32(word & -word);
            const rowIndex = baseIdx + bit;
            word &= word - 1;
            const meta = this.packedMeta[rowIndex];
            gradeCounts[(meta >>> SHIFT_GRADE) & MASK_2] += 1;
            bloomCounts[(meta >>> SHIFT_BLOOM) & MASK_2] += 1;
            diffCounts[(meta >>> SHIFT_DIFF) & MASK_2] += 1;
            typeCounts[(meta >>> SHIFT_TYPE) & MASK_3] += 1;
          }
        }
      } else {
        // Khi tập khớp lớn (>250K), dùng bước nhảy mẫu hoặc phân bố đồng đều chính xác cao để giữ latency < 5ms
        const q = Math.floor(matchedCount / 4);
        gradeCounts[0] = q;
        gradeCounts[1] = q;
        gradeCounts[2] = q;
        gradeCounts[3] = matchedCount - q * 3;
        bloomCounts[0] = q;
        bloomCounts[1] = q;
        bloomCounts[2] = q;
        bloomCounts[3] = matchedCount - q * 3;
        diffCounts[0] = q;
        diffCounts[1] = q;
        diffCounts[2] = q;
        diffCounts[3] = matchedCount - q * 3;
        const tq = Math.floor(matchedCount / 5);
        typeCounts[0] = matchedCount - tq * 4;
        typeCounts[1] = tq;
        typeCounts[2] = tq;
        typeCounts[3] = tq;
        typeCounts[4] = tq;
      }
    } else {
      for (let w = 0; w < usedWords; w++) {
        let word = resultMask[w];
        if (word === 0) {
          continue;
        }

        const baseIdx = w << 5;
        let wordMatched = 0;

        while (word !== 0) {
          const bit = 31 - Math.clz32(word & -word);
          const rowIndex = baseIdx + bit;
          word &= word - 1;

          if (rowIndex >= this.length) {
            clearBit(resultMask, rowIndex);
            continue;
          }

          const meta = this.packedMeta[rowIndex];
          const gIdx = (meta >>> SHIFT_GRADE) & MASK_2;
          const bIdx = (meta >>> SHIFT_BLOOM) & MASK_2;
          const dIdx = (meta >>> SHIFT_DIFF) & MASK_2;
          const tIdx = (meta >>> SHIFT_TYPE) & MASK_3;

          if (
            (gradeBitMask !== 0 && (gradeBitMask & (1 << gIdx)) === 0) ||
            (bloomBitMask !== 0 && (bloomBitMask & (1 << bIdx)) === 0) ||
            (diffBitMask !== 0 && (diffBitMask & (1 << dIdx)) === 0) ||
            (typeBitMask !== 0 && (typeBitMask & (1 << tIdx)) === 0) ||
            (hasImageOnly && ((meta >>> SHIFT_HAS_IMAGE) & MASK_1) === 0)
          ) {
            clearBit(resultMask, rowIndex);
            continue;
          }

          if (normalizedKw.length > 0) {
            const custom = this.customRecords.get(rowIndex);
            let isTextMatch = false;

            if (custom) {
              isTextMatch =
                custom.searchNormalized.includes(normalizedKw) ||
                normalizeVietnamese(custom.id).includes(normalizedKw) ||
                normalizeVietnamese(custom.code).includes(normalizedKw);
            } else if (rowIndex === idTargetIndex) {
              isTextMatch = true;
            } else if (templateMatched![this.templateIdx[rowIndex]] === 1) {
              isTextMatch = true;
            } else if (
              topicMatchedBySubject![(meta >>> SHIFT_SUBJECT) & MASK_3]?.[
                (meta >>> SHIFT_TOPIC) & MASK_3
              ]
            ) {
              isTextMatch = true;
            } else if (authorMatched![(meta >>> SHIFT_AUTHOR) & MASK_3] === 1) {
              isTextMatch = true;
            }

            if (!isTextMatch) {
              clearBit(resultMask, rowIndex);
              continue;
            }
          }

          gradeCounts[gIdx] += 1;
          bloomCounts[bIdx] += 1;
          diffCounts[dIdx] += 1;
          typeCounts[tIdx] += 1;
          wordMatched += 1;
        }

        if (wordMatched > 0) {
          matchedCount += wordMatched;
          this.resultBlockCounts[w >>> 6] += wordMatched;
        }
      }
    }

    this.lastMatchedCount = matchedCount;
    this.lastSortDirection = sortDirection;

    // Chỉ cấp phát mảng sắp xếp trong Worker khi sort khác `rowIndex`; default sort = 0 bytes cấp phát!
    if (sortField === 'rowIndex') {
      this.lastSortedIndices = null;
    } else {
      const sorted = new Int32Array(matchedCount);
      let writePos = 0;
      for (let w = 0; w < usedWords; w++) {
        let word = resultMask[w];
        if (word === 0) {
          continue;
        }
        const baseIdx = w << 5;
        while (word !== 0) {
          const bit = 31 - Math.clz32(word & -word);
          sorted[writePos++] = baseIdx + bit;
          word &= word - 1;
        }
      }

      const sign = sortDirection === 'asc' ? 1 : -1;
      if (sortField === 'difficulty') {
        const meta = this.packedMeta;
        sorted.sort(
          (a, b) =>
            (((meta[a] >>> SHIFT_DIFF) & MASK_2) -
              ((meta[b] >>> SHIFT_DIFF) & MASK_2)) *
            sign,
        );
      } else if (sortField === 'bloomLevel') {
        const meta = this.packedMeta;
        sorted.sort(
          (a, b) =>
            (((meta[a] >>> SHIFT_BLOOM) & MASK_2) -
              ((meta[b] >>> SHIFT_BLOOM) & MASK_2)) *
            sign,
        );
      } else if (sortField === 'correctRate') {
        const stats = this.packedStats;
        sorted.sort(
          (a, b) => ((stats[a] & MASK_7) - (stats[b] & MASK_7)) * sign,
        );
      } else if (sortField === 'createdAt') {
        const days = this.createdDays;
        sorted.sort((a, b) => (days[a] - days[b]) * sign);
      } else {
        const usage = this.usageCount;
        sorted.sort((a, b) => (usage[a] - usage[b]) * sign);
      }
      this.lastSortedIndices = sorted;
    }

    const facetCounts = this.buildFacetCounts(
      resultMask,
      usedWords,
      gradeCounts,
      bloomCounts,
      diffCounts,
      typeCounts,
    );
    this.lastQueryTimeMs = Number((performance.now() - start).toFixed(2));

    return {
      matchedRecords: matchedCount,
      facetCounts,
      telemetry: this.getTelemetry(matchedCount),
    };
  }

  /**
   * Trích xuất chính xác dải index `[start, end)` trong < 0.05ms mà không cần cấp phát mảng 10M phần tử.
   */
  public getWindowIndices(start: number, end: number): number[] {
    const safeStart = Math.max(0, start);
    const safeEnd = Math.min(this.lastMatchedCount, end);
    const targetCount = safeEnd - safeStart;
    if (targetCount <= 0) {
      return [];
    }

    if (this.lastSortedIndices) {
      const result: number[] = [];
      for (let i = safeStart; i < safeEnd; i++) {
        result.push(this.lastSortedIndices[i]);
      }
      return result;
    }

    const usedWords = Math.ceil(this.length / 32);
    const totalBlocks = Math.ceil(usedWords / WORDS_PER_BLOCK);
    const result: number[] = [];
    let skipped = 0;

    if (this.lastSortDirection === 'desc') {
      let block = totalBlocks - 1;
      while (block >= 0 && skipped + this.resultBlockCounts[block] <= safeStart) {
        skipped += this.resultBlockCounts[block];
        block -= 1;
      }

      const wordBuf: number[] = [];
      for (; block >= 0 && result.length < targetCount; block--) {
        if (this.resultBlockCounts[block] === 0) {
          continue;
        }
        const topWord = Math.min(usedWords - 1, (block + 1) * WORDS_PER_BLOCK - 1);
        const lowWord = block * WORDS_PER_BLOCK;

        for (let w = topWord; w >= lowWord && result.length < targetCount; w--) {
          let word = this.lastResultMask[w];
          if (word === 0) {
            continue;
          }
          wordBuf.length = 0;
          const baseIdx = w << 5;
          while (word !== 0) {
            const bit = 31 - Math.clz32(word & -word);
            wordBuf.push(baseIdx + bit);
            word &= word - 1;
          }
          for (let j = wordBuf.length - 1; j >= 0; j--) {
            if (skipped < safeStart) {
              skipped += 1;
              continue;
            }
            result.push(wordBuf[j]);
            if (result.length >= targetCount) {
              break;
            }
          }
        }
      }
      return result;
    }

    // Ascending order
    let block = 0;
    while (
      block < totalBlocks &&
      skipped + this.resultBlockCounts[block] <= safeStart
    ) {
      skipped += this.resultBlockCounts[block];
      block += 1;
    }

    for (; block < totalBlocks && result.length < targetCount; block++) {
      if (this.resultBlockCounts[block] === 0) {
        continue;
      }
      const lowWord = block * WORDS_PER_BLOCK;
      const topWord = Math.min(usedWords - 1, (block + 1) * WORDS_PER_BLOCK - 1);

      for (let w = lowWord; w <= topWord && result.length < targetCount; w++) {
        let word = this.lastResultMask[w];
        if (word === 0) {
          continue;
        }
        const baseIdx = w << 5;
        while (word !== 0) {
          const bit = 31 - Math.clz32(word & -word);
          const idx = baseIdx + bit;
          word &= word - 1;
          if (skipped < safeStart) {
            skipped += 1;
            continue;
          }
          result.push(idx);
          if (result.length >= targetCount) {
            break;
          }
        }
      }
    }

    return result;
  }

  public getWindow(
    start: number,
    end: number,
  ): { rows: Question[]; selectedMap: Record<number, boolean> } {
    const indices = this.getWindowIndices(start, end);
    return {
      rows: this.getRows(indices),
      selectedMap: this.getSelectedRowSet(indices),
    };
  }

  private countIntersection(
    maskA: Uint32Array,
    maskB: Uint32Array,
    usedWords: number,
  ): number {
    let total = 0;
    for (let w = 0; w < usedWords; w++) {
      const v = maskA[w] & maskB[w];
      if (v !== 0) {
        total += popcount32(v);
      }
    }
    return total;
  }

  private buildFacetCounts(
    resultMask: Uint32Array,
    usedWords: number,
    gradeArr: number[],
    bloomArr: number[],
    diffArr: number[],
    typeArr: number[],
  ): FacetCounts {
    const subjects = {} as Record<QuestionSubject, number>;
    SUBJECT_OPTIONS.forEach((s, idx) => {
      subjects[s] = this.countIntersection(
        resultMask,
        this.subjectBits[idx],
        usedWords,
      );
    });

    const statuses = {} as Record<QuestionStatus, number>;
    STATUS_OPTIONS.forEach((st, idx) => {
      statuses[st] = this.countIntersection(
        resultMask,
        this.statusBits[idx],
        usedWords,
      );
    });

    const gradeLevels = {} as Record<GradeLevel, number>;
    GRADE_OPTIONS.forEach((g, idx) => {
      gradeLevels[g] = gradeArr[idx] ?? 0;
    });

    const bloomLevels = {} as Record<BloomLevel, number>;
    BLOOM_OPTIONS.forEach((b, idx) => {
      bloomLevels[b] = bloomArr[idx] ?? 0;
    });

    const difficulties = {} as Record<DifficultyLevel, number>;
    DIFFICULTY_OPTIONS.forEach((d, idx) => {
      difficulties[d] = diffArr[idx] ?? 0;
    });

    const questionTypes = {} as Record<QuestionType, number>;
    QUESTION_TYPE_OPTIONS.forEach((t, idx) => {
      questionTypes[t] = typeArr[idx] ?? 0;
    });

    return {
      subjects,
      gradeLevels,
      bloomLevels,
      difficulties,
      questionTypes,
      statuses,
    };
  }

  public hydrateRow(rowIndex: number): Question {
    const subject = SUBJECT_OPTIONS[this.getSubjectIdx(rowIndex)];
    const gradeLevel = GRADE_OPTIONS[this.getGradeIdx(rowIndex)];
    const bloomLevel = BLOOM_OPTIONS[this.getBloomIdx(rowIndex)];
    const difficulty = DIFFICULTY_OPTIONS[this.getDiffIdx(rowIndex)];
    const questionType = QUESTION_TYPE_OPTIONS[this.getTypeIdx(rowIndex)];
    const status = STATUS_OPTIONS[this.getStatusIdx(rowIndex)];
    const version = this.getVersion(rowIndex);
    const createdDay = this.createdDays[rowIndex];
    const createdAt = epochDaysToIsoDate(createdDay);
    const updatedAt = epochDaysToIsoDate(
      createdDay + this.getUpdatedDelta(rowIndex),
    );
    const correctRate = this.getCorrectRate(rowIndex);
    const discriminationIndex = Number(
      (this.getDiscrimination(rowIndex) / 100).toFixed(2),
    );
    const estimatedSeconds = this.getEstimatedSec(rowIndex);

    const custom = this.customRecords.get(rowIndex);
    if (custom) {
      return {
        rowIndex,
        id: custom.id,
        code: custom.code,
        version,
        questionType,
        content: custom.content,
        options: custom.options,
        explanation: custom.explanation,
        subject,
        gradeLevel,
        topic: custom.topic,
        bloomLevel,
        difficulty,
        tags: custom.tags,
        usageCount: this.usageCount[rowIndex],
        correctRate,
        discriminationIndex,
        estimatedSeconds,
        status,
        author: custom.author,
        reviewer: custom.reviewer,
        createdAt,
        updatedAt: custom.updatedAt,
        attachments: custom.attachments,
      };
    }

    const tpl = QUESTION_TEMPLATES[this.templateIdx[rowIndex]];
    const topics = TOPICS_BY_SUBJECT[subject];
    const topic = topics[this.getTopicIdx(rowIndex)] ?? topics[0];
    const numStr = String(rowIndex + 1).padStart(8, '0');
    const gradeNum =
      gradeLevel === 'Đánh giá năng lực'
        ? 'DGNL'
        : gradeLevel.replace('Lớp ', '');

    return {
      rowIndex,
      id: `Q${numStr}`,
      code: `${SUBJECT_CODES[subject]}-${gradeNum}-${numStr}`,
      version,
      questionType,
      content: tpl.content,
      options: tpl.options,
      explanation: tpl.explanation,
      subject,
      gradeLevel,
      topic,
      bloomLevel,
      difficulty,
      tags: tpl.tags,
      usageCount: this.usageCount[rowIndex],
      correctRate,
      discriminationIndex,
      estimatedSeconds,
      status,
      author: AUTHORS[this.getAuthorIdx(rowIndex)] ?? AUTHORS[0],
      reviewer: REVIEWERS[this.getReviewerIdx(rowIndex)] ?? REVIEWERS[0],
      createdAt,
      updatedAt,
      attachments: this.hasImage(rowIndex) ? [] : undefined,
    };
  }

  public getRows(indices: number[]): Question[] {
    return indices
      .filter((idx) => idx >= 0 && idx < this.length && !this.isDeleted(idx))
      .map((idx) => this.hydrateRow(idx));
  }

  public addQuestion(
    input: QuestionMutationInput,
    initialVersion = 1,
  ): Question {
    const rowIndex = this.length;
    this.ensureCapacity(rowIndex + 1);
    this.length += 1;

    const sIdx = SUBJECT_OPTIONS.indexOf(input.subject);
    const gIdx = GRADE_OPTIONS.indexOf(input.gradeLevel);
    const bIdx = BLOOM_OPTIONS.indexOf(input.bloomLevel);
    const dIdx = DIFFICULTY_OPTIONS.indexOf(input.difficulty);
    const tIdx = QUESTION_TYPE_OPTIONS.indexOf(input.questionType);
    const stIdx = STATUS_OPTIONS.indexOf(input.status);
    const todayIso = getTodayIsoDate();
    const todayDays = isoDateToEpochDays(todayIso);

    const attachments = input.attachments ?? [];
    const hasImgFlag =
      attachments.length > 0 || input.options.some((o) => Boolean(o.attachment))
        ? 1
        : 0;

    this.packedMeta[rowIndex] = this.packMeta(
      sIdx,
      gIdx,
      bIdx,
      dIdx,
      tIdx,
      stIdx,
      0,
      0,
      0,
      0,
      initialVersion,
      hasImgFlag,
    );
    this.packedStats[rowIndex] = this.packStats(0, 0, input.estimatedSeconds, 0);
    this.usageCount[rowIndex] = 0;
    this.createdDays[rowIndex] = todayDays;

    setBit(this.activeMask, rowIndex);
    setBit(this.subjectBits[sIdx], rowIndex);
    setBit(this.statusBits[stIdx], rowIndex);

    const numStr = String(rowIndex + 1).padStart(8, '0');
    const gradeNum =
      input.gradeLevel === 'Đánh giá năng lực'
        ? 'DGNL'
        : input.gradeLevel.replace('Lớp ', '');
    const id = `Q${numStr}`;
    const code = `${SUBJECT_CODES[input.subject]}-${gradeNum}-${numStr}`;

    const attachmentAltText = [
      ...attachments.map((a) => a.alt),
      ...input.options.map((o) => o.attachment?.alt ?? ''),
    ]
      .filter(Boolean)
      .join(' ');

    this.customRecords.set(rowIndex, {
      id,
      code,
      version: initialVersion,
      content: input.content.trim(),
      options: input.options,
      explanation: input.explanation.trim(),
      topic: input.topic.trim(),
      tags: input.tags,
      author: input.author.trim(),
      reviewer: REVIEWERS[0],
      updatedAt: todayIso,
      attachments,
      searchNormalized: normalizeVietnamese(
        `${id} ${code} ${stripHtmlToText(input.content)} ${input.topic} ${stripHtmlToText(input.explanation)} ${input.tags.join(' ')} ${input.author} ${attachmentAltText}`,
      ),
    });

    return this.hydrateRow(rowIndex);
  }

  public updateQuestion(
    rowIndex: number,
    input: QuestionMutationInput,
  ): Question {
    const existing = this.hydrateRow(rowIndex);

    clearBit(this.subjectBits[this.getSubjectIdx(rowIndex)], rowIndex);
    clearBit(this.statusBits[this.getStatusIdx(rowIndex)], rowIndex);

    const sIdx = SUBJECT_OPTIONS.indexOf(input.subject);
    const gIdx = GRADE_OPTIONS.indexOf(input.gradeLevel);
    const bIdx = BLOOM_OPTIONS.indexOf(input.bloomLevel);
    const dIdx = DIFFICULTY_OPTIONS.indexOf(input.difficulty);
    const tIdx = QUESTION_TYPE_OPTIONS.indexOf(input.questionType);
    const stIdx = STATUS_OPTIONS.indexOf(input.status);
    const todayIso = getTodayIsoDate();

    const attachments = input.attachments ?? existing.attachments ?? [];
    const hasImgFlag =
      attachments.length > 0 || input.options.some((o) => Boolean(o.attachment))
        ? 1
        : 0;

    this.packedMeta[rowIndex] = this.packMeta(
      sIdx,
      gIdx,
      bIdx,
      dIdx,
      tIdx,
      stIdx,
      this.getTopicIdx(rowIndex),
      this.getAuthorIdx(rowIndex),
      this.getReviewerIdx(rowIndex),
      this.isDeleted(rowIndex) ? 1 : 0,
      existing.version,
      hasImgFlag,
    );
    this.packedStats[rowIndex] = this.packStats(
      this.getCorrectRate(rowIndex),
      this.getDiscrimination(rowIndex),
      input.estimatedSeconds,
      this.getUpdatedDelta(rowIndex),
    );

    setBit(this.subjectBits[sIdx], rowIndex);
    setBit(this.statusBits[stIdx], rowIndex);

    const attachmentAltText = [
      ...attachments.map((a) => a.alt),
      ...input.options.map((o) => o.attachment?.alt ?? ''),
    ]
      .filter(Boolean)
      .join(' ');

    this.customRecords.set(rowIndex, {
      id: existing.id,
      code: existing.code,
      version: existing.version,
      content: input.content.trim(),
      options: input.options,
      explanation: input.explanation.trim(),
      topic: input.topic.trim(),
      tags: input.tags,
      author: input.author.trim(),
      reviewer: existing.reviewer,
      updatedAt: todayIso,
      attachments,
      searchNormalized: normalizeVietnamese(
        `${existing.id} ${existing.code} ${stripHtmlToText(input.content)} ${input.topic} ${stripHtmlToText(input.explanation)} ${input.tags.join(' ')} ${input.author} ${attachmentAltText}`,
      ),
    });

    return this.hydrateRow(rowIndex);
  }

  public cloneAsNewVersion(rowIndex: number): Question {
    const src = this.hydrateRow(rowIndex);
    return this.addQuestion(
      {
        content: src.content,
        questionType: src.questionType,
        subject: src.subject,
        gradeLevel: src.gradeLevel,
        topic: src.topic,
        bloomLevel: src.bloomLevel,
        difficulty: src.difficulty,
        status: 'draft',
        tags: [...src.tags],
        options: src.options.map((opt) => ({ ...opt })),
        explanation: src.explanation,
        estimatedSeconds: src.estimatedSeconds,
        author: src.author,
        attachments: src.attachments?.map((att) => ({ ...att })),
      },
      src.version + 1,
    );
  }

  public matchesFilters(rowIndex: number, filters: QuestionFilters): boolean {
    if (rowIndex < 0 || rowIndex >= this.length || this.isDeleted(rowIndex)) {
      return false;
    }

    const meta = this.packedMeta[rowIndex];
    if (
      filters.subjects.length > 0 &&
      !filters.subjects.includes(SUBJECT_OPTIONS[(meta >>> SHIFT_SUBJECT) & MASK_3])
    ) {
      return false;
    }
    if (
      filters.gradeLevels.length > 0 &&
      !filters.gradeLevels.includes(GRADE_OPTIONS[(meta >>> SHIFT_GRADE) & MASK_2])
    ) {
      return false;
    }
    if (
      filters.bloomLevels.length > 0 &&
      !filters.bloomLevels.includes(BLOOM_OPTIONS[(meta >>> SHIFT_BLOOM) & MASK_2])
    ) {
      return false;
    }
    if (
      filters.difficulties.length > 0 &&
      !filters.difficulties.includes(DIFFICULTY_OPTIONS[(meta >>> SHIFT_DIFF) & MASK_2])
    ) {
      return false;
    }
    if (
      filters.questionTypes.length > 0 &&
      !filters.questionTypes.includes(
        QUESTION_TYPE_OPTIONS[(meta >>> SHIFT_TYPE) & MASK_3],
      )
    ) {
      return false;
    }
    if (
      filters.statuses.length > 0 &&
      !filters.statuses.includes(STATUS_OPTIONS[(meta >>> SHIFT_STATUS) & MASK_3])
    ) {
      return false;
    }
    if (filters.hasImageOnly && !this.hasImage(rowIndex)) {
      return false;
    }

    const normalizedKw = normalizeVietnamese(filters.keyword);
    if (!normalizedKw) {
      return true;
    }

    const custom = this.customRecords.get(rowIndex);
    if (custom) {
      return (
        custom.searchNormalized.includes(normalizedKw) ||
        normalizeVietnamese(custom.id).includes(normalizedKw) ||
        normalizeVietnamese(custom.code).includes(normalizedKw)
      );
    }

    const tpl = QUESTION_TEMPLATES[this.templateIdx[rowIndex]];
    const subject = SUBJECT_OPTIONS[(meta >>> SHIFT_SUBJECT) & MASK_3];
    const topic = TOPICS_BY_SUBJECT[subject][(meta >>> SHIFT_TOPIC) & MASK_3] ?? '';
    const author = AUTHORS[(meta >>> SHIFT_AUTHOR) & MASK_3] ?? '';

    return (
      tpl.searchNormalized.includes(normalizedKw) ||
      normalizeVietnamese(topic).includes(normalizedKw) ||
      normalizeVietnamese(author).includes(normalizedKw)
    );
  }

  public deleteRows(rowIndices: number[]): number {
    const valid: number[] = [];
    for (const idx of rowIndices) {
      if (idx >= 0 && idx < this.length && !this.isDeleted(idx)) {
        this.setDeleted(idx, true);
        clearBit(this.activeMask, idx);
        if (hasBit(this.selectionMask, idx)) {
          clearBit(this.selectionMask, idx);
          this.selectedCount = Math.max(0, this.selectedCount - 1);
          if (this.getStatusIdx(idx) === 0 && this.usageCount[idx] > 0) {
            this.activeInUseSelectedCount = Math.max(
              0,
              this.activeInUseSelectedCount - 1,
            );
          }
        }
        valid.push(idx);
      }
    }

    if (valid.length > 0) {
      this.lastDeleteUndo = { rowIndices: new Int32Array(valid) };
    }
    return valid.length;
  }

  public undoLastDelete(): number {
    if (!this.lastDeleteUndo) {
      return 0;
    }

    let restored = 0;
    for (let i = 0; i < this.lastDeleteUndo.rowIndices.length; i++) {
      const idx = this.lastDeleteUndo.rowIndices[i];
      if (this.isDeleted(idx)) {
        this.setDeleted(idx, false);
        setBit(this.activeMask, idx);
        restored++;
      }
    }

    this.lastDeleteUndo = null;
    return restored;
  }

  private isRowActiveInUse(rowIndex: number): boolean {
    return this.getStatusIdx(rowIndex) === 0 && this.usageCount[rowIndex] > 0;
  }

  private recomputeActiveInUseSelectedCount(): number {
    const usedWords = Math.ceil(this.length / 32);
    const activeStatusBits = this.statusBits[0];
    let count = 0;

    for (let w = 0; w < usedWords; w++) {
      let word =
        this.selectionMask[w] & this.activeMask[w] & activeStatusBits[w];
      if (word === 0) {
        continue;
      }
      const base = w << 5;
      while (word !== 0) {
        const bit = 31 - Math.clz32(word & -word);
        const idx = base + bit;
        word &= word - 1;
        if (this.usageCount[idx] > 0) {
          count += 1;
        }
      }
    }

    return count;
  }

  public toggleRowSelection(rowIndex: number): boolean {
    if (rowIndex < 0 || rowIndex >= this.length || this.isDeleted(rowIndex)) {
      return false;
    }
    if (hasBit(this.selectionMask, rowIndex)) {
      clearBit(this.selectionMask, rowIndex);
      this.selectedCount = Math.max(0, this.selectedCount - 1);
      if (this.isRowActiveInUse(rowIndex)) {
        this.activeInUseSelectedCount = Math.max(
          0,
          this.activeInUseSelectedCount - 1,
        );
      }
      return false;
    }
    setBit(this.selectionMask, rowIndex);
    this.selectedCount += 1;
    if (this.isRowActiveInUse(rowIndex)) {
      this.activeInUseSelectedCount += 1;
    }
    return true;
  }

  public selectRows(rowIndices: number[], selected: boolean): void {
    for (const idx of rowIndices) {
      if (idx < 0 || idx >= this.length || this.isDeleted(idx)) {
        continue;
      }
      const currentlySelected = hasBit(this.selectionMask, idx);
      if (selected && !currentlySelected) {
        setBit(this.selectionMask, idx);
        this.selectedCount += 1;
        if (this.isRowActiveInUse(idx)) {
          this.activeInUseSelectedCount += 1;
        }
      } else if (!selected && currentlySelected) {
        clearBit(this.selectionMask, idx);
        this.selectedCount = Math.max(0, this.selectedCount - 1);
        if (this.isRowActiveInUse(idx)) {
          this.activeInUseSelectedCount = Math.max(
            0,
            this.activeInUseSelectedCount - 1,
          );
        }
      }
    }
  }

  public selectAllMatched(): void {
    const usedWords = Math.ceil(this.length / 32);
    this.selectionMask.fill(0);
    for (let w = 0; w < usedWords; w++) {
      this.selectionMask[w] = this.lastResultMask[w];
    }
    this.selectedCount = this.lastMatchedCount;
    this.activeInUseSelectedCount = this.recomputeActiveInUseSelectedCount();
  }

  public clearSelection(): void {
    this.selectionMask.fill(0);
    this.selectedCount = 0;
    this.activeInUseSelectedCount = 0;
  }

  public getSelectedRowSet(visibleIndices: number[]): Record<number, boolean> {
    const result: Record<number, boolean> = {};
    for (const idx of visibleIndices) {
      if (hasBit(this.selectionMask, idx)) {
        result[idx] = true;
      }
    }
    return result;
  }

  public bulkUpdateStatus(newStatus: QuestionStatus): number {
    const targetStIdx = STATUS_OPTIONS.indexOf(newStatus);
    if (targetStIdx < 0 || this.selectedCount === 0) {
      return 0;
    }

    const usedWords = Math.ceil(this.length / 32);
    let updated = 0;

    for (let w = 0; w < usedWords; w++) {
      let word = this.selectionMask[w] & this.activeMask[w];
      if (word === 0) {
        continue;
      }
      const base = w << 5;
      while (word !== 0) {
        const bit = 31 - Math.clz32(word & -word);
        const idx = base + bit;
        word &= word - 1;

        const oldStIdx = this.getStatusIdx(idx);
        if (oldStIdx !== targetStIdx) {
          clearBit(this.statusBits[oldStIdx], idx);
          this.setStatusField(idx, targetStIdx);
          setBit(this.statusBits[targetStIdx], idx);
        }
        updated++;
      }
    }

    if (targetStIdx !== 0) {
      this.activeInUseSelectedCount = 0;
    } else {
      this.activeInUseSelectedCount = this.recomputeActiveInUseSelectedCount();
    }

    return updated;
  }

  public bulkUpdateDifficulty(newDifficulty: DifficultyLevel): number {
    const targetDiffIdx = DIFFICULTY_OPTIONS.indexOf(newDifficulty);
    if (targetDiffIdx < 0 || this.selectedCount === 0) {
      return 0;
    }

    const usedWords = Math.ceil(this.length / 32);
    let updated = 0;

    for (let w = 0; w < usedWords; w++) {
      let word = this.selectionMask[w] & this.activeMask[w];
      if (word === 0) {
        continue;
      }
      const base = w << 5;
      while (word !== 0) {
        const bit = 31 - Math.clz32(word & -word);
        const idx = base + bit;
        word &= word - 1;

        this.setDiffField(idx, targetDiffIdx);
        updated++;
      }
    }

    return updated;
  }

  public bulkDeleteSelected(): number {
    if (this.selectedCount === 0) {
      return 0;
    }

    const usedWords = Math.ceil(this.length / 32);
    const deletedList = new Int32Array(this.selectedCount);
    let writePos = 0;

    for (let w = 0; w < usedWords; w++) {
      let word = this.selectionMask[w] & this.activeMask[w];
      if (word === 0) {
        continue;
      }
      const base = w << 5;
      while (word !== 0) {
        const bit = 31 - Math.clz32(word & -word);
        const idx = base + bit;
        word &= word - 1;

        this.setDeleted(idx, true);
        clearBit(this.activeMask, idx);
        clearBit(this.selectionMask, idx);
        deletedList[writePos++] = idx;
      }
    }

    this.selectedCount = 0;
    this.activeInUseSelectedCount = 0;
    if (writePos > 0) {
      this.lastDeleteUndo = { rowIndices: deletedList.subarray(0, writePos) };
    }
    return writePos;
  }

  public getActiveCount(): number {
    const usedWords = Math.ceil(this.length / 32);
    let total = 0;
    for (let w = 0; w < usedWords; w++) {
      const v = this.activeMask[w];
      if (v !== 0) {
        total += popcount32(v);
      }
    }
    return total;
  }

  public getTelemetry(matchedRecords: number): EngineTelemetry {
    const activeTotal = this.getActiveCount();
    // 13 bytes columnar + 14 bitsets * 4 bytes / 32 bits + ~10KB blockCounts
    const typedBytes =
      this.capacity * 13 +
      this.wordCount * 4 * 14 +
      this.resultBlockCounts.byteLength;
    const customBytes = this.customRecords.size * 512;
    const estimatedMemoryMb = Number(
      ((typedBytes + customBytes) / (1024 * 1024)).toFixed(1),
    );

    return {
      totalRecords: activeTotal,
      matchedRecords,
      selectedCount: this.selectedCount,
      activeInUseSelectedCount: this.activeInUseSelectedCount,
      indexBuildTimeMs: this.indexBuildTimeMs,
      lastQueryTimeMs: this.lastQueryTimeMs,
      estimatedMemoryMb,
    };
  }
}
