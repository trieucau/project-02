import DOMPurify from 'dompurify';
import type {
  DraftQuestionAttachment,
  QuestionAttachment,
} from '../types/question';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
] as const;

export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB trước nén
const MAX_FULL_DIMENSION = 1280;
const MAX_THUMB_DIMENSION = 96;
const MAX_LRU_OBJECT_URLS = 60;

const MEDIA_DB_NAME = 'question-bank-media-db';
const MEDIA_DB_VERSION = 1;
const MEDIA_STORE_NAME = 'media-blobs';

export interface MediaStorageAdapter {
  saveMedia(mediaId: string, fullBlob: Blob, thumbBlob?: Blob): Promise<void>;
  loadMediaBlob(mediaId: string, preferThumb?: boolean): Promise<Blob | null>;
}

function openMediaDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(MEDIA_DB_NAME, MEDIA_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
          db.createObjectStore(MEDIA_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

// Memory fallback dùng khi môi trường test (jsdom) không có IndexedDB
const memoryBlobFallback = new Map<string, Blob>();

const indexedDbMediaAdapter: MediaStorageAdapter = {
  async saveMedia(mediaId, fullBlob, thumbBlob) {
    memoryBlobFallback.set(mediaId, fullBlob);
    if (thumbBlob) {
      memoryBlobFallback.set(`thumb_${mediaId}`, thumbBlob);
    }

    const db = await openMediaDatabase();
    if (!db) {
      return;
    }

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
        const store = tx.objectStore(MEDIA_STORE_NAME);
        store.put(fullBlob, mediaId);
        if (thumbBlob) {
          store.put(thumbBlob, `thumb_${mediaId}`);
        }
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    });
  },

  async loadMediaBlob(mediaId, preferThumb = false) {
    const key = preferThumb ? `thumb_${mediaId}` : mediaId;
    const mem = memoryBlobFallback.get(key) ?? memoryBlobFallback.get(mediaId);
    if (mem) {
      return mem;
    }

    const db = await openMediaDatabase();
    if (!db) {
      return null;
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
        const store = tx.objectStore(MEDIA_STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => {
          const result = req.result as Blob | undefined;
          if (result) {
            db.close();
            resolve(result);
            return;
          }
          if (preferThumb) {
            const fallbackReq = store.get(mediaId);
            fallbackReq.onsuccess = () => {
              db.close();
              resolve((fallbackReq.result as Blob | undefined) ?? null);
            };
            fallbackReq.onerror = () => {
              db.close();
              resolve(null);
            };
            return;
          }
          db.close();
          resolve(null);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    });
  },
};

let activeAdapter: MediaStorageAdapter = indexedDbMediaAdapter;

export function setMediaStorageAdapter(adapter: MediaStorageAdapter): void {
  activeAdapter = adapter;
}

/**
 * LRU Cache cho ObjectURL nhằm tránh rò rỉ bộ nhớ khi cuộn bảng 10 triệu dòng.
 */
class LruObjectUrlCache {
  private cache = new Map<string, string>();

  get(key: string): string | undefined {
    const val = this.cache.get(key);
    if (!val) {
      return undefined;
    }
    this.cache.delete(key);
    this.cache.set(key, val);
    return val;
  }

  set(key: string, url: string): void {
    if (this.cache.has(key)) {
      const old = this.cache.get(key);
      if (old && old !== url && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(old);
      }
      this.cache.delete(key);
    }
    this.cache.set(key, url);

    if (this.cache.size > MAX_LRU_OBJECT_URLS) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        const oldestUrl = this.cache.get(oldestKey);
        this.cache.delete(oldestKey);
        if (oldestUrl && typeof URL.revokeObjectURL === 'function') {
          URL.revokeObjectURL(oldestUrl);
        }
      }
    }
  }

  clear(): void {
    for (const url of this.cache.values()) {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(url);
      }
    }
    this.cache.clear();
  }
}

export const mediaUrlCache = new LruObjectUrlCache();

export function createSafeObjectUrl(blob: Blob): string {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return URL.createObjectURL(blob);
  }
  return '';
}

export function revokeSafeObjectUrl(url?: string): void {
  if (
    url &&
    url.startsWith('blob:') &&
    typeof URL !== 'undefined' &&
    typeof URL.revokeObjectURL === 'function'
  ) {
    URL.revokeObjectURL(url);
  }
}

function generateMediaId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `med_${Date.now()}_${rand}`;
}

export function validateExternalImageUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

async function compressWithCanvas(
  file: Blob,
  maxDimension: number,
  quality: number,
): Promise<{ blob: Blob; width: number; height: number; mimeType: string }> {
  if (
    typeof createImageBitmap !== 'function' ||
    typeof document === 'undefined'
  ) {
    return {
      blob: file,
      width: 800,
      height: 600,
      mimeType: file.type || 'image/webp',
    };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(
      1,
      maxDimension / Math.max(bitmap.width, bitmap.height),
    );
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return {
        blob: file,
        width: bitmap.width,
        height: bitmap.height,
        mimeType: file.type || 'image/png',
      };
    }

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const compressed = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/webp', quality);
    });

    if (compressed && compressed.size > 0) {
      return {
        blob: compressed,
        width: targetW,
        height: targetH,
        mimeType: 'image/webp',
      };
    }

    return {
      blob: file,
      width: targetW,
      height: targetH,
      mimeType: file.type || 'image/png',
    };
  } catch {
    return {
      blob: file,
      width: 800,
      height: 600,
      mimeType: file.type || 'image/png',
    };
  }
}

/**
 * Chuẩn bị ảnh tạm ở client lúc đang soạn (nén WebP + tạo thumbnail + ObjectURL preview).
 * CHƯA ghi vào kho Media cho đến khi người dùng bấm "Lưu" để tránh file rác.
 */
function readBlobText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') {
    return blob.text();
  }
  if (typeof FileReader !== 'undefined') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(blob);
    });
  }
  return new Response(blob).text();
}

export async function prepareDraftAttachment(
  file: File,
  altText?: string,
): Promise<{ draft?: DraftQuestionAttachment; warning?: string; error?: string }> {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
    )
  ) {
    return {
      error:
        'Định dạng ảnh không hợp lệ. Chỉ hỗ trợ PNG, JPG, WebP, GIF hoặc SVG.',
    };
  }

  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return {
      error: 'Dung lượng ảnh vượt quá giới hạn 5 MB.',
    };
  }

  const mediaId = generateMediaId();
  const cleanName = file.name || `${mediaId}.webp`;
  const alt = altText?.trim() || cleanName.replace(/\.[^.]+$/, '');

  if (file.type === 'image/svg+xml') {
    const rawSvg = await readBlobText(file);
    const safeSvg = DOMPurify.sanitize(rawSvg, { USE_PROFILES: { svg: true } });
    const wasSanitized = safeSvg.length < rawSvg.length - 5;
    const svgBlob = new Blob([safeSvg], { type: 'image/svg+xml' });
    const previewUrl = createSafeObjectUrl(svgBlob);
    return {
      draft: {
        attachment: {
          id: mediaId,
          name: cleanName,
          alt,
          mimeType: 'image/svg+xml',
          width: 640,
          height: 480,
          sizeBytes: svgBlob.size,
        },
        previewUrl,
        pendingBlob: svgBlob,
      },
      warning: wasSanitized
        ? 'Đã tự động loại bỏ thẻ/thuộc tính không an toàn khỏi tệp SVG.'
        : undefined,
    };
  }

  const full = await compressWithCanvas(file, MAX_FULL_DIMENSION, 0.82);
  const thumb = await compressWithCanvas(full.blob, MAX_THUMB_DIMENSION, 0.72);
  const previewUrl = createSafeObjectUrl(full.blob);
  const savedPercent =
    file.size > 0 && full.blob.size < file.size
      ? Math.round(((file.size - full.blob.size) / file.size) * 100)
      : 0;

  return {
    draft: {
      attachment: {
        id: mediaId,
        name: cleanName,
        alt,
        mimeType: full.mimeType,
        width: full.width,
        height: full.height,
        sizeBytes: full.blob.size,
      },
      previewUrl,
      pendingBlob: full.blob,
      pendingThumbBlob: thumb.blob,
    },
    warning:
      savedPercent >= 15
        ? `Ảnh đã được tự động nén WebP (giảm ${savedPercent}% dung lượng) để tối ưu RAM.`
        : undefined,
  };
}

export function createDraftFromExternalUrl(
  rawUrl: string,
  altText?: string,
): { draft?: DraftQuestionAttachment; error?: string } {
  const safeUrl = validateExternalImageUrl(rawUrl);
  if (!safeUrl) {
    return {
      error: 'URL ảnh không hợp lệ (chỉ chấp nhận http:// hoặc https://).',
    };
  }

  const mediaId = generateMediaId();
  const nameFromUrl =
    safeUrl.split('/').pop()?.split('?')[0] || 'external-image';

  return {
    draft: {
      attachment: {
        id: mediaId,
        url: safeUrl,
        name: nameFromUrl,
        alt: altText?.trim() || nameFromUrl,
        mimeType: 'image/url',
        width: 800,
        height: 600,
        sizeBytes: 0,
      },
      previewUrl: safeUrl,
    },
  };
}

/**
 * Chỉ đẩy ảnh vào kho lưu trữ (IndexedDB / Media Server) khi người dùng xác nhận "Lưu".
 */
export async function commitDraftAttachments(
  drafts: DraftQuestionAttachment[],
): Promise<QuestionAttachment[]> {
  const committed: QuestionAttachment[] = [];

  for (const draft of drafts) {
    if (draft.pendingBlob) {
      await activeAdapter.saveMedia(
        draft.attachment.id,
        draft.pendingBlob,
        draft.pendingThumbBlob,
      );
    }
    committed.push({ ...draft.attachment });
  }

  return committed;
}

export function revokeDraftPreviews(drafts: DraftQuestionAttachment[]): void {
  for (const draft of drafts) {
    if (draft.pendingBlob) {
      revokeSafeObjectUrl(draft.previewUrl);
    }
  }
}

export async function resolveAttachmentDisplayUrl(
  attachment: QuestionAttachment,
  preferThumb = false,
): Promise<string | null> {
  if (attachment.url) {
    return attachment.url;
  }

  const cacheKey = `${preferThumb ? 'thumb_' : 'full_'}${attachment.id}`;
  const cached = mediaUrlCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const blob = await activeAdapter.loadMediaBlob(attachment.id, preferThumb);
  if (!blob) {
    return null;
  }

  const url = createSafeObjectUrl(blob);
  if (url) {
    mediaUrlCache.set(cacheKey, url);
  }
  return url || null;
}
