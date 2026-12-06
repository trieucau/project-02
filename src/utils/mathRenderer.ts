import DOMPurify from 'dompurify';
import katex from 'katex';
import 'katex/contrib/mhchem';

export { stripHtmlToText } from './format';

const INLINE_MATH_REGEX = /\$([^$]+)\$/g;
const RICH_HTML_TAG_REGEX =
  /<\/?(p|strong|em|u|s|sub|sup|ul|ol|li|table|tbody|thead|tr|td|th|br|h[1-6]|blockquote)\b/i;

const KATEX_ALLOWED_CONFIG = {
  ADD_TAGS: [
    'math',
    'semantics',
    'mrow',
    'mi',
    'mo',
    'mn',
    'msup',
    'msub',
    'mfrac',
    'msqrt',
    'mtext',
    'annotation',
    'mspace',
    'mtable',
    'mtr',
    'mtd',
  ],
  ADD_ATTR: [
    'xmlns',
    'encoding',
    'mathvariant',
    'displaystyle',
    'scriptlevel',
    'aria-hidden',
  ],
};

/**
 * Render an toàn cả HTML giàu định dạng (từ CKEditor 5) lẫn công thức Toán/Lý/Hóa ($...$, \ce{...})
 * qua KaTeX + mhchem và làm sạch XSS bằng DOMPurify.
 */
export function renderSafeMathHtml(rawText: string): string {
  const mathTokens: string[] = [];

  // 1. Tách các đoạn công thức $...$ trước để dấu <, > trong toán học không bị hiểu nhầm là HTML tag
  const skeleton = rawText.replace(
    INLINE_MATH_REGEX,
    (_full, formula: string) => {
      const idx = mathTokens.length;
      const decodedFormula = formula
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/&nbsp;/g, ' ');

      let rendered = '';
      try {
        rendered = katex.renderToString(decodedFormula, {
          throwOnError: false,
          displayMode: false,
        });
      } catch {
        rendered = `<code>${decodedFormula}</code>`;
      }

      mathTokens.push(rendered);
      return `@@MATH_TOKEN_${idx}@@`;
    },
  );

  // 2. Nếu là text thuần (không có tag CKEditor) thì escape ký tự đặc biệt trước khi sanitize
  const normalizedSkeleton = RICH_HTML_TAG_REGEX.test(skeleton)
    ? skeleton
    : skeleton
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

  // 3. Làm sạch HTML chống XSS bằng DOMPurify
  const safeSkeleton = DOMPurify.sanitize(
    normalizedSkeleton,
    KATEX_ALLOWED_CONFIG,
  );

  // 4. Khôi phục các khối KaTeX đã render
  return safeSkeleton.replace(/@@MATH_TOKEN_(\d+)@@/g, (_m, idxStr: string) => {
    const tokenIdx = Number.parseInt(idxStr, 10);
    return mathTokens[tokenIdx] ?? '';
  });
}
