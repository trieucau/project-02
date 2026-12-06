import { CheckSquare, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import {
  DIFFICULTY_OPTIONS,
  STATUS_CONFIG,
  STATUS_OPTIONS,
} from '../constants/question';
import type { DifficultyLevel, QuestionStatus } from '../types/question';
import { formatNumber } from '../utils/format';
import { InlineAlert } from './InlineAlert';

interface BulkActionBarProps {
  selectedCount: number;
  activeInUseSelectedCount: number;
  matchedRecords: number;
  onSelectAllMatched: () => void;
  onClearSelection: () => void;
  onBulkUpdateStatus: (status: QuestionStatus) => void;
  onBulkUpdateDifficulty: (difficulty: DifficultyLevel) => void;
  onBulkDelete: () => void;
}

export function BulkActionBar({
  selectedCount,
  activeInUseSelectedCount,
  matchedRecords,
  onSelectAllMatched,
  onClearSelection,
  onBulkUpdateStatus,
  onBulkUpdateDifficulty,
  onBulkDelete,
}: BulkActionBarProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (selectedCount === 0) {
    return null;
  }

  const isLargeSelection = selectedCount >= 10_000;
  const hasHighImpactWarning = isLargeSelection || activeInUseSelectedCount > 0;

  let warningMsg = '';
  if (isLargeSelection && activeInUseSelectedCount > 0) {
    warningMsg = `Cảnh báo tác động lớn: Đang chọn ${formatNumber(selectedCount)} câu hỏi, trong đó có ${formatNumber(activeInUseSelectedCount)} câu đang sử dụng trong đề thi.`;
  } else if (isLargeSelection) {
    warningMsg = `Cảnh báo tác động lớn: Thao tác hàng loạt sẽ áp dụng cho ${formatNumber(selectedCount)} câu hỏi cùng lúc.`;
  } else if (activeInUseSelectedCount > 0) {
    warningMsg = `Lưu ý: Có ${formatNumber(activeInUseSelectedCount)} câu hỏi đang ở trạng thái "Đang sử dụng" và đã từng xuất hiện trong đề thi.`;
  }

  return (
    <div className="bulk-bar-wrap" role="region" aria-label="Thao tác hàng loạt">
      <div className="bulk-bar">
        <div className="bulk-bar-info">
          <CheckSquare size={16} aria-hidden="true" />
          <span>
            Đã chọn <strong>{formatNumber(selectedCount)}</strong> câu hỏi
          </span>
          {selectedCount < matchedRecords && (
            <button
              type="button"
              className="btn-bulk-link"
              onClick={onSelectAllMatched}
            >
              Chọn tất cả {formatNumber(matchedRecords)} kết quả đang lọc
            </button>
          )}
          <button
            type="button"
            className="btn-bulk-ghost"
            aria-label="Bỏ chọn tất cả"
            onClick={() => {
              setConfirmDelete(false);
              onClearSelection();
            }}
          >
            <X size={14} aria-hidden="true" />
            Bỏ chọn
          </button>
        </div>

        <div className="bulk-bar-actions">
          <select
            aria-label="Đổi trạng thái hàng loạt"
            className="bulk-select"
            value=""
            onChange={(e) => {
              const val = e.target.value as QuestionStatus | '';
              if (val) {
                onBulkUpdateStatus(val);
              }
            }}
          >
            <option value="">Đổi trạng thái hàng loạt...</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {STATUS_CONFIG[st].label}
              </option>
            ))}
          </select>

          <select
            aria-label="Đổi độ khó hàng loạt"
            className="bulk-select"
            value=""
            onChange={(e) => {
              const val = e.target.value as DifficultyLevel | '';
              if (val) {
                onBulkUpdateDifficulty(val);
              }
            }}
          >
            <option value="">Đổi độ khó hàng loạt...</option>
            {DIFFICULTY_OPTIONS.map((diff) => (
              <option key={diff} value={diff}>
                {diff}
              </option>
            ))}
          </select>

          {!confirmDelete ? (
            <button
              type="button"
              className="btn-danger"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={14} aria-hidden="true" />
              Xóa đã chọn
            </button>
          ) : (
            <div className="bulk-confirm-group">
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  setConfirmDelete(false);
                  onBulkDelete();
                }}
              >
                Xác nhận xóa ({formatNumber(selectedCount)})
              </button>
              <button
                type="button"
                className="btn-bulk-ghost"
                onClick={() => setConfirmDelete(false)}
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </div>

      {hasHighImpactWarning && (
        <InlineAlert
          tone="warning"
          message={warningMsg}
          className="inline-alert--flush"
        />
      )}
    </div>
  );
}
