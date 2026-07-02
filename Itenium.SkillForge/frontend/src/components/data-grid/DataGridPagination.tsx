import type { PaginationState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@itenium-forge/ui';

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

interface DataGridPaginationProps {
  pagination: PaginationState;
  onPaginationChange: (pagination: PaginationState) => void;
  rowCount: number;
}

export function DataGridPagination({ pagination, onPaginationChange, rowCount }: DataGridPaginationProps) {
  const { t } = useTranslation();
  const pageCount = Math.max(1, Math.ceil(rowCount / pagination.pageSize));
  const currentPage = pagination.pageIndex + 1;

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>{t('dataGrid.pageSize', 'Rows per page')}</span>
        <Select
          value={String(pagination.pageSize)}
          onValueChange={(value: string) => onPaginationChange({ pageIndex: 0, pageSize: Number(value) })}
        >
          <SelectTrigger className="w-20">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZE_OPTIONS.map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          {t('dataGrid.pageOf', 'Page {{current}} of {{total}}', { current: currentPage, total: pageCount })}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={pagination.pageIndex === 0}
          onClick={() => onPaginationChange({ ...pagination, pageIndex: pagination.pageIndex - 1 })}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= pageCount}
          onClick={() => onPaginationChange({ ...pagination, pageIndex: pagination.pageIndex + 1 })}
          aria-label="Next page"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
