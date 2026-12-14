import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ConfigDrawer } from '@/components/config-drawer'
import { SelectDropdown } from '@/components/select-dropdown'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { PaginationBar, usePagedQuery, type ListSearch } from './crud/paged-list'

type AuditLogRow = {
  id: number
  adminUserId: number
  action: string
  entityType: string
  entityId: number | null
  diff: unknown
  ip: string
  createdAt: string
}

const ACTION_LABELS: Record<string, string> = {
  create: '创建',
  update: '更新',
  publish: '发布',
  unpublish: '下线',
  delete: '删除',
  login: '登录',
  reauthenticate: '重验证',
}

const columns: ColumnDef<AuditLogRow>[] = [
  {
    id: 'id',
    accessorKey: 'id',
    header: 'ID',
    cell: ({ row }) => (
      <span className='font-mono text-xs text-muted-foreground'>{row.original.id}</span>
    ),
  },
  {
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: '时间',
    cell: ({ row }) => (
      <span className='text-xs whitespace-nowrap text-muted-foreground'>
        {formatDateTime(row.original.createdAt)}
      </span>
    ),
  },
  {
    id: 'adminUserId',
    accessorKey: 'adminUserId',
    header: '管理员 ID',
    cell: ({ row }) => (
      <span className='font-mono text-xs'>{row.original.adminUserId}</span>
    ),
  },
  {
    id: 'action',
    accessorKey: 'action',
    header: '操作',
    cell: ({ row }) => (
      <span className='font-medium'>
        {ACTION_LABELS[row.original.action] ?? row.original.action}
      </span>
    ),
  },
  {
    id: 'entity',
    header: '对象',
    cell: ({ row }) => (
      <span className='text-muted-foreground'>
        {row.original.entityType ?? '—'}
        {row.original.entityId != null ? ` #${row.original.entityId}` : ''}
      </span>
    ),
  },
  {
    id: 'ip',
    accessorKey: 'ip',
    header: 'IP',
    cell: ({ row }) => (
      <span className='font-mono text-xs'>{row.original.ip ?? '—'}</span>
    ),
  },
]

type AuditLogsPageProps = {
  search: ListSearch
  navigate: (opts: {
    search: ListSearch | ((prev: ListSearch) => Partial<ListSearch>)
    replace?: boolean
  }) => void
}

/** 审计日志:只读列表,仅 owner/admin 可见 */
export function AuditLogsPage({ search, navigate }: AuditLogsPageProps) {
  const [actionFilter, setActionFilter] = useState<string | undefined>()

  const query = usePagedQuery<AuditLogRow>('/api/admin/audit-logs', search, {
    action: actionFilter,
  })
  const data = query.data

  const updateSearch = (patch: Partial<ListSearch>) => {
    navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })
  }

  const page = typeof search.page === 'number' ? search.page : 1
  const size = typeof search.pageSize === 'number' ? search.pageSize : 20

  const table = useReactTable({
    data: data?.records ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: data?.pages ?? 0,
    rowCount: data?.total ?? 0,
  })

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div>
          <h2 className='text-2xl font-bold tracking-tight'>审计日志</h2>
          <p className='text-muted-foreground'>后台管理操作记录,只读。</p>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <SelectDropdown
            isControlled
            defaultValue={actionFilter ?? 'all'}
            onValueChange={(v) => setActionFilter(v === 'all' ? undefined : v)}
            items={[
              { label: '全部操作', value: 'all' },
              ...Object.entries(ACTION_LABELS).map(([value, label]) => ({
                label,
                value,
              })),
            ]}
            placeholder='操作筛选'
            className='w-36'
          />
        </div>

        <div className='flex flex-1 flex-col gap-4'>
          <div className='overflow-hidden rounded-md border'>
            <Table className='min-w-xl'>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {query.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} className='h-24 text-center'>
                      <Loader2 className='mx-auto size-5 animate-spin text-muted-foreground' />
                    </TableCell>
                  </TableRow>
                ) : table.getRowModel().rows.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className='h-24 text-center'>
                      没有数据。
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <PaginationBar
            page={page}
            size={size}
            total={data?.total}
            pages={data?.pages}
            onPageChange={(p) => navigate({ search: (prev) => ({ ...prev, page: p }) })}
            onSizeChange={(s) => updateSearch({ pageSize: s })}
          />
        </div>
      </Main>
    </>
  )
}

function formatDateTime(value: unknown): string {
  if (!value) return '—'
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-CN', { hour12: false })
}
