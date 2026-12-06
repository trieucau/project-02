import { useMemo } from 'react';
import { renderSafeMathHtml } from '../utils/mathRenderer';

interface MathContentProps {
  text: string;
  className?: string;
}

export function MathContent({ text, className }: MathContentProps) {
  const sanitizedHtml = useMemo(() => renderSafeMathHtml(text), [text]);

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
}
