import DOMPurify from 'dompurify';
import katex from 'katex';

const INLINE_MATH_REGEX = /\$([^$]+)\$/g;

/**
 * Render chuỗi chứa công thức LaTeX ($...$) bằng KaTeX và sanitize bằng DOMPurify
 * để hiển thị công thức Toán/Lý/Hóa chuẩn xác, chống XSS.
 */
export function renderSafeMathHtml(rawText: string): string {
  const escaped = rawText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const withMath = escaped.replace(INLINE_MATH_REGEX, (_full, formula: string) => {
    try {
      const unescapedFormula = formula
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
      return katex.renderToString(unescapedFormula, {
        throwOnError: false,
        displayMode: false,
      });
    } catch {
      return `<code>${formula}</code>`;
    }
  });

  return DOMPurify.sanitize(withMath);
}
