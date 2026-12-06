import { AlertTriangle, Image as ImageIcon, X, ZoomIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { resolveAttachmentDisplayUrl } from '../services/mediaStorage';
import type { QuestionAttachment } from '../types/question';

interface MediaImageProps {
  attachment: QuestionAttachment;
  preferThumb?: boolean;
  className?: string;
  onZoom?: (attachment: QuestionAttachment, url: string) => void;
}

export function MediaImage({
  attachment,
  preferThumb = false,
  className = '',
  onZoom,
}: MediaImageProps) {
  const [src, setSrc] = useState<string | null>(attachment.url ?? null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadFailed(false);
    void resolveAttachmentDisplayUrl(attachment, preferThumb).then((url) => {
      if (!cancelled) {
        setSrc(url);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [attachment, preferThumb]);

  if (loadFailed) {
    return (
      <div
        className={`media-error-box ${className}`}
        role="alert"
        title={`Không thể tải ảnh: ${attachment.alt || attachment.name}`}
      >
        <AlertTriangle size={14} aria-hidden="true" />
        <span>Ảnh lỗi</span>
      </div>
    );
  }

  if (!src) {
    return (
      <div
        className={`media-placeholder ${className}`}
        title={attachment.alt || attachment.name}
      >
        <ImageIcon size={14} aria-hidden="true" />
      </div>
    );
  }

  if (onZoom) {
    return (
      <button
        type="button"
        className={`media-zoom-btn ${className}`}
        title={`Phóng to ảnh: ${attachment.alt || attachment.name}`}
        onClick={() => onZoom(attachment, src)}
      >
        <img
          src={src}
          alt={attachment.alt || attachment.name}
          width={attachment.width}
          height={attachment.height}
          loading="lazy"
          decoding="async"
          className="media-img"
          onError={() => setLoadFailed(true)}
        />
        <span className="media-zoom-overlay" aria-hidden="true">
          <ZoomIn size={14} />
        </span>
      </button>
    );
  }

  return (
    <img
      src={src}
      alt={attachment.alt || attachment.name}
      width={attachment.width}
      height={attachment.height}
      loading="lazy"
      decoding="async"
      className={className ? `media-img ${className}` : 'media-img'}
      onError={() => setLoadFailed(true)}
    />
  );
}

interface GridMediaLeadingProps {
  attachments: QuestionAttachment[];
  onZoom?: (attachment: QuestionAttachment, url: string) => void;
}

/**
 * Hiển thị thumbnail kích thước cố định (38x38px) đặt PHÍA TRƯỚC nội dung câu hỏi,
 * giữ nguyên chiều cao hàng cho Virtual Grid và cho phép bấm để phóng to nhanh.
 */
export function GridMediaLeading({
  attachments,
  onZoom,
}: GridMediaLeadingProps) {
  const [fullUrl, setFullUrl] = useState<string | null>(
    attachments[0]?.url ?? null,
  );
  const first = attachments[0];

  useEffect(() => {
    if (!first || !onZoom) {
      return;
    }
    let cancelled = false;
    void resolveAttachmentDisplayUrl(first, false).then((url) => {
      if (!cancelled) {
        setFullUrl(url);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [first, onZoom]);

  if (!first) {
    return null;
  }

  const content = (
    <>
      <MediaImage
        attachment={first}
        preferThumb
        className="grid-media-thumb-img"
      />
      {attachments.length > 1 && (
        <span className="grid-media-count">+{attachments.length - 1}</span>
      )}
    </>
  );

  if (onZoom && fullUrl) {
    return (
      <button
        type="button"
        className="grid-media-leading"
        title={`Xem ảnh (${attachments.length} ảnh): ${first.alt || first.name}`}
        aria-label={`Xem ảnh minh họa (${attachments.length} ảnh)`}
        onClick={(e) => {
          e.stopPropagation();
          onZoom(first, fullUrl);
        }}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      className="grid-media-leading"
      title={`${attachments.length} ảnh minh họa`}
      aria-label={`${attachments.length} ảnh`}
    >
      {content}
    </span>
  );
}

interface ImageLightboxModalProps {
  item: { attachment: QuestionAttachment; url: string } | null;
  onClose: () => void;
}

export function ImageLightboxModal({ item, onClose }: ImageLightboxModalProps) {
  useEffect(() => {
    if (!item) {
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [item, onClose]);

  if (!item) {
    return null;
  }

  return (
    <div className="dialog-backdrop dialog-backdrop--top" onClick={onClose}>
      <div
        className="lightbox-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Xem phóng to ${item.attachment.alt || item.attachment.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lightbox-header">
          <span>{item.attachment.alt || item.attachment.name}</span>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Đóng xem ảnh"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="lightbox-body">
          <img
            src={item.url}
            alt={item.attachment.alt || item.attachment.name}
            className="lightbox-img"
          />
        </div>
      </div>
    </div>
  );
}
