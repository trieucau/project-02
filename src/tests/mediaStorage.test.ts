import { describe, expect, it } from 'vitest';
import {
  commitDraftAttachments,
  prepareDraftAttachment,
  resolveAttachmentDisplayUrl,
  validateExternalImageUrl,
} from '../services/mediaStorage';

describe('mediaStorage — Chuẩn bị, Nén, Sanitize & Lưu Blob', () => {
  it('từ chối file sai định dạng hoặc vượt quá 5 MB', async () => {
    const badTypeFile = new File(['hello'], 'doc.pdf', {
      type: 'application/pdf',
    });
    const res1 = await prepareDraftAttachment(badTypeFile);
    expect(res1.error).toContain('Định dạng ảnh không hợp lệ');

    const hugeBuffer = new Uint8Array(5 * 1024 * 1024 + 10);
    const hugeFile = new File([hugeBuffer], 'huge.png', { type: 'image/png' });
    const res2 = await prepareDraftAttachment(hugeFile);
    expect(res2.error).toContain('5 MB');
  });

  it('làm sạch XSS trong file SVG trước khi đóng gói Blob', async () => {
    const dirtySvg =
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><circle cx="10" cy="10" r="5"/></svg>';
    const svgFile = new File([dirtySvg], 'diagram.svg', {
      type: 'image/svg+xml',
    });

    const res = await prepareDraftAttachment(svgFile, 'Đường tròn');
    expect(res.error).toBeUndefined();
    expect(res.draft?.pendingBlob).toBeDefined();

    const blob = res.draft!.pendingBlob!;
    const sanitizedText = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.readAsText(blob);
    });
    expect(sanitizedText).not.toContain('<script>');
    expect(sanitizedText).toContain('circle');
  });

  it('chặn URL nguy hiểm và chỉ commit Blob vào kho khi Lưu', async () => {
    expect(validateExternalImageUrl('javascript:alert(1)')).toBeNull();
    expect(validateExternalImageUrl('https://cdn.example.com/a.webp')).toBe(
      'https://cdn.example.com/a.webp',
    );

    const pngFile = new File([new Uint8Array([137, 80, 78, 71])], 'graph.png', {
      type: 'image/png',
    });
    const prepared = await prepareDraftAttachment(pngFile, 'Đồ thị hàm số');
    expect(prepared.draft).toBeDefined();

    // Trước khi commit: chưa lưu vào kho
    const beforeCommit = await resolveAttachmentDisplayUrl(
      prepared.draft!.attachment,
    );
    expect(beforeCommit).toBeNull();

    // Khi commit: lưu thành công
    const committed = await commitDraftAttachments([prepared.draft!]);
    expect(committed).toHaveLength(1);
    expect(committed[0].alt).toBe('Đồ thị hàm số');
  });
});
