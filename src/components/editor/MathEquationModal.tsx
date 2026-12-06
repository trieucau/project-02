import katex from 'katex';
import { Keyboard, Sigma, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { InlineAlert } from '../InlineAlert';
import { MathContent } from '../MathContent';

interface MathEquationModalProps {
  isOpen: boolean;
  targetLabel: string;
  initialLatex?: string;
  onClose: () => void;
  onInsert: (wrappedLatex: string) => void;
}

const MATH_PRESETS: { label: string; latex: string }[] = [
  { label: 'Phân số', latex: '\\frac{a}{b}' },
  { label: 'Phương trình bậc 2', latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
  { label: 'Tích phân', latex: '\\int_{a}^{b} f(x)\\,dx' },
  { label: 'Hệ 2 ẩn', latex: '\\begin{cases} ax + by = c \\\\ dx + ey = f \\end{cases}' },
  { label: 'Ma trận 2x2', latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { label: 'Hóa học (mhchem)', latex: '\\ce{Fe + 4HNO3 -> Fe(NO3)3 + NO ^ + 2H2O}' },
];

type MathfieldInstance = HTMLElement & {
  value: string;
  mathVirtualKeyboardPolicy: string;
  executeCommand: (cmd: string) => boolean;
  getValue: (format?: string) => string;
};

export function MathEquationModal({
  isOpen,
  targetLabel,
  initialLatex = '',
  onClose,
  onInsert,
}: MathEquationModalProps) {
  const [latex, setLatex] = useState(initialLatex);
  const [mathmlPreview, setMathmlPreview] = useState('');
  const [editorReady, setEditorReady] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const mathfieldRef = useRef<MathfieldInstance | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let disposed = false;
    setLatex(initialLatex);
    setMathmlPreview('');
    setEditorReady(false);

    const isJsdom =
      typeof navigator !== 'undefined' &&
      navigator.userAgent.toLowerCase().includes('jsdom');

    if (!isJsdom && hostRef.current) {
      const host = hostRef.current;
      void Promise.all([
        import('mathlive'),
        import('mathlive/fonts.css'),
      ]).then(([mod]) => {
        if (disposed || !host) {
          return;
        }
        const MathfieldCtor = mod.MathfieldElement;
        if (!MathfieldCtor) {
          return;
        }
        host.innerHTML = '';
        const mf = new MathfieldCtor() as unknown as MathfieldInstance;
        mf.className = 'mathlive-field';
        mf.mathVirtualKeyboardPolicy = 'manual';
        mf.value = initialLatex;

        mf.addEventListener('input', () => {
          const nextVal = mf.value;
          setLatex(nextVal);
          try {
            setMathmlPreview(mf.getValue('math-ml'));
          } catch {
            setMathmlPreview('');
          }
        });

        host.appendChild(mf);
        mathfieldRef.current = mf;
        setEditorReady(true);
        mf.focus();
      });
    }

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      disposed = true;
      mathfieldRef.current = null;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, initialLatex, onClose]);

  const latexSyntaxWarning = useMemo(() => {
    const cleaned = latex.trim();
    if (!cleaned) {
      return null;
    }
    try {
      katex.renderToString(cleaned, { throwOnError: true, displayMode: false });
      return null;
    } catch {
      return 'Cú pháp LaTeX có thể chưa hợp lệ (thiếu ngoặc hoặc lệnh chưa chuẩn).';
    }
  }, [latex]);

  if (!isOpen) {
    return null;
  }

  const applyLatex = (nextLatex: string) => {
    setLatex(nextLatex);
    if (mathfieldRef.current) {
      mathfieldRef.current.value = nextLatex;
      try {
        setMathmlPreview(mathfieldRef.current.getValue('math-ml'));
      } catch {
        setMathmlPreview('');
      }
    }
  };

  const handleToggleVirtualKeyboard = () => {
    mathfieldRef.current?.focus();
    mathfieldRef.current?.executeCommand('toggleVirtualKeyboard');
  };

  const handleConfirm = () => {
    const cleaned = latex.trim();
    if (!cleaned) {
      return;
    }
    onInsert(`$${cleaned}$`);
    onClose();
  };

  return (
    <div className="dialog-backdrop dialog-backdrop--top" onClick={onClose}>
      <div
        className="dialog-panel math-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="math-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-header">
          <div>
            <h2 id="math-modal-title" className="dialog-title">
              <Sigma size={17} aria-hidden="true" /> Trình soạn công thức trực quan (MathLive)
            </h2>
            <p className="dialog-subtitle">Đang chèn vào: {targetLabel}</p>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Đóng trình soạn công thức"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="dialog-body">
          <div className="math-presets-row">
            {MATH_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="preset-chip"
                onClick={() => applyLatex(preset.latex)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="form-field">
            <div className="math-field-header">
              <span className="field-label">
                Vùng soạn thảo công thức WYSIWYG
              </span>
              {editorReady && (
                <button
                  type="button"
                  className="btn-secondary btn-xs"
                  onClick={handleToggleVirtualKeyboard}
                >
                  <Keyboard size={13} aria-hidden="true" />
                  Bàn phím toán ảo
                </button>
              )}
            </div>
            <div ref={hostRef} className="mathlive-host" />
          </div>

          <div className="form-field">
            <label htmlFor="math-raw-latex" className="field-label">
              Mã LaTeX đồng bộ
            </label>
            <textarea
              id="math-raw-latex"
              rows={2}
              className="control-textarea mono-input"
              placeholder="Ví dụ: \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}"
              value={latex}
              onChange={(e) => applyLatex(e.target.value)}
            />
          </div>

          {latexSyntaxWarning && (
            <InlineAlert tone="warning" message={latexSyntaxWarning} />
          )}

          {latex.trim().length > 0 && (
            <div className="math-preview-box">
              <span className="math-preview-label">Kết quả hiển thị (KaTeX + mhchem):</span>
              <MathContent text={`$${latex.trim()}$`} />
              {mathmlPreview && (
                <details className="mathml-details">
                  <summary>Xem mã MathML chuẩn W3C</summary>
                  <code className="mathml-code">{mathmlPreview}</code>
                </details>
              )}
            </div>
          )}
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!latex.trim()}
            onClick={handleConfirm}
          >
            Chèn công thức
          </button>
        </div>
      </div>
    </div>
  );
}
