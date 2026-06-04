// Data table, status badge, and page header components.
import { type ReactNode } from 'react';
import { cn } from '@/utils';
import { Button } from './Button';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  /** Defaults to `row.id` when present, otherwise the row index. */
  rowKey?: (row: T) => string;
}

function resolveRowKey<T>(row: T, index: number, rowKey?: (row: T) => string): string {
  if (rowKey) {
    return rowKey(row);
  }
  const record = row as Record<string, unknown>;
  if (typeof record.id === 'string' && record.id) {
    return record.id;
  }
  if (typeof record.id === 'number') {
    return String(record.id);
  }
  return String(index);
}

export function DataTable<T>({
  columns,
  data,
  loading,
  emptyMessage = 'No records found',
  page = 1,
  totalPages = 1,
  onPageChange,
  rowKey,
}: DataTableProps<T>) {
  // Render table and pagination
  return (
    <div className="surface-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-stone-200 dark:divide-neutral-800">
          <thead className="surface-muted">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    'px-4 py-3 text-left font-display text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-400',
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-neutral-800">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-muted">
                  Loading...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-muted">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr
                  key={resolveRowKey(row, index, rowKey)}
                  className="hover:bg-stone-50/90 dark:hover:bg-neutral-800/50"
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn('px-4 py-3 text-sm text-stone-800 dark:text-stone-200', column.className)}
                    >
                      {column.render
                        ? column.render(row)
                        : String((row as Record<string, unknown>)[column.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {onPageChange && totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-subtle px-4 py-3">
          <p className="text-sm text-muted">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}) {
  const tones = {
    neutral: 'bg-stone-200 text-stone-800 dark:bg-neutral-800 dark:text-stone-200',
    success: 'bg-green-100 text-safety-green dark:bg-green-950/50 dark:text-green-300',
    warning: 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300',
    danger: 'bg-brand-100 text-brand-900 dark:bg-brand-950/50 dark:text-brand-200',
    info: 'bg-stone-100 text-stone-800 ring-1 ring-stone-300 dark:bg-neutral-800 dark:text-stone-200 dark:ring-neutral-600',
  };

  return (
    <span className={cn('inline-flex rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wide', tones[tone])}>
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-subtle pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl font-bold uppercase text-stone-900 dark:text-white">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
