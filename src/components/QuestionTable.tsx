import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import type { Question } from '../types/question';
import { formatDate } from '../utils/format';
import { StatusBadge } from './StatusBadge';

interface QuestionTableProps {
  data: Question[];
  emptyMessage?: string;
}

const columnHelper = createColumnHelper<Question>();

const columns = [
  columnHelper.accessor('id', {
    header: 'ID',
    cell: (info) => <span className="cell-id">{info.getValue()}</span>,
  }),
  columnHelper.accessor('content', {
    header: 'Nội dung',
    cell: (info) => <span className="cell-content">{info.getValue()}</span>,
  }),
  columnHelper.accessor('subject', {
    header: 'Môn học',
    cell: (info) => <span className="cell-subject">{info.getValue()}</span>,
  }),
  columnHelper.accessor('createdAt', {
    header: 'Ngày tạo',
    cell: (info) => (
      <span className="cell-date">{formatDate(info.getValue())}</span>
    ),
  }),
  columnHelper.accessor('status', {
    header: 'Trạng thái',
    cell: (info) => <StatusBadge status={info.getValue()} />,
  }),
];

export function QuestionTable({
  data,
  emptyMessage = 'Không có dữ liệu câu hỏi.',
}: QuestionTableProps) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const rows = table.getRowModel().rows;

  return (
    <div className="table-wrapper">
      <table className="question-table" aria-label="Danh sách câu hỏi">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th key={header.id} scope="col">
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
              <td colSpan={columns.length} className="table-empty">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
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
