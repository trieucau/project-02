import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, ArrowUp, ArrowUpDown, Eye } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import type { OptionalColumnKey } from '../constants/question';
import type {
  Question,
  QuestionSortField,
  RowDensity,
  SortDirection,
  ViewMode,
} from '../types/question';
import { formatDate } from '../utils/format';
import {
  BloomBadge,
  DifficultyBadge,
  QuestionTypeBadge,
  StatusBadge,
} from './Badges';
import { MathContent } from './MathContent';

interface EnterpriseQuestionGridProps {
  viewMode: ViewMode;
  density: RowDensity;
  visibleColumns: Record<OptionalColumnKey, boolean>;
  matchedIndices: Int32Array;
  rowsByIndex: Record<number, Question>;
  paginatedRows: Question[];
  activeWindowIndices: number[];
  selectedMap: Record<number, boolean>;
  sortField: QuestionSortField;
  sortDirection: SortDirection;
  emptyMessage: string;
  onVirtualRangeChange: (range: { start: number; end: number }) => void;
  onToggleSort: (field: QuestionSortField) => void;
  onToggleSelectRow: (rowIndex: number) => void;
  onSelectVisibleRows: (selected: boolean) => void;
  onOpenDetail: (question: Question) => void;
}

const columnHelper = createColumnHelper<Question>();

function SortIcon({
  field,
  activeField,
  direction,
}: {
  field: QuestionSortField;
  activeField: QuestionSortField;
  direction: SortDirection;
}) {
  if (field !== activeField) {
    return <ArrowUpDown size={13} className="sort-icon sort-icon--idle" />;
  }
  return direction === 'asc' ? (
    <ArrowUp size={13} className="sort-icon sort-icon--active" />
  ) : (
    <ArrowDown size={13} className="sort-icon sort-icon--active" />
  );
}

export function EnterpriseQuestionGrid({
  viewMode,
  density,
  visibleColumns,
  matchedIndices,
  rowsByIndex,
  paginatedRows,
  activeWindowIndices,
  selectedMap,
  sortField,
  sortDirection,
  emptyMessage,
  onVirtualRangeChange,
  onToggleSort,
  onToggleSelectRow,
  onSelectVisibleRows,
  onOpenDetail,
}: EnterpriseQuestionGridProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const totalMatched = matchedIndices.length;

  const allVisibleSelected =
    activeWindowIndices.length > 0 &&
    activeWindowIndices.every((idx) => Boolean(selectedMap[idx]));

  const rowHeight = density === 'compact' ? 52 : 66;

  const rowVirtualizer = useVirtualizer({
    count: viewMode === 'virtual' ? totalMatched : 0,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => rowHeight,
    overscan: 10,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();

  useEffect(() => {
    if (viewMode !== 'virtual' || totalMatched === 0) {
      return;
    }
    if (virtualItems.length === 0) {
      onVirtualRangeChange({ start: 0, end: Math.min(totalMatched, 30) });
      return;
    }
    const first = virtualItems[0].index;
    const last = virtualItems[virtualItems.length - 1].index;
    const start = Math.max(0, first - 12);
    const end = Math.min(totalMatched, last + 13);
    onVirtualRangeChange({ start, end });
  }, [viewMode, totalMatched, virtualItems, onVirtualRangeChange]);

  // Cuộn về đầu khi đổi filter/sort làm thay đổi tập kết quả
  useEffect(() => {
    if (viewMode === 'virtual' && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [matchedIndices, viewMode]);

  const tableData = useMemo(() => {
    if (viewMode === 'paginated') {
      return paginatedRows;
    }
    return virtualItems
      .map((item) => rowsByIndex[matchedIndices[item.index]])
      .filter((q): q is Question => Boolean(q));
  }, [viewMode, paginatedRows, virtualItems, rowsByIndex, matchedIndices]);

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'select',
        size: 44,
        header: () => (
          <input
            type="checkbox"
            aria-label="Chọn tất cả dòng đang hiển thị"
            checked={allVisibleSelected}
            disabled={activeWindowIndices.length === 0}
            onChange={(e) => onSelectVisibleRows(e.target.checked)}
          />
        ),
        cell: (info) => {
          const row = info.row.original;
          return (
            <input
              type="checkbox"
              aria-label={`Chọn câu hỏi ${row.code}`}
              checked={Boolean(selectedMap[row.rowIndex])}
              onClick={(e) => e.stopPropagation()}
              onChange={() => onToggleSelectRow(row.rowIndex)}
            />
          );
        },
      }),
      columnHelper.accessor('id', {
        id: 'id',
        size: 112,
        header: () => (
          <button
            type="button"
            className="sort-header-btn"
            onClick={() => onToggleSort('rowIndex')}
          >
            <span>ID</span>
            <SortIcon
              field="rowIndex"
              activeField={sortField}
              direction={sortDirection}
            />
          </button>
        ),
        cell: (info) => (
          <div className="cell-id-group">
            <span className="cell-id">{info.getValue()}</span>
            {info.row.original.version > 1 && (
              <span className="version-tag">v{info.row.original.version}</span>
            )}
          </div>
        ),
      }),
      columnHelper.accessor('code', {
        id: 'code',
        size: 155,
        header: 'Mã câu hỏi',
        cell: (info) => <span className="cell-code">{info.getValue()}</span>,
      }),
      columnHelper.accessor('content', {
        id: 'content',
        size: 360,
        header: 'Nội dung',
        cell: (info) => (
          <div className="cell-content-wrap">
            <MathContent
              text={info.getValue()}
              className="cell-content-clamp"
            />
            <span className="cell-topic-sub">{info.row.original.topic}</span>
          </div>
        ),
      }),
      columnHelper.accessor('subject', {
        id: 'subject',
        size: 115,
        header: 'Môn học',
        cell: (info) => <span className="cell-nowrap">{info.getValue()}</span>,
      }),
      columnHelper.accessor('gradeLevel', {
        id: 'gradeLevel',
        size: 120,
        header: 'Khối lớp',
        cell: (info) => <span className="cell-nowrap">{info.getValue()}</span>,
      }),
      columnHelper.accessor('questionType', {
        id: 'questionType',
        size: 110,
        header: 'Loại',
        cell: (info) => <QuestionTypeBadge type={info.getValue()} />,
      }),
      columnHelper.accessor('bloomLevel', {
        id: 'bloomLevel',
        size: 130,
        header: () => (
          <button
            type="button"
            className="sort-header-btn"
            onClick={() => onToggleSort('bloomLevel')}
          >
            <span>Bloom</span>
            <SortIcon
              field="bloomLevel"
              activeField={sortField}
              direction={sortDirection}
            />
          </button>
        ),
        cell: (info) => <BloomBadge level={info.getValue()} />,
      }),
      columnHelper.accessor('difficulty', {
        id: 'difficulty',
        size: 115,
        header: () => (
          <button
            type="button"
            className="sort-header-btn"
            onClick={() => onToggleSort('difficulty')}
          >
            <span>Độ khó</span>
            <SortIcon
              field="difficulty"
              activeField={sortField}
              direction={sortDirection}
            />
          </button>
        ),
        cell: (info) => <DifficultyBadge level={info.getValue()} />,
      }),
      columnHelper.accessor('correctRate', {
        id: 'correctRate',
        size: 110,
        header: () => (
          <button
            type="button"
            className="sort-header-btn"
            onClick={() => onToggleSort('correctRate')}
          >
            <span>Tỷ lệ đúng</span>
            <SortIcon
              field="correctRate"
              activeField={sortField}
              direction={sortDirection}
            />
          </button>
        ),
        cell: (info) => (
          <span className="cell-num">{info.getValue()}%</span>
        ),
      }),
      columnHelper.accessor('usageCount', {
        id: 'usageCount',
        size: 105,
        header: () => (
          <button
            type="button"
            className="sort-header-btn"
            onClick={() => onToggleSort('usageCount')}
          >
            <span>Lượt dùng</span>
            <SortIcon
              field="usageCount"
              activeField={sortField}
              direction={sortDirection}
            />
          </button>
        ),
        cell: (info) => (
          <span className="cell-num">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('createdAt', {
        id: 'createdAt',
        size: 115,
        header: () => (
          <button
            type="button"
            className="sort-header-btn"
            onClick={() => onToggleSort('createdAt')}
          >
            <span>Ngày tạo</span>
            <SortIcon
              field="createdAt"
              activeField={sortField}
              direction={sortDirection}
            />
          </button>
        ),
        cell: (info) => (
          <span className="cell-date">{formatDate(info.getValue())}</span>
        ),
      }),
      columnHelper.accessor('status', {
        id: 'status',
        size: 130,
        header: 'Trạng thái',
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.display({
        id: 'actions',
        size: 72,
        header: '',
        cell: (info) => (
          <button
            type="button"
            className="btn-icon-view"
            aria-label={`Xem chi tiết ${info.row.original.code}`}
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail(info.row.original);
            }}
          >
            <Eye size={15} />
          </button>
        ),
      }),
    ],
    [
      allVisibleSelected,
      activeWindowIndices.length,
      onSelectVisibleRows,
      selectedMap,
      onToggleSelectRow,
      onToggleSort,
      sortField,
      sortDirection,
      onOpenDetail,
    ],
  );

  const table = useReactTable({
    data: tableData,
    columns,
    state: {
      columnVisibility: visibleColumns,
    },
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => String(row.rowIndex),
  });

  if (viewMode === 'paginated') {
    const rows = table.getRowModel().rows;
    return (
      <div className={`table-wrapper table-wrapper--${density}`}>
        <table className="question-table" aria-label="Danh sách câu hỏi">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    scope="col"
                    style={{ width: header.getSize() }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={table.getVisibleLeafColumns().length}
                  className="table-empty"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className={
                    selectedMap[row.original.rowIndex]
                      ? 'table-row--selected'
                      : 'table-row--clickable'
                  }
                  onClick={() => onOpenDetail(row.original)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  // Virtual Scroll Mode (1,000,000 rows @ 60 FPS)
  const visibleLeafCols = table.getVisibleLeafColumns();
  const gridTemplateColumns = visibleLeafCols
    .map((col) =>
      col.id === 'content' ? `minmax(${col.getSize()}px, 1fr)` : `${col.getSize()}px`,
    )
    .join(' ');

  const rowsById = new Map(
    table.getRowModel().rows.map((r) => [r.original.rowIndex, r]),
  );

  return (
    <div
      ref={scrollContainerRef}
      className={`virtual-scroll-container virtual-scroll-container--${density}`}
      role="region"
      aria-label="Bảng dữ liệu câu hỏi cuộn ảo"
    >
      <div className="virtual-grid-inner">
        <div
          className="virtual-header-row"
          style={{ gridTemplateColumns }}
          role="row"
        >
          {table.getHeaderGroups()[0]?.headers.map((header) => (
            <div key={header.id} className="virtual-th" role="columnheader">
              {header.isPlaceholder
                ? null
                : flexRender(
                    header.column.columnDef.header,
                    header.getContext(),
                  )}
            </div>
          ))}
        </div>

        {totalMatched === 0 ? (
          <div className="virtual-empty">{emptyMessage}</div>
        ) : (
          <div
            className="virtual-body"
            style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
          >
            {virtualItems.map((virtualRow) => {
              const targetRowIndex = matchedIndices[virtualRow.index];
              const row = rowsById.get(targetRowIndex);

              return (
                <div
                  key={virtualRow.key}
                  className={`virtual-row${
                    row && selectedMap[row.original.rowIndex]
                      ? ' table-row--selected'
                      : ''
                  }`}
                  style={{
                    gridTemplateColumns,
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  role="row"
                  onClick={() => {
                    if (row) {
                      onOpenDetail(row.original);
                    }
                  }}
                >
                  {row ? (
                    row.getVisibleCells().map((cell) => (
                      <div key={cell.id} className="virtual-td" role="cell">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="virtual-loading-cell">
                      Đang tải dòng #{virtualRow.index + 1}...
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
