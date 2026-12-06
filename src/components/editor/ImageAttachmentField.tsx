import { ImagePlus, Link2, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  createDraftFromExternalUrl,
  prepareDraftAttachment,
  revokeSafeObjectUrl,
} from '../../services/mediaStorage';
import type { DraftQuestionAttachment, NoticeTone } from '../../types/question';
import { InlineAlert } from '../InlineAlert';

interface ImageAttachmentFieldProps {
  drafts: DraftQuestionAttachment[];
  maxImages?: number;
  onChange: (next: DraftQuestionAttachment[]) => void;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return 'URL';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ImageAttachmentField({
  drafts,
  maxImages = 4,
  onChange,
}: ImageAttachmentFieldProps) {
  const [feedback, setFeedback] = useState<{
    tone: NoticeTone;
    message: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | File[]) => {
    setFeedback(null);
    const remaining = maxImages - drafts.length;
    if (remaining <= 0) {
      setFeedback({
        tone: 'warning',
        message: `Đã đạt giới hạn tối đa ${maxImages} hình ảnh cho một câu hỏi.`,
      });
      return;
    }

    setIsProcessing(true);
    const nextDrafts = [...drafts];
    const inputList = Array.from(files);
    if (inputList.length > remaining) {
      setFeedback({
        tone: 'warning',
        message: `Chỉ lấy ${remaining} ảnh đầu tiên do giới hạn tối đa ${maxImages} ảnh.`,
      });
    }

    const list = inputList.slice(0, remaining);
    let addedCount = 0;

    for (const file of list) {
      const res = await prepareDraftAttachment(file);
      if (res.error) {
        setFeedback({ tone: 'error', message: res.error });
        continue;
      }
      if (res.draft) {
        nextDrafts.push(res.draft);
        addedCount += 1;
        if (res.warning) {
          setFeedback({ tone: 'warning', message: res.warning });
        }
      }
    }

    setIsProcessing(false);
    onChange(nextDrafts);
    if (addedCount > 0 && !feedback) {
      setFeedback((prev) =>
        prev
          ? prev
          : {
              tone: 'success',
              message: `Đã đính kèm tạm ${addedCount} ảnh (sẽ lưu chính thức khi bấm Lưu).`,
            },
      );
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const items = event.clipboardData?.items;
    if (!items) {
      return;
    }
    const imageFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) {
          imageFiles.push(f);
        }
      }
    }
    if (imageFiles.length > 0) {
      event.preventDefault();
      void handleFiles(imageFiles);
    }
  };

  const handleAddExternalUrl = () => {
    setFeedback(null);
    if (drafts.length >= maxImages) {
      setFeedback({
        tone: 'warning',
        message: `Đã đạt giới hạn tối đa ${maxImages} hình ảnh cho một câu hỏi.`,
      });
      return;
    }
    const res = createDraftFromExternalUrl(urlInput);
    if (res.error) {
      setFeedback({ tone: 'error', message: res.error });
      return;
    }
    if (res.draft) {
      onChange([...drafts, res.draft]);
      setUrlInput('');
      setShowUrlInput(false);
      setFeedback({
        tone: 'success',
        message: 'Đã thêm liên kết hình ảnh hợp lệ.',
      });
    }
  };

  const handleRemove = (idx: number) => {
    const target = drafts[idx];
    if (target?.pendingBlob) {
      revokeSafeObjectUrl(target.previewUrl);
    }
    onChange(drafts.filter((_, i) => i !== idx));
  };

  const handleAltChange = (idx: number, alt: string) => {
    onChange(
      drafts.map((item, i) =>
        i === idx
          ? { ...item, attachment: { ...item.attachment, alt } }
          : item,
      ),
    );
  };

  return (
    <div className="form-field" onPaste={handlePaste}>
      <div className="rich-field-header">
        <span className="field-label">
          Hình ảnh minh họa ({drafts.length}/{maxImages}) — giữ tạm tới khi bấm Lưu
        </span>
        <div className="rich-field-tools">
          <button
            type="button"
            className="btn-tool-pill"
            disabled={isProcessing || drafts.length >= maxImages}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={13} aria-hidden="true" />
            Chọn ảnh
          </button>
          <button
            type="button"
            className="btn-tool-pill"
            disabled={drafts.length >= maxImages}
            onClick={() => setShowUrlInput((prev) => !prev)}
          >
            <Link2 size={13} aria-hidden="true" />
            Dán URL ảnh
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        multiple
        className="sr-only"
        aria-label="Tải lên hình ảnh câu hỏi"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      <div
        className={`media-dropzone${isDragging ? ' media-dropzone--active' : ''}`}
        tabIndex={0}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files.length > 0) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
      >
        <ImagePlus size={16} aria-hidden="true" />
        <span>
          {isProcessing
            ? 'Đang nén WebP & tạo thumbnail...'
            : 'Kéo thả ảnh vào đây, bấm Chọn ảnh hoặc nhấn Ctrl+V để dán từ Clipboard (tự nén WebP, tối đa 5 MB).'}
        </span>
      </div>

      {showUrlInput && (
        <div className="media-url-row">
          <input
            type="url"
            className="control-input"
            placeholder="https://example.com/hinh-minh-hoa.png"
            aria-label="Nhập URL hình ảnh"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={handleAddExternalUrl}
          >
            Thêm
          </button>
        </div>
      )}

      {feedback && (
        <InlineAlert
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {drafts.length > 0 && (
        <div className="draft-media-list">
          {drafts.map((item, idx) => (
            <div key={item.attachment.id} className="draft-media-card">
              <div className="draft-media-thumb-wrap">
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt={item.attachment.alt}
                    className="draft-media-thumb"
                  />
                ) : (
                  <ImagePlus size={18} />
                )}
              </div>
              <div className="draft-media-meta">
                <div className="draft-media-info">
                  <strong>{item.attachment.name}</strong>
                  <span>
                    {item.attachment.width}×{item.attachment.height} ·{' '}
                    {formatBytes(item.attachment.sizeBytes)}
                  </span>
                </div>
                <input
                  type="text"
                  className="control-input control-input--xs"
                  aria-label={`Mô tả ảnh ${idx + 1}`}
                  placeholder="Nhập mô tả ảnh (alt text)..."
                  value={item.attachment.alt}
                  onChange={(e) => handleAltChange(idx, e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn-option-tool btn-option-tool--danger"
                aria-label={`Xóa ảnh ${item.attachment.name}`}
                onClick={() => handleRemove(idx)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
