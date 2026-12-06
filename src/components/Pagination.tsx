interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPreviousPage: () => void;
  onNextPage: () => void;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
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
        Hiển thị <strong>{startItem}</strong>–<strong>{endItem}</strong> trên tổng{' '}
        <strong>{totalItems}</strong> câu hỏi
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
          Trang <strong>{currentPage}</strong> / <strong>{totalPages}</strong>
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
