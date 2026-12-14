import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { toast } from 'sonner'
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  type PageData,
} from '@/lib/api'
import { hasPerm, useAuthStore } from '@/stores/auth-store'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ConfigDrawer } from '@/components/config-drawer'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Input } from '@/components/ui/input'
import { SelectDropdown } from '@/components/select-dropdown'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CrudFormDrawer } from './crud-form-drawer'
import { MdCell } from './md-cell'
import { StatusBadge } from './status-badge'
import type { CrudEntityConfig, CrudRow } from './types'

type SearchRecord = Record<string, unknown>
type NavigateFn = (opts: {
  search:
    | SearchRecord
    | ((prev: SearchRecord) => Partial<SearchRecord>)
  replace?: boolean
}) => void

type CrudPageProps = {
  config: CrudEntityConfig
  search: SearchRecord
  navigate: NavigateFn
}

const PAGE_SIZES = [20, 50, 100]

/** 服务端分页的通用 CRUD 页面:列表 + 关键词/状态筛选 + 创建/编辑抽屉 + 发布 + 删除 */
export function CrudPage({ config, search, navigate }: CrudPageProps) {
  const user = useAuthStore((s) => s.user)
  const canWrite = hasPerm(user, config.writePerm)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerRow, setDrawerRow] = useState<CrudRow | null>(null)
  const [deleteRow, setDeleteRow] = useState<CrudRow | null>(null)
  const [toggleRow, setToggleRow] = useState<CrudRow | null>(null)
  const [extraRow, setExtraRow] = useState<CrudRow | null>(null)
  const [keywordInput, setKeywordInput] = useState(
    typeof search.keyword === 'string' ? search.keyword : ''
  )
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  const page = typeof search.page === 'number' ? search.page : 1
  const size = typeof search.pageSize === 'number' ? search.pageSize : 20
  const keyword = typeof search.keyword === 'string' ? search.keyword : ''
  const status =
    typeof search.status === 'string' && search.status !== ''
      ? search.status
      : undefined

  const query = useQuery({
    queryKey: ['crud', config.baseUrl, page, size, keyword, status],
    queryFn: () =>
      apiGet<PageData<CrudRow>>(config.baseUrl, {
        page,
        size,
        keyword,
        status,
      }),
  })
  const data = query.data

  const qc = useQueryClient()
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ['crud', config.baseUrl] })

  const saveMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      drawerRow
        ? apiPut(`${config.baseUrl}/${drawerRow.id}`, payload)
        : apiPost(config.baseUrl, payload),
    onSuccess: () => {
      toast.success(drawerRow ? '已保存' : '已创建')
      invalidate()
    },
  })
  const deleteMut = useMutation({
    mutationFn: (id: number) => apiDelete(`${config.baseUrl}/${id}`),
    onSuccess: () => {
      toast.success('已删除')
      invalidate()
    },
  })
  const toggleMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiPatch(`${config.baseUrl}/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('状态已更新')
      invalidate()
    },
  })

  const updateSearch = (patch: Record<string, unknown>) => {
    navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })
  }

  const onKeywordChange = (value: string) => {
    setKeywordInput(value)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      updateSearch({ keyword: value || undefined })
    }, 400)
  }

  const hasStatus = config.fields.some((f) => f.name === 'status')

  const columns = useMemo<ColumnDef<CrudRow>[]>(() => {
    const cols: ColumnDef<CrudRow>[] = [
      {
        id: 'id',
        accessorKey: 'id',
        header: 'ID',
        cell: ({ row }) => (
          <span className='font-mono text-xs text-muted-foreground'>
            {row.original.id}
          </span>
        ),
      },
    ]
    for (const f of config.fields) {
      if (f.hideInTable) continue
      cols.push({
        accessorKey: f.name,
        header: f.label,
        cell: ({ row }) => {
          const value = row.original[f.name]
          if (f.name === 'status') {
            return <StatusBadge status={String(value ?? '')} />
          }
          if ('options' in f && f.options) {
            const opt = f.options.find((o) => o.value === value)
            return <span>{opt?.label ?? String(value ?? '')}</span>
          }
          if (f.name === 'title' || f.name === 'term' || f.name === 'name') {
            return (
              <span className='max-w-60 truncate font-medium'>
                {String(value ?? '')}
              </span>
            )
          }
          if (Array.isArray(value)) {
            return (
              <span className='line-clamp-1 text-muted-foreground'>
                {value.join(', ')}
              </span>
            )
          }
          if (value == null || value === '') {
            return <span className='text-muted-foreground'>—</span>
          }
          if (f.viewMdOnClick) {
            return (
              <MdCell label={f.label} value={value} cellClass={f.tableCellClass} />
            )
          }
          return (
            <span className={`line-clamp-1 ${f.tableCellClass ?? ''}`}>
              {String(value)}
            </span>
          )
        },
      })
    }
    cols.push(
      {
        id: 'updatedAt',
        accessorKey: 'updatedAt',
        header: '更新时间',
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap text-muted-foreground'>
            {formatDateTime(row.original.updatedAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                variant='ghost'
                className='flex h-8 w-8 p-0 data-[state=open]:bg-muted'
              >
                <DotsHorizontalIcon className='h-4 w-4' />
                <span className='sr-only'>打开菜单</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-36'>
              <DropdownMenuItem
                disabled={!canWrite}
                onClick={() => {
                  setDrawerRow(row.original)
                  setDrawerOpen(true)
                }}
              >
                编辑
              </DropdownMenuItem>
              {config.extraRowAction && (
                <DropdownMenuItem
                  disabled={!canWrite}
                  onClick={() => setExtraRow(row.original)}
                >
                  {config.extraRowAction.label}
                </DropdownMenuItem>
              )}
              {hasStatus && (
                <DropdownMenuItem
                  disabled={!canWrite}
                  onClick={() => setToggleRow(row.original)}
                >
                  {row.original.status === 'published' ? '下线' : '发布'}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!canWrite}
                variant='destructive'
                onClick={() => setDeleteRow(row.original)}
              >
                删除
                <Trash2 size={14} className='ms-auto' />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      }
    )
    return cols
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, canWrite, hasStatus])

  const table = useReactTable({
    data: data?.records ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: data?.pages ?? 0,
    rowCount: data?.total ?? 0,
  })

  const totalPages = Math.max(1, data?.pages ?? 0)
  const toggleNext = toggleRow?.status === 'published' ? 'draft' : 'published'

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex flex-wrap items-end justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>
              {config.label}管理
            </h2>
            <p className='text-muted-foreground'>{config.description}</p>
          </div>
          <Button
            disabled={!canWrite}
            onClick={() => {
              setDrawerRow(null)
              setDrawerOpen(true)
            }}
          >
            <Plus />
            新建{config.label}
          </Button>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <Input
            value={keywordInput}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder={config.searchPlaceholder}
            className='h-9 w-60'
          />
          {hasStatus && (
            <SelectDropdown
              isControlled
              defaultValue={status ?? 'all'}
              onValueChange={(v) =>
                updateSearch({ status: v === 'all' ? undefined : v })
              }
              items={[
                { label: '全部状态', value: 'all' },
                ...(config.statusOptions ?? []),
              ]}
              placeholder='状态筛选'
              className='w-36'
            />
          )}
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
                    <TableCell
                      colSpan={columns.length}
                      className='h-24 text-center'
                    >
                      <Loader2 className='mx-auto size-5 animate-spin text-muted-foreground' />
                    </TableCell>
                  </TableRow>
                ) : table.getRowModel().rows.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className='h-24 text-center'
                    >
                      没有数据。
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className='mt-auto flex flex-wrap items-center justify-between gap-4 py-1 text-sm'>
            <span className='text-muted-foreground'>
              共 {data?.total ?? 0} 条
            </span>
            <div className='flex items-center gap-3'>
              <div className='flex items-center gap-2'>
                <span className='text-muted-foreground'>每页</span>
                <SelectDropdown
                  isControlled
                  defaultValue={String(size)}
                  onValueChange={(v) => updateSearch({ pageSize: Number(v) })}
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
                onClick={() =>
                  navigate({
                    search: (prev) => ({ ...prev, page: page - 1 }),
                  })
                }
              >
                <ChevronLeft />
              </Button>
              <Button
                variant='outline'
                size='icon'
                className='size-8'
                disabled={page >= (data?.pages ?? 0)}
                onClick={() =>
                  navigate({
                    search: (prev) => ({ ...prev, page: page + 1 }),
                  })
                }
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        </div>
      </Main>

      <CrudFormDrawer
        key={drawerRow ? `edit-${drawerRow.id}` : 'create'}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        config={config}
        row={drawerRow}
        isSaving={saveMut.isPending}
        onSave={async (payload) => {
          try {
            await saveMut.mutateAsync(payload)
            setDrawerOpen(false)
          } catch {
            // 失败(如 428)时全局已提示,保留抽屉供重验后重试
          }
        }}
      />

      <ConfirmDialog
        open={!!deleteRow}
        onOpenChange={(v) => {
          if (!v) setDeleteRow(null)
        }}
        destructive
        isLoading={deleteMut.isPending}
        title={`删除${config.label}`}
        desc={
          <>
            确定要删除该{config.label}(ID {deleteRow?.id})吗?此操作不可撤销。
          </>
        }
        confirmText='删除'
        handleConfirm={async () => {
          if (!deleteRow) return
          try {
            await deleteMut.mutateAsync(deleteRow.id)
            setDeleteRow(null)
          } catch {
            // 428 时保留弹窗,重验成功后重试
          }
        }}
      />

      {config.extraRowAction && extraRow && (
        <config.extraRowAction.component
          row={extraRow}
          onClose={() => setExtraRow(null)}
        />
      )}

      {toggleRow && (
        <ConfirmDialog
          open={!!toggleRow}
          onOpenChange={(v) => {
            if (!v) setToggleRow(null)
          }}
          isLoading={toggleMut.isPending}
          title={toggleNext === 'published' ? `发布${config.label}` : `下线${config.label}`}
          desc={
            toggleNext === 'published' ? (
              <>
                发布后该{config.label}将出现在前台站点。确定发布(ID{' '}
                {toggleRow.id})吗?
              </>
            ) : (
              <>
                下线后该{config.label}将从前台站点隐藏。确定下线(ID{' '}
                {toggleRow.id})吗?
              </>
            )
          }
          confirmText={toggleNext === 'published' ? '发布' : '下线'}
          handleConfirm={async () => {
            try {
              await toggleMut.mutateAsync({
                id: toggleRow.id,
                status: toggleNext,
              })
              setToggleRow(null)
            } catch {
              // 428 时保留弹窗,重验成功后重试
            }
          }}
        />
      )}
    </>
  )
}

function formatDateTime(value: unknown): string {
  if (!value) return '—'
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-CN', { hour12: false })
}
