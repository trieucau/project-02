import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, ArrowUp, ArrowUpDown, Eye } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { OptionalColumnKey } from '../constants/question';
import type {
  Question,
  QuestionSortField,
  RowDensity,
  SortDirection,
  ViewMode,
} from '../types/question';
import { formatDate, formatNumber } from '../utils/format';
import {
  BloomBadge,
  DifficultyBadge,
  QuestionTypeBadge,
  StatusBadge,
} from './Badges';
import { MathContent } from './MathContent';

const MAX_SCROLL_HEIGHT_PX = 8_000_000;
const HEADER_HEIGHT_PX = 38;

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
  const rowHeight = density === 'compact' ? 52 : 66;
  const rawTotalHeight = totalMatched * rowHeight;
  const isScaledMode =
    viewMode === 'virtual' && rawTotalHeight > MAX_SCROLL_HEIGHT_PX;

  const [viewportHeight, setViewportHeight] = useState(520);
  const [logicalScrollTop, setLogicalScrollTop] = useState(0);
  const isSyncingFromWheelRef = useRef(false);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return;
    }
    const updateSize = () => {
      const nextH = Math.max(240, el.clientHeight - HEADER_HEIGHT_PX);
      setViewportHeight(nextH);
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [viewMode]);

  const allVisibleSelected =
    activeWindowIndices.length > 0 &&
    activeWindowIndices.every((idx) => Boolean(selectedMap[idx]));

  // Standard TanStack Virtualizer khi tổng chiều cao <= 8M px
  const rowVirtualizer = useVirtualizer({
    count: viewMode === 'virtual' && !isScaledMode ? totalMatched : 0,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => rowHeight,
    overscan: 10,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();

  // Tính khoảng dòng cho Scaled Virtual Mode (1M - 10M+ dòng)
  const maxLogicalScroll = Math.max(0, rawTotalHeight - viewportHeight);
  const maxDomScroll = Math.max(1, MAX_SCROLL_HEIGHT_PX - viewportHeight);
  const clampedLogicalTop = Math.min(logicalScrollTop, maxLogicalScroll);

  const scaledFirstIdx = isScaledMode
    ? Math.floor(clampedLogicalTop / rowHeight)
    : 0;
  const scaledSubOffset = isScaledMode
    ? clampedLogicalTop - scaledFirstIdx * rowHeight
    : 0;
  const scaledVisibleCount = isScaledMode
    ? Math.min(
        totalMatched - scaledFirstIdx,
        Math.ceil(viewportHeight / rowHeight) + 2,
      )
    : 0;

  // Cập nhật range cần hydrate từ Worker
  useEffect(() => {
    if (viewMode !== 'virtual' || totalMatched === 0) {
      return;
    }
    if (isScaledMode) {
      const start = Math.max(0, scaledFirstIdx - 10);
      const end = Math.min(
        totalMatched,
        scaledFirstIdx + scaledVisibleCount + 10,
      );
      onVirtualRangeChange({ start, end });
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
  }, [
    viewMode,
    totalMatched,
    isScaledMode,
    scaledFirstIdx,
    scaledVisibleCount,
    virtualItems,
    onVirtualRangeChange,
  ]);

  // Cuộn về đầu khi đổi filter/sort làm thay đổi tập kết quả
  useEffect(() => {
    setLogicalScrollTop(0);
    if (viewMode === 'virtual' && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [matchedIndices, viewMode]);

  // Wheel listener mượt 1:1 pixel trong Scaled Virtual Mode
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !isScaledMode) {
      return;
    }

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) {
        return;
      }
      event.preventDefault();
      setLogicalScrollTop((prev) => {
        const next = Math.max(
          0,
          Math.min(maxLogicalScroll, prev + event.deltaY),
        );
        if (maxLogicalScroll > 0) {
          isSyncingFromWheelRef.current = true;
          container.scrollTop = Math.round(
            (next / maxLogicalScroll) * maxDomScroll,
          );
          requestAnimationFrame(() => {
            isSyncingFromWheelRef.current = false;
          });
        }
        return next;
      });
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [isScaledMode, maxLogicalScroll, maxDomScroll]);

  const handleScaledContainerScroll = () => {
    if (!isScaledMode || isSyncingFromWheelRef.current) {
      return;
    }
    const container = scrollContainerRef.current;
    if (!container || maxLogicalScroll <= 0) {
      return;
    }
    const ratio = container.scrollTop / maxDomScroll;
    setLogicalScrollTop(Math.round(ratio * maxLogicalScroll));
  };

  const tableData = useMemo(() => {
    if (viewMode === 'paginated') {
      return paginatedRows;
    }
    if (isScaledMode) {
      const slice: Question[] = [];
      for (let i = 0; i < scaledVisibleCount; i++) {
        const q = rowsByIndex[matchedIndices[scaledFirstIdx + i]];
        if (q) {
          slice.push(q);
        }
      }
      return slice;
    }
    return virtualItems
      .map((item) => rowsByIndex[matchedIndices[item.index]])
      .filter((q): q is Question => Boolean(q));
  }, [
    viewMode,
    isScaledMode,
    paginatedRows,
    scaledVisibleCount,
    scaledFirstIdx,
    virtualItems,
    rowsByIndex,
    matchedIndices,
  ]);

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
        size: 120,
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
        size: 165,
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

  const visibleLeafCols = table.getVisibleLeafColumns();
  const gridTemplateColumns = visibleLeafCols
    .map((col) =>
      col.id === 'content'
        ? `minmax(${col.getSize()}px, 1fr)`
        : `${col.getSize()}px`,
    )
    .join(' ');

  const rowsById = new Map(
    table.getRowModel().rows.map((r) => [r.original.rowIndex, r]),
  );

  const displayStart =
    totalMatched === 0
      ? 0
      : isScaledMode
        ? scaledFirstIdx + 1
        : (virtualItems[0]?.index ?? 0) + 1;
  const displayEnd =
    totalMatched === 0
      ? 0
      : isScaledMode
        ? Math.min(totalMatched, scaledFirstIdx + scaledVisibleCount)
        : Math.min(
            totalMatched,
            (virtualItems[virtualItems.length - 1]?.index ?? 0) + 1,
          );

  return (
    <div>
      <div
        ref={scrollContainerRef}
        onScroll={handleScaledContainerScroll}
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
          ) : isScaledMode ? (
            <div
              className="virtual-body-scaled"
              style={{ height: `${MAX_SCROLL_HEIGHT_PX}px` }}
            >
              <div
                className="virtual-sticky-viewport"
                style={{ height: `${viewportHeight}px` }}
              >
                {Array.from({ length: scaledVisibleCount }, (_, offset) => {
                  const logicalIdx = scaledFirstIdx + offset;
                  const targetRowIndex = matchedIndices[logicalIdx];
                  const row = rowsById.get(targetRowIndex);
                  const yPos = offset * rowHeight - scaledSubOffset;

                  return (
                    <div
                      key={logicalIdx}
                      className={`virtual-row${
                        row && selectedMap[row.original.rowIndex]
                          ? ' table-row--selected'
                          : ''
                      }`}
                      style={{
                        gridTemplateColumns,
                        height: `${rowHeight}px`,
                        transform: `translateY(${yPos}px)`,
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
                          Đang tải dòng #{formatNumber(logicalIdx + 1)}...
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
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
                        Đang tải dòng #{formatNumber(virtualRow.index + 1)}...
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="virtual-status-strip">
        <span>
          Khung nhìn: <strong>{formatNumber(displayStart)}</strong>–
          <strong>{formatNumber(displayEnd)}</strong> /{' '}
          <strong>{formatNumber(totalMatched)}</strong> câu hỏi
        </span>
        {isScaledMode && (
          <span className="scaled-badge">
            Scaled Virtual Scroll đang bật (vượt giới hạn 33.5M px DOM của trình duyệt)
          </span>
        )}
      </div>
    </div>
  );
}
