import { PAGE_SIZE_OPTIONS } from '../constants/question';
import { formatNumber } from '../utils/format';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageSizeChange,
  onPreviousPage,
  onNextPage,
}: PaginationProps) {
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const canGoPrevious = currentPage > 1 && totalItems > 0;
  const canGoNext = currentPage < totalPages && totalItems > 0;

  return (
    <nav className="pagination" aria-label="Phân trang danh sách câu hỏi">
      <div className="pagination-summary">
        <span>
          Hiển thị <strong>{formatNumber(startItem)}</strong>–
          <strong>{formatNumber(endItem)}</strong> trên tổng{' '}
          <strong>{formatNumber(totalItems)}</strong> câu hỏi
        </span>

        <label className="page-size-control">
          <span>Số dòng:</span>
          <select
            aria-label="Số dòng mỗi trang"
            className="control-select control-select--sm"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size} / trang
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="pagination-actions">
        <button
          type="button"
          className="btn-secondary"
          disabled={!canGoPrevious}
          onClick={onPreviousPage}
        >
          Trang trước
        </button>

        <span className="pagination-page-info" aria-live="polite">
          Trang <strong>{formatNumber(currentPage)}</strong> /{' '}
          <strong>{formatNumber(totalPages)}</strong>
        </span>

        <button
          type="button"
          className="btn-secondary"
          disabled={!canGoNext}
          onClick={onNextPage}
        >
          Trang sau
        </button>
      </div>
    </nav>
  );
}
