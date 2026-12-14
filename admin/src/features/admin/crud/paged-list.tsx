import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { apiGet, type PageData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { SelectDropdown } from '@/components/select-dropdown'

export type ListSearch = {
  page?: number
  pageSize?: number
  keyword?: string
  status?: string
  [k: string]: unknown
}

const PAGE_SIZES = [20, 50, 100]

/** 服务端分页查询,extra 参数会并入请求(如 assets 的 kind) */
export function usePagedQuery<T>(
  baseUrl: string,
  search: ListSearch,
  extra?: Record<string, unknown>
) {
  const page = typeof search.page === 'number' ? search.page : 1
  const size = typeof search.pageSize === 'number' ? search.pageSize : 20
  const keyword = typeof search.keyword === 'string' ? search.keyword : ''
  const status =
    typeof search.status === 'string' && search.status !== ''
      ? search.status
      : undefined
  return useQuery({
    queryKey: ['crud', baseUrl, page, size, keyword, status, extra],
    queryFn: () =>
      apiGet<PageData<T>>(baseUrl, { page, size, keyword, status, ...extra }),
  })
}

type PaginationBarProps = {
  page: number
  size: number
  total?: number
  pages?: number
  onPageChange: (page: number) => void
  onSizeChange: (size: number) => void
}

export function PaginationBar({
  page,
  size,
  total,
  pages,
  onPageChange,
  onSizeChange,
}: PaginationBarProps) {
  const totalPages = Math.max(1, pages ?? 0)
  return (
    <div className='mt-auto flex flex-wrap items-center justify-between gap-4 py-1 text-sm'>
      <span className='text-muted-foreground'>共 {total ?? 0} 条</span>
      <div className='flex items-center gap-3'>
        <div className='flex items-center gap-2'>
          <span className='text-muted-foreground'>每页</span>
          <SelectDropdown
            isControlled
            defaultValue={String(size)}
            onValueChange={(v) => onSizeChange(Number(v))}
            items={PAGE_SIZES.map((s) => ({
              label: String(s),
              value: String(s),
            }))}
            className='w-20'
          />
        </div>
        <span className='text-muted-foreground'>
          第 {page} / {totalPages} 页
        </span>
        <Button
          variant='outline'
          size='icon'
          className='size-8'
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant='outline'
          size='icon'
          className='size-8'
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
