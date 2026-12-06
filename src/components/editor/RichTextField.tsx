import { Sigma, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ClassicEditor as ClassicEditorType } from 'ckeditor5';
import type { CKEditor as CKEditorComponentType } from '@ckeditor/ckeditor5-react';
import { MathContent } from '../MathContent';
import { SymbolQuickPalette } from './SymbolQuickPalette';

interface RichTextFieldProps {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  placeholder?: string;
  error?: string;
  rows?: number;
  maxLength?: number;
  textareaRef?: React.RefObject<HTMLTextAreaElement>;
  onChange: (value: string) => void;
  onOpenMathModal: (onInsertSnippet: (snippet: string) => void) => void;
}

interface LoadedCkBundle {
  CKEditor: typeof CKEditorComponentType;
  ClassicEditor: typeof ClassicEditorType;
  config: Record<string, unknown>;
}

export function RichTextField({
  id,
  label,
  required = false,
  value,
  placeholder,
  error,
  rows = 3,
  maxLength,
  textareaRef,
  onChange,
  onOpenMathModal,
}: RichTextFieldProps) {
  const isJsdom =
    typeof navigator !== 'undefined' &&
    navigator.userAgent.toLowerCase().includes('jsdom');

  const [useRichMode, setUseRichMode] = useState(!isJsdom);
  const [ckBundle, setCkBundle] = useState<LoadedCkBundle | null>(null);
  const [showSymbols, setShowSymbols] = useState(false);
  const ckEditorInstanceRef = useRef<ClassicEditorType | null>(null);
  const internalTextareaRef = useRef<HTMLTextAreaElement>(null);
  const activeTextareaRef = textareaRef ?? internalTextareaRef;

  useEffect(() => {
    if (isJsdom || !useRichMode || ckBundle) {
      return;
    }

    let cancelled = false;
    void Promise.all([
      import('@ckeditor/ckeditor5-react'),
      import('ckeditor5'),
      import('ckeditor5/ckeditor5.css'),
    ]).then(([reactMod, ckMod]) => {
      if (cancelled) {
        return;
      }
      setCkBundle({
        CKEditor: reactMod.CKEditor,
        ClassicEditor: ckMod.ClassicEditor,
        config: {
          licenseKey: 'GPL',
          plugins: [
            ckMod.Essentials,
            ckMod.Paragraph,
            ckMod.Bold,
            ckMod.Italic,
            ckMod.Underline,
            ckMod.Subscript,
            ckMod.Superscript,
            ckMod.List,
            ckMod.Table,
            ckMod.TableToolbar,
            ckMod.Undo,
          ],
          toolbar: [
            'undo',
            'redo',
            '|',
            'bold',
            'italic',
            'underline',
            'subscript',
            'superscript',
            '|',
            'bulletedList',
            'numberedList',
            'insertTable',
          ],
        },
      });
    });

    return () => {
      cancelled = true;
    };
  }, [isJsdom, useRichMode, ckBundle]);

  const insertSnippet = (snippet: string) => {
    if (useRichMode && ckEditorInstanceRef.current) {
      const editor = ckEditorInstanceRef.current;
      editor.model.change((writer) => {
        const insertPosition = editor.model.document.selection.getFirstPosition();
        if (insertPosition) {
          writer.insertText(` ${snippet} `, insertPosition);
        }
      });
      onChange(editor.getData());
      editor.editing.view.focus();
      return;
    }

    const el = activeTextareaRef.current;
    if (!el) {
      onChange(`${value}${value ? ' ' : ''}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const nextValue = `${value.slice(0, start)}${snippet}${value.slice(end)}`;
    onChange(nextValue);
  };

  const hasMathOrRichTags =
    value.includes('$') || /<[a-z][\s\S]*>/i.test(value);

  const CkComponent = ckBundle?.CKEditor;

  return (
    <div className="form-field">
      <div className="rich-field-header">
        <label htmlFor={id} className="field-label">
          {label} {required && <span className="required-mark">*</span>}
        </label>

        <div className="rich-field-tools">
          <button
            type="button"
            className="btn-tool-pill"
            onClick={() => onOpenMathModal(insertSnippet)}
          >
            <Sigma size={13} aria-hidden="true" />
            Công thức (MathLive)
          </button>

          <button
            type="button"
            className={`btn-tool-pill${showSymbols ? ' btn-tool-pill--active' : ''}`}
            onClick={() => setShowSymbols((prev) => !prev)}
          >
            <Sparkles size={13} aria-hidden="true" />
            Ký hiệu nhanh
          </button>

          {!isJsdom && (
            <button
              type="button"
              className="btn-tool-pill"
              onClick={() => setUseRichMode((prev) => !prev)}
            >
              {useRichMode ? 'Chế độ Text/LaTeX' : 'CKEditor 5'}
            </button>
          )}
        </div>
      </div>

      {showSymbols && <SymbolQuickPalette onInsert={insertSnippet} />}

      {useRichMode && CkComponent && ckBundle ? (
        <div
          className={`ckeditor-shell${error ? ' ckeditor-shell--invalid' : ''}`}
        >
          <CkComponent
            editor={ckBundle.ClassicEditor}
            data={value}
            config={{
              ...ckBundle.config,
              placeholder,
            }}
            onReady={(editor) => {
              ckEditorInstanceRef.current = editor;
            }}
            onChange={(_event, editor) => {
              onChange(editor.getData());
            }}
          />
          <textarea
            id={id}
            className="sr-only"
            aria-label={label}
            aria-required={required}
            aria-invalid={Boolean(error)}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      ) : (
        <textarea
          ref={activeTextareaRef}
          id={id}
          rows={rows}
          maxLength={maxLength}
          className={`control-textarea${error ? ' control-invalid' : ''}`}
          placeholder={placeholder}
          value={value}
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}

      {hasMathOrRichTags && (
        <div className="math-preview-box">
          <span className="math-preview-label">
            Xem trước hiển thị (KaTeX + mhchem + HTML an toàn):
          </span>
          <MathContent text={value} />
        </div>
      )}
    </div>
  );
}
