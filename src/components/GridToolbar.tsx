import { Columns3, Plus, Rows3, ScrollText, Timer } from 'lucide-react';
import { useState } from 'react';
import {
  OPTIONAL_COLUMN_LABELS,
  type OptionalColumnKey,
} from '../constants/question';
import type { RowDensity, ViewMode } from '../types/question';

interface GridToolbarProps {
  viewMode: ViewMode;
  density: RowDensity;
  visibleColumns: Record<OptionalColumnKey, boolean>;
  toastDurationMs: number;
  onChangeViewMode: (mode: ViewMode) => void;
  onChangeDensity: (density: RowDensity) => void;
  onToggleColumn: (col: OptionalColumnKey) => void;
  onChangeToastDuration: (durationMs: number) => void;
  onOpenAddDialog: () => void;
}

const TOAST_DURATION_OPTIONS: { label: string; value: number }[] = [
  { label: 'Toast: 3 giây', value: 3000 },
  { label: 'Toast: 5 giây', value: 5000 },
  { label: 'Toast: 8 giây', value: 8000 },
  { label: 'Toast: 12 giây', value: 12000 },
  { label: 'Toast: Không tự tắt', value: 0 },
];

export function GridToolbar({
  viewMode,
  density,
  visibleColumns,
  toastDurationMs,
  onChangeViewMode,
  onChangeDensity,
  onToggleColumn,
  onChangeToastDuration,
  onOpenAddDialog,
}: GridToolbarProps) {
  const [columnsOpen, setColumnsOpen] = useState(false);

  return (
    <div className="grid-toolbar">
      <div className="grid-toolbar-left">
        <div className="segmented-control" role="group" aria-label="Chế độ hiển thị">
          <button
            type="button"
            className={`seg-btn${viewMode === 'virtual' ? ' seg-btn--active' : ''}`}
            onClick={() => onChangeViewMode('virtual')}
          >
            <ScrollText size={14} aria-hidden="true" />
            Cuộn ảo 10M dòng
          </button>
          <button
            type="button"
            className={`seg-btn${viewMode === 'paginated' ? ' seg-btn--active' : ''}`}
            onClick={() => onChangeViewMode('paginated')}
          >
            <Rows3 size={14} aria-hidden="true" />
            Phân trang
          </button>
        </div>

        <div className="segmented-control" role="group" aria-label="Mật độ dòng">
          <button
            type="button"
            className={`seg-btn${density === 'compact' ? ' seg-btn--active' : ''}`}
            onClick={() => onChangeDensity('compact')}
          >
            Gọn
          </button>
          <button
            type="button"
            className={`seg-btn${density === 'comfortable' ? ' seg-btn--active' : ''}`}
            onClick={() => onChangeDensity('comfortable')}
          >
            Thoáng
          </button>
        </div>

        <div className="columns-popover-wrap">
          <button
            type="button"
            className="btn-secondary"
            aria-expanded={columnsOpen}
            onClick={() => setColumnsOpen((prev) => !prev)}
          >
            <Columns3 size={15} aria-hidden="true" />
            Cột hiển thị
          </button>

          {columnsOpen && (
            <div className="columns-popover" role="menu">
              {(Object.keys(OPTIONAL_COLUMN_LABELS) as OptionalColumnKey[]).map(
                (key) => (
                  <label key={key} className="column-toggle-item">
                    <input
                      type="checkbox"
                      checked={visibleColumns[key]}
                      onChange={() => onToggleColumn(key)}
                    />
                    <span>{OPTIONAL_COLUMN_LABELS[key]}</span>
                  </label>
                ),
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid-toolbar-right">
        <label className="toast-duration-control">
          <Timer size={14} aria-hidden="true" />
          <select
            aria-label="Thời gian tự tắt toast"
            className="toast-duration-select"
            value={toastDurationMs}
            onChange={(e) => onChangeToastDuration(Number(e.target.value))}
          >
            {TOAST_DURATION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="btn-primary"
          onClick={onOpenAddDialog}
        >
          <Plus size={16} aria-hidden="true" />
          Thêm mới
        </button>
      </div>
    </div>
  );
}
