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
} from '../utils/format';

const EXTRA_ROW_CAPACITY = 10_000;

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

const TEMPLATES_BY_SUBJECT_IDX: number[][] = SUBJECT_OPTIONS.map((subject) => {
  const indices: number[] = [];
  QUESTION_TEMPLATES.forEach((tpl, idx) => {
    if (tpl.subject === subject) {
      indices.push(idx);
    }
  });
  return indices;
});

/**
 * Columnar + Bitset High-Performance Engine hỗ trợ 1.000.000+ bản ghi
 * với chi phí RAM cực thấp (~20MB cho 1M dòng) và lọc đa chiều < 5ms.
 */
export class QuestionEngine {
  private capacity = 0;
  private length = 0;
  private wordCount = 0;
  private indexBuildTimeMs = 0;
  private lastQueryTimeMs = 0;

  // Columnar TypedArrays
  private subjectIdx = new Uint8Array(0);
  private gradeIdx = new Uint8Array(0);
  private bloomIdx = new Uint8Array(0);
  private difficultyIdx = new Uint8Array(0);
  private typeIdx = new Uint8Array(0);
  private statusIdx = new Uint8Array(0);
  private topicIdx = new Uint8Array(0);
  private authorIdx = new Uint8Array(0);
  private reviewerIdx = new Uint8Array(0);
  private templateIdx = new Uint16Array(0);
  private version = new Uint8Array(0);
  private usageCount = new Uint16Array(0);
  private correctRate = new Uint8Array(0);
  private discrimination = new Int8Array(0);
  private estimatedSec = new Uint16Array(0);
  private createdDays = new Uint16Array(0);
  private updatedDays = new Uint16Array(0);
  private deleted = new Uint8Array(0);

  // Bitset indexes (125KB mỗi bitset cho 1M dòng)
  private activeMask = new Uint32Array(0);
  private selectionMask = new Uint32Array(0);
  private subjectBits: Uint32Array[] = [];
  private gradeBits: Uint32Array[] = [];
  private bloomBits: Uint32Array[] = [];
  private difficultyBits: Uint32Array[] = [];
  private typeBits: Uint32Array[] = [];
  private statusBits: Uint32Array[] = [];

  // Sparse overrides cho bản ghi thêm mới / chỉnh sửa
  private customRecords = new Map<number, CustomQuestionRecord>();
  private lastMatchedIndices = new Int32Array(0);
  private lastDeleteUndo: DeleteUndoEntry | null = null;
  private selectedCount = 0;

  constructor(initialCount = 0) {
    if (initialCount > 0) {
      this.initDataset(initialCount);
    }
  }

  private allocateStorage(capacity: number): void {
    this.capacity = capacity;
    this.wordCount = Math.ceil(capacity / 32);

    this.subjectIdx = new Uint8Array(capacity);
    this.gradeIdx = new Uint8Array(capacity);
    this.bloomIdx = new Uint8Array(capacity);
    this.difficultyIdx = new Uint8Array(capacity);
    this.typeIdx = new Uint8Array(capacity);
    this.statusIdx = new Uint8Array(capacity);
    this.topicIdx = new Uint8Array(capacity);
    this.authorIdx = new Uint8Array(capacity);
    this.reviewerIdx = new Uint8Array(capacity);
    this.templateIdx = new Uint16Array(capacity);
    this.version = new Uint8Array(capacity);
    this.usageCount = new Uint16Array(capacity);
    this.correctRate = new Uint8Array(capacity);
    this.discrimination = new Int8Array(capacity);
    this.estimatedSec = new Uint16Array(capacity);
    this.createdDays = new Uint16Array(capacity);
    this.updatedDays = new Uint16Array(capacity);
    this.deleted = new Uint8Array(capacity);

    this.activeMask = new Uint32Array(this.wordCount);
    this.selectionMask = new Uint32Array(this.wordCount);
    this.subjectBits = SUBJECT_OPTIONS.map(() => new Uint32Array(this.wordCount));
    this.gradeBits = GRADE_OPTIONS.map(() => new Uint32Array(this.wordCount));
    this.bloomBits = BLOOM_OPTIONS.map(() => new Uint32Array(this.wordCount));
    this.difficultyBits = DIFFICULTY_OPTIONS.map(
      () => new Uint32Array(this.wordCount),
    );
    this.typeBits = QUESTION_TYPE_OPTIONS.map(
      () => new Uint32Array(this.wordCount),
    );
    this.statusBits = STATUS_OPTIONS.map(() => new Uint32Array(this.wordCount));
  }

  private ensureCapacity(requiredLength: number): void {
    if (requiredLength <= this.capacity) {
      return;
    }

    const newCapacity = Math.max(requiredLength + EXTRA_ROW_CAPACITY, this.capacity * 2);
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
    const resizeI8 = (src: Int8Array) => {
      const dst = new Int8Array(newCapacity);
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
    this.subjectIdx = resizeU8(this.subjectIdx);
    this.gradeIdx = resizeU8(this.gradeIdx);
    this.bloomIdx = resizeU8(this.bloomIdx);
    this.difficultyIdx = resizeU8(this.difficultyIdx);
    this.typeIdx = resizeU8(this.typeIdx);
    this.statusIdx = resizeU8(this.statusIdx);
    this.topicIdx = resizeU8(this.topicIdx);
    this.authorIdx = resizeU8(this.authorIdx);
    this.reviewerIdx = resizeU8(this.reviewerIdx);
    this.templateIdx = resizeU16(this.templateIdx);
    this.version = resizeU8(this.version);
    this.usageCount = resizeU16(this.usageCount);
    this.correctRate = resizeU8(this.correctRate);
    this.discrimination = resizeI8(this.discrimination);
    this.estimatedSec = resizeU16(this.estimatedSec);
    this.createdDays = resizeU16(this.createdDays);
    this.updatedDays = resizeU16(this.updatedDays);
    this.deleted = resizeU8(this.deleted);

    this.activeMask = resizeBits(this.activeMask);
    this.selectionMask = resizeBits(this.selectionMask);
    this.subjectBits = this.subjectBits.map(resizeBits);
    this.gradeBits = this.gradeBits.map(resizeBits);
    this.bloomBits = this.bloomBits.map(resizeBits);
    this.difficultyBits = this.difficultyBits.map(resizeBits);
    this.typeBits = this.typeBits.map(resizeBits);
    this.statusBits = this.statusBits.map(resizeBits);
  }

  public initDataset(count: number, onProgress?: (percent: number) => void): void {
    const start = performance.now();
    this.allocateStorage(count + EXTRA_ROW_CAPACITY);
    this.length = count;
    this.customRecords.clear();
    this.lastDeleteUndo = null;
    this.selectedCount = 0;

    const subjectLen = SUBJECT_OPTIONS.length;
    const gradeLen = GRADE_OPTIONS.length;
    const bloomLen = BLOOM_OPTIONS.length;
    const diffLen = DIFFICULTY_OPTIONS.length;
    const statusLen = STATUS_OPTIONS.length;
    const authorLen = AUTHORS.length;
    const reviewerLen = REVIEWERS.length;
    const baseDays = isoDateToEpochDays('2025-01-01');
    const chunkProgressStep = Math.max(50_000, Math.floor(count / 10));

    for (let i = 0; i < count; i++) {
      // Phân phối trực giao (orthogonal strides) để mọi tổ hợp thuộc tính đều có dữ liệu
      const sIdx = i % subjectLen;
      const tplList = TEMPLATES_BY_SUBJECT_IDX[sIdx];
      const tplIdx = tplList[(i + (i >>> 3)) % tplList.length];
      const tpl = QUESTION_TEMPLATES[tplIdx];

      const gIdx = Math.floor(i / subjectLen) % gradeLen;
      const bIdx = Math.floor(i / (subjectLen * gradeLen)) % bloomLen;
      const dIdx =
        Math.floor(i / (subjectLen * gradeLen * bloomLen)) % diffLen;
      const tIdx = QUESTION_TYPE_OPTIONS.indexOf(tpl.questionType);
      // Phân bố trạng thái thực tế (~55% active, ~15% in_review, ~15% draft, ~10% piloting, ~5% archived)
      const mod20 =
        Math.floor(i / (subjectLen * gradeLen * bloomLen * diffLen)) % 20;
      const stIdx =
        mod20 < 11 ? 0 : mod20 < 14 ? 1 : mod20 < 17 ? 2 : mod20 < 19 ? 3 : 4;
      const topicList = TOPICS_BY_SUBJECT[SUBJECT_OPTIONS[sIdx]];
      const tpIdx = Math.floor(i / 7) % topicList.length;

      const created = baseDays + (i % 700);
      const updated = created + (i % 25);

      this.subjectIdx[i] = sIdx;
      this.gradeIdx[i] = gIdx;
      this.bloomIdx[i] = bIdx;
      this.difficultyIdx[i] = dIdx;
      this.typeIdx[i] = tIdx;
      this.statusIdx[i] = stIdx < statusLen ? stIdx : 0;
      this.topicIdx[i] = tpIdx;
      this.authorIdx[i] = i % authorLen;
      this.reviewerIdx[i] = (i * 3) % reviewerLen;
      this.templateIdx[i] = tplIdx;
      this.version[i] = (i % 17 === 0 ? 2 : 1);
      this.usageCount[i] = stIdx === 0 ? (i * 19) % 450 : (i % 12);
      this.correctRate[i] = 18 + ((i * 29) % 78);
      this.discrimination[i] = 10 + ((i * 7) % 65); // 0.10 .. 0.74
      this.estimatedSec[i] = tpl.estimatedSeconds;
      this.createdDays[i] = created;
      this.updatedDays[i] = updated;
      this.deleted[i] = 0;

      setBit(this.activeMask, i);
      setBit(this.subjectBits[sIdx], i);
      setBit(this.gradeBits[gIdx], i);
      setBit(this.bloomBits[bIdx], i);
      setBit(this.difficultyBits[dIdx], i);
      setBit(this.typeBits[tIdx], i);
      setBit(this.statusBits[this.statusIdx[i]], i);

      if (onProgress && i > 0 && i % chunkProgressStep === 0) {
        onProgress(Math.round((i / count) * 100));
      }
    }

    onProgress?.(100);
    this.indexBuildTimeMs = Number((performance.now() - start).toFixed(2));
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
  ): { indices: Int32Array; facetCounts: FacetCounts; telemetry: EngineTelemetry } {
    const start = performance.now();
    const usedWords = Math.ceil(this.length / 32);
    const resultMask = new Uint32Array(usedWords);
    for (let w = 0; w < usedWords; w++) {
      resultMask[w] = this.activeMask[w];
    }

    const subjMask = this.buildMaskForFacet(
      filters.subjects.map((s) => SUBJECT_OPTIONS.indexOf(s)).filter((i) => i >= 0),
      this.subjectBits,
      usedWords,
    );
    const gradeMask = this.buildMaskForFacet(
      filters.gradeLevels.map((g) => GRADE_OPTIONS.indexOf(g)).filter((i) => i >= 0),
      this.gradeBits,
      usedWords,
    );
    const bloomMask = this.buildMaskForFacet(
      filters.bloomLevels.map((b) => BLOOM_OPTIONS.indexOf(b)).filter((i) => i >= 0),
      this.bloomBits,
      usedWords,
    );
    const diffMask = this.buildMaskForFacet(
      filters.difficulties.map((d) => DIFFICULTY_OPTIONS.indexOf(d)).filter((i) => i >= 0),
      this.difficultyBits,
      usedWords,
    );
    const typeMask = this.buildMaskForFacet(
      filters.questionTypes
        .map((t) => QUESTION_TYPE_OPTIONS.indexOf(t))
        .filter((i) => i >= 0),
      this.typeBits,
      usedWords,
    );
    const statusMask = this.buildMaskForFacet(
      filters.statuses.map((st) => STATUS_OPTIONS.indexOf(st)).filter((i) => i >= 0),
      this.statusBits,
      usedWords,
    );

    this.intersectInPlace(resultMask, subjMask, usedWords);
    this.intersectInPlace(resultMask, gradeMask, usedWords);
    this.intersectInPlace(resultMask, bloomMask, usedWords);
    this.intersectInPlace(resultMask, diffMask, usedWords);
    this.intersectInPlace(resultMask, typeMask, usedWords);
    this.intersectInPlace(resultMask, statusMask, usedWords);

    const normalizedKw = normalizeVietnamese(filters.keyword);

    // Pre-compute template / topic / author flags để lọc text 1M dòng trong < 2ms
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
        const codeMatch = /^[a-z]+-\d+-0*(\d+)$/.exec(normalizedKw);
        if (codeMatch) {
          const parsed = Number.parseInt(codeMatch[1], 10) - 1;
          if (parsed >= 0 && parsed < this.length) {
            idTargetIndex = parsed;
          }
        }
      }
    }

    // Quét các bit đang bật trong resultMask
    const matchedList = new Int32Array(this.length);
    let matchedCount = 0;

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

        if (rowIndex >= this.length) {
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
          } else {
            if (rowIndex === idTargetIndex) {
              isTextMatch = true;
            } else if (templateMatched![this.templateIdx[rowIndex]] === 1) {
              isTextMatch = true;
            } else if (
              topicMatchedBySubject![this.subjectIdx[rowIndex]]?.[
                this.topicIdx[rowIndex]
              ]
            ) {
              isTextMatch = true;
            } else if (authorMatched![this.authorIdx[rowIndex]] === 1) {
              isTextMatch = true;
            }
          }

          if (!isTextMatch) {
            clearBit(resultMask, rowIndex);
            continue;
          }
        }

        matchedList[matchedCount++] = rowIndex;
      }
    }

    const indices = matchedList.subarray(0, matchedCount);

    // Sắp xếp hiệu năng cao trên Int32Array trực tiếp bằng TypedArrays
    if (sortField === 'rowIndex') {
      if (sortDirection === 'desc') {
        indices.reverse();
      }
    } else {
      const sign = sortDirection === 'asc' ? 1 : -1;
      const sortAccessor = this.getSortAccessor(sortField);
      indices.sort((a, b) => (sortAccessor[a] - sortAccessor[b]) * sign);
    }

    // Copy ra buffer độc lập để sẵn sàng zero-copy transfer nếu chạy trong Worker
    const finalIndices = new Int32Array(indices);
    this.lastMatchedIndices = finalIndices;

    const facetCounts = this.computeFacetCounts(resultMask, usedWords);
    this.lastQueryTimeMs = Number((performance.now() - start).toFixed(2));

    return {
      indices: finalIndices,
      facetCounts,
      telemetry: this.getTelemetry(matchedCount),
    };
  }

  private getSortAccessor(
    field: Exclude<QuestionSortField, 'rowIndex'>,
  ): Uint8Array | Uint16Array {
    switch (field) {
      case 'createdAt':
        return this.createdDays;
      case 'difficulty':
        return this.difficultyIdx;
      case 'bloomLevel':
        return this.bloomIdx;
      case 'correctRate':
        return this.correctRate;
      case 'usageCount':
        return this.usageCount;
    }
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

  private computeFacetCounts(
    resultMask: Uint32Array,
    usedWords: number,
  ): FacetCounts {
    const subjects = {} as Record<QuestionSubject, number>;
    SUBJECT_OPTIONS.forEach((s, idx) => {
      subjects[s] = this.countIntersection(
        resultMask,
        this.subjectBits[idx],
        usedWords,
      );
    });

    const gradeLevels = {} as Record<GradeLevel, number>;
    GRADE_OPTIONS.forEach((g, idx) => {
      gradeLevels[g] = this.countIntersection(
        resultMask,
        this.gradeBits[idx],
        usedWords,
      );
    });

    const bloomLevels = {} as Record<BloomLevel, number>;
    BLOOM_OPTIONS.forEach((b, idx) => {
      bloomLevels[b] = this.countIntersection(
        resultMask,
        this.bloomBits[idx],
        usedWords,
      );
    });

    const difficulties = {} as Record<DifficultyLevel, number>;
    DIFFICULTY_OPTIONS.forEach((d, idx) => {
      difficulties[d] = this.countIntersection(
        resultMask,
        this.difficultyBits[idx],
        usedWords,
      );
    });

    const questionTypes = {} as Record<QuestionType, number>;
    QUESTION_TYPE_OPTIONS.forEach((t, idx) => {
      questionTypes[t] = this.countIntersection(
        resultMask,
        this.typeBits[idx],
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
    const subject = SUBJECT_OPTIONS[this.subjectIdx[rowIndex]];
    const gradeLevel = GRADE_OPTIONS[this.gradeIdx[rowIndex]];
    const bloomLevel = BLOOM_OPTIONS[this.bloomIdx[rowIndex]];
    const difficulty = DIFFICULTY_OPTIONS[this.difficultyIdx[rowIndex]];
    const questionType = QUESTION_TYPE_OPTIONS[this.typeIdx[rowIndex]];
    const status = STATUS_OPTIONS[this.statusIdx[rowIndex]];
    const createdAt = epochDaysToIsoDate(this.createdDays[rowIndex]);
    const updatedAt = epochDaysToIsoDate(this.updatedDays[rowIndex]);

    const custom = this.customRecords.get(rowIndex);
    if (custom) {
      return {
        rowIndex,
        id: custom.id,
        code: custom.code,
        version: this.version[rowIndex],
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
        correctRate: this.correctRate[rowIndex],
        discriminationIndex: Number((this.discrimination[rowIndex] / 100).toFixed(2)),
        estimatedSeconds: this.estimatedSec[rowIndex],
        status,
        author: custom.author,
        reviewer: custom.reviewer,
        createdAt,
        updatedAt,
      };
    }

    const tpl = QUESTION_TEMPLATES[this.templateIdx[rowIndex]];
    const topics = TOPICS_BY_SUBJECT[subject];
    const topic = topics[this.topicIdx[rowIndex]] ?? topics[0];
    const numStr = String(rowIndex + 1).padStart(7, '0');
    const gradeNum =
      gradeLevel === 'Đánh giá năng lực'
        ? 'DGNL'
        : gradeLevel.replace('Lớp ', '');

    return {
      rowIndex,
      id: `Q${numStr}`,
      code: `${SUBJECT_CODES[subject]}-${gradeNum}-${numStr}`,
      version: this.version[rowIndex],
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
      correctRate: this.correctRate[rowIndex],
      discriminationIndex: Number((this.discrimination[rowIndex] / 100).toFixed(2)),
      estimatedSeconds: this.estimatedSec[rowIndex],
      status,
      author: AUTHORS[this.authorIdx[rowIndex]] ?? AUTHORS[0],
      reviewer: REVIEWERS[this.reviewerIdx[rowIndex]] ?? REVIEWERS[0],
      createdAt,
      updatedAt,
    };
  }

  public getRows(indices: number[]): Question[] {
    return indices
      .filter((idx) => idx >= 0 && idx < this.length && this.deleted[idx] === 0)
      .map((idx) => this.hydrateRow(idx));
  }

  public addQuestion(input: QuestionMutationInput, initialVersion = 1): Question {
    const rowIndex = this.length;
    this.ensureCapacity(rowIndex + 1);
    this.length += 1;

    const sIdx = SUBJECT_OPTIONS.indexOf(input.subject);
    const gIdx = GRADE_OPTIONS.indexOf(input.gradeLevel);
    const bIdx = BLOOM_OPTIONS.indexOf(input.bloomLevel);
    const dIdx = DIFFICULTY_OPTIONS.indexOf(input.difficulty);
    const tIdx = QUESTION_TYPE_OPTIONS.indexOf(input.questionType);
    const stIdx = STATUS_OPTIONS.indexOf(input.status);
    const todayDays = isoDateToEpochDays(getTodayIsoDate());

    this.subjectIdx[rowIndex] = sIdx;
    this.gradeIdx[rowIndex] = gIdx;
    this.bloomIdx[rowIndex] = bIdx;
    this.difficultyIdx[rowIndex] = dIdx;
    this.typeIdx[rowIndex] = tIdx;
    this.statusIdx[rowIndex] = stIdx;
    this.version[rowIndex] = initialVersion;
    this.usageCount[rowIndex] = 0;
    this.correctRate[rowIndex] = 0;
    this.discrimination[rowIndex] = 0;
    this.estimatedSec[rowIndex] = input.estimatedSeconds;
    this.createdDays[rowIndex] = todayDays;
    this.updatedDays[rowIndex] = todayDays;
    this.deleted[rowIndex] = 0;

    setBit(this.activeMask, rowIndex);
    setBit(this.subjectBits[sIdx], rowIndex);
    setBit(this.gradeBits[gIdx], rowIndex);
    setBit(this.bloomBits[bIdx], rowIndex);
    setBit(this.difficultyBits[dIdx], rowIndex);
    setBit(this.typeBits[tIdx], rowIndex);
    setBit(this.statusBits[stIdx], rowIndex);

    const numStr = String(rowIndex + 1).padStart(7, '0');
    const gradeNum =
      input.gradeLevel === 'Đánh giá năng lực'
        ? 'DGNL'
        : input.gradeLevel.replace('Lớp ', '');
    const id = `Q${numStr}`;
    const code = `${SUBJECT_CODES[input.subject]}-${gradeNum}-${numStr}`;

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
      searchNormalized: normalizeVietnamese(
        `${id} ${code} ${input.content} ${input.topic} ${input.explanation} ${input.tags.join(' ')} ${input.author}`,
      ),
    });

    return this.hydrateRow(rowIndex);
  }

  public updateQuestion(rowIndex: number, input: QuestionMutationInput): Question {
    const existing = this.hydrateRow(rowIndex);

    // Cập nhật Bitsets khi enum thay đổi
    clearBit(this.subjectBits[this.subjectIdx[rowIndex]], rowIndex);
    clearBit(this.gradeBits[this.gradeIdx[rowIndex]], rowIndex);
    clearBit(this.bloomBits[this.bloomIdx[rowIndex]], rowIndex);
    clearBit(this.difficultyBits[this.difficultyIdx[rowIndex]], rowIndex);
    clearBit(this.typeBits[this.typeIdx[rowIndex]], rowIndex);
    clearBit(this.statusBits[this.statusIdx[rowIndex]], rowIndex);

    const sIdx = SUBJECT_OPTIONS.indexOf(input.subject);
    const gIdx = GRADE_OPTIONS.indexOf(input.gradeLevel);
    const bIdx = BLOOM_OPTIONS.indexOf(input.bloomLevel);
    const dIdx = DIFFICULTY_OPTIONS.indexOf(input.difficulty);
    const tIdx = QUESTION_TYPE_OPTIONS.indexOf(input.questionType);
    const stIdx = STATUS_OPTIONS.indexOf(input.status);

    this.subjectIdx[rowIndex] = sIdx;
    this.gradeIdx[rowIndex] = gIdx;
    this.bloomIdx[rowIndex] = bIdx;
    this.difficultyIdx[rowIndex] = dIdx;
    this.typeIdx[rowIndex] = tIdx;
    this.statusIdx[rowIndex] = stIdx;
    this.estimatedSec[rowIndex] = input.estimatedSeconds;
    this.updatedDays[rowIndex] = isoDateToEpochDays(getTodayIsoDate());

    setBit(this.subjectBits[sIdx], rowIndex);
    setBit(this.gradeBits[gIdx], rowIndex);
    setBit(this.bloomBits[bIdx], rowIndex);
    setBit(this.difficultyBits[dIdx], rowIndex);
    setBit(this.typeBits[tIdx], rowIndex);
    setBit(this.statusBits[stIdx], rowIndex);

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
      searchNormalized: normalizeVietnamese(
        `${existing.id} ${existing.code} ${input.content} ${input.topic} ${input.explanation} ${input.tags.join(' ')} ${input.author}`,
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
      },
      src.version + 1,
    );
  }

  public deleteRows(rowIndices: number[]): number {
    const valid: number[] = [];
    for (const idx of rowIndices) {
      if (idx >= 0 && idx < this.length && this.deleted[idx] === 0) {
        this.deleted[idx] = 1;
        clearBit(this.activeMask, idx);
        if (hasBit(this.selectionMask, idx)) {
          clearBit(this.selectionMask, idx);
          this.selectedCount = Math.max(0, this.selectedCount - 1);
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
      if (this.deleted[idx] === 1) {
        this.deleted[idx] = 0;
        setBit(this.activeMask, idx);
        restored++;
      }
    }

    this.lastDeleteUndo = null;
    return restored;
  }

  // Selection Bitset Operations (O(1) cho từng dòng, ~0.5ms cho 1 triệu dòng)
  public toggleRowSelection(rowIndex: number): boolean {
    if (rowIndex < 0 || rowIndex >= this.length || this.deleted[rowIndex] === 1) {
      return false;
    }
    if (hasBit(this.selectionMask, rowIndex)) {
      clearBit(this.selectionMask, rowIndex);
      this.selectedCount = Math.max(0, this.selectedCount - 1);
      return false;
    }
    setBit(this.selectionMask, rowIndex);
    this.selectedCount += 1;
    return true;
  }

  public selectRows(rowIndices: number[], selected: boolean): void {
    for (const idx of rowIndices) {
      if (idx < 0 || idx >= this.length || this.deleted[idx] === 1) {
        continue;
      }
      const currentlySelected = hasBit(this.selectionMask, idx);
      if (selected && !currentlySelected) {
        setBit(this.selectionMask, idx);
        this.selectedCount += 1;
      } else if (!selected && currentlySelected) {
        clearBit(this.selectionMask, idx);
        this.selectedCount = Math.max(0, this.selectedCount - 1);
      }
    }
  }

  public selectAllMatched(): void {
    this.selectionMask.fill(0);
    for (let i = 0; i < this.lastMatchedIndices.length; i++) {
      setBit(this.selectionMask, this.lastMatchedIndices[i]);
    }
    this.selectedCount = this.lastMatchedIndices.length;
  }

  public clearSelection(): void {
    this.selectionMask.fill(0);
    this.selectedCount = 0;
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
    const todayDays = isoDateToEpochDays(getTodayIsoDate());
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

        const oldStIdx = this.statusIdx[idx];
        if (oldStIdx !== targetStIdx) {
          clearBit(this.statusBits[oldStIdx], idx);
          this.statusIdx[idx] = targetStIdx;
          setBit(this.statusBits[targetStIdx], idx);
        }
        this.updatedDays[idx] = todayDays;
        updated++;
      }
    }

    return updated;
  }

  public bulkUpdateDifficulty(newDifficulty: DifficultyLevel): number {
    const targetDiffIdx = DIFFICULTY_OPTIONS.indexOf(newDifficulty);
    if (targetDiffIdx < 0 || this.selectedCount === 0) {
      return 0;
    }

    const usedWords = Math.ceil(this.length / 32);
    const todayDays = isoDateToEpochDays(getTodayIsoDate());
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

        const oldDiffIdx = this.difficultyIdx[idx];
        if (oldDiffIdx !== targetDiffIdx) {
          clearBit(this.difficultyBits[oldDiffIdx], idx);
          this.difficultyIdx[idx] = targetDiffIdx;
          setBit(this.difficultyBits[targetDiffIdx], idx);
        }
        this.updatedDays[idx] = todayDays;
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
    const deletedList: number[] = [];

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

        this.deleted[idx] = 1;
        clearBit(this.activeMask, idx);
        clearBit(this.selectionMask, idx);
        deletedList.push(idx);
      }
    }

    this.selectedCount = 0;
    if (deletedList.length > 0) {
      this.lastDeleteUndo = { rowIndices: new Int32Array(deletedList) };
    }
    return deletedList.length;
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
    const typedBytes = this.capacity * 22 + this.wordCount * 4 * 26;
    const customBytes = this.customRecords.size * 512;
    const estimatedMemoryMb = Number(
      ((typedBytes + customBytes) / (1024 * 1024)).toFixed(1),
    );

    return {
      totalRecords: activeTotal,
      matchedRecords,
      selectedCount: this.selectedCount,
      indexBuildTimeMs: this.indexBuildTimeMs,
      lastQueryTimeMs: this.lastQueryTimeMs,
      estimatedMemoryMb,
    };
  }
}
