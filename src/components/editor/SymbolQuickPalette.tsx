import { useState } from 'react';

interface SymbolQuickPaletteProps {
  onInsert: (snippet: string) => void;
  compact?: boolean;
}

interface SymbolItem {
  label: string;
  snippet: string;
  title: string;
}

const SYMBOL_GROUPS: { id: string; name: string; items: SymbolItem[] }[] = [
  {
    id: 'math',
    name: 'Toán học',
    items: [
      { label: 'a/b', snippet: '$\\frac{a}{b}$', title: 'Phân số' },
      { label: '√x', snippet: '$\\sqrt{x}$', title: 'Căn bậc hai' },
      { label: 'xⁿ', snippet: '$x^{n}$', title: 'Số mũ' },
      { label: 'xₙ', snippet: '$x_{n}$', title: 'Chỉ số dưới' },
      { label: '∫', snippet: '$\\int_{a}^{b} f(x)\\,dx$', title: 'Tích phân' },
      { label: '∑', snippet: '$\\sum_{i=1}^{n}$', title: 'Tổng Sigma' },
      { label: 'lim', snippet: '$\\lim_{x \\to 0}$', title: 'Giới hạn' },
      { label: '±', snippet: '$\\pm$', title: 'Cộng trừ' },
      { label: '≤', snippet: '$\\le$', title: 'Nhỏ hơn hoặc bằng' },
      { label: '≥', snippet: '$\\ge$', title: 'Lớn hơn hoặc bằng' },
      { label: '≠', snippet: '$\\ne$', title: 'Khác' },
      { label: '≈', snippet: '$\\approx$', title: 'Xấp xỉ' },
      { label: '∞', snippet: '$\\infty$', title: 'Vô cực' },
    ],
  },
  {
    id: 'greek',
    name: 'Hy Lạp & Tập hợp',
    items: [
      { label: 'α', snippet: '$\\alpha$', title: 'Alpha' },
      { label: 'β', snippet: '$\\beta$', title: 'Beta' },
      { label: 'γ', snippet: '$\\gamma$', title: 'Gamma' },
      { label: 'Δ', snippet: '$\\Delta$', title: 'Delta' },
      { label: 'π', snippet: '$\\pi$', title: 'Pi' },
      { label: 'θ', snippet: '$\\theta$', title: 'Theta' },
      { label: 'ω', snippet: '$\\omega$', title: 'Omega' },
      { label: '∈', snippet: '$\\in$', title: 'Thuộc' },
      { label: '∉', snippet: '$\\notin$', title: 'Không thuộc' },
      { label: '⊂', snippet: '$\\subset$', title: 'Tập con' },
      { label: '∪', snippet: '$\\cup$', title: 'Hợp' },
      { label: '∩', snippet: '$\\cap$', title: 'Giao' },
      { label: '∀', snippet: '$\\forall$', title: 'Với mọi' },
      { label: '∃', snippet: '$\\exists$', title: 'Tồn tại' },
      { label: 'ℝ', snippet: '$\\mathbb{R}$', title: 'Tập số thực' },
    ],
  },
  {
    id: 'science',
    name: 'Lý & Hóa',
    items: [
      { label: '⃗v', snippet: '$\\vec{v}$', title: 'Vectơ' },
      { label: '∠ABC', snippet: '$\\widehat{ABC}$', title: 'Góc' },
      { label: '⊥', snippet: '$\\perp$', title: 'Vuông góc' },
      { label: '∥', snippet: '$\\parallel$', title: 'Song song' },
      { label: '°C', snippet: '$^\\circ\\text{C}$', title: 'Độ C' },
      { label: '→', snippet: '$\\ce{->}$', title: 'Mũi tên phản ứng' },
      { label: '⇌', snippet: '$\\ce{<=>}$', title: 'Phản ứng thuận nghịch' },
      { label: '↑', snippet: '$\\uparrow$', title: 'Bay hơi' },
      { label: '↓', snippet: '$\\downarrow$', title: 'Kết tủa' },
      { label: 'H₂O', snippet: '$\\ce{H2O}$', title: 'Công thức hóa học' },
      { label: 'Fe²⁺', snippet: '$\\ce{Fe^{2+}}$', title: 'Ion' },
    ],
  },
];

export function SymbolQuickPalette({
  onInsert,
  compact = false,
}: SymbolQuickPaletteProps) {
  const [activeGroupId, setActiveGroupId] = useState(SYMBOL_GROUPS[0].id);
  const currentGroup =
    SYMBOL_GROUPS.find((g) => g.id === activeGroupId) ?? SYMBOL_GROUPS[0];

  return (
    <div
      className={`symbol-palette${compact ? ' symbol-palette--compact' : ''}`}
      role="region"
      aria-label="Bảng ký hiệu và công thức nhanh"
    >
      <div className="symbol-tabs">
        {SYMBOL_GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            className={`symbol-tab-btn${
              group.id === activeGroupId ? ' symbol-tab-btn--active' : ''
            }`}
            onClick={() => setActiveGroupId(group.id)}
          >
            {group.name}
          </button>
        ))}
      </div>

      <div className="symbol-grid">
        {currentGroup.items.map((item) => (
          <button
            key={item.label}
            type="button"
            className="symbol-btn"
            title={`${item.title} (${item.snippet})`}
            onClick={() => onInsert(item.snippet)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
