import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Plus, Trash2, Upload } from 'lucide-react'
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import { apiDelete, apiPost } from '@/lib/api'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ConfigDrawer } from '@/components/config-drawer'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { SelectDropdown } from '@/components/select-dropdown'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { PaginationBar, usePagedQuery, type ListSearch } from './crud/paged-list'

type AssetRow = {
  id: number
  filename: string
  urlPath: string
  mime: string | null
  size: number
  sha256: string
  kind: string
  uploadedBy: number | null
}

const KIND_LABELS: Record<string, string> = {
  font: '字体',
  image: '图片',
  logo: 'Logo',
  icon: '图标',
  other: '其他',
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

type AssetsPageProps = {
  search: ListSearch
  navigate: (opts: {
    search: ListSearch | ((prev: ListSearch) => Partial<ListSearch>)
    replace?: boolean
  }) => void
}

/** 静态资产管理:上传 + 列表 + 删除 */
export function AssetsPage({ search, navigate }: AssetsPageProps) {
  const [kindFilter, setKindFilter] = useState<string | undefined>()
  const [deleteRow, setDeleteRow] = useState<AssetRow | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const query = usePagedQuery<AssetRow>('/api/admin/assets', search, {
    kind: kindFilter,
  })
  const data = query.data
  const qc = useQueryClient()
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ['crud', '/api/admin/assets'] })

  const uploadMut = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return apiPost<AssetRow>('/api/admin/assets', form)
    },
    onSuccess: (asset) => {
      toast.success(`已上传:${asset.filename}`)
      invalidate()
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiDelete(`/api/admin/assets/${id}`),
    onSuccess: () => {
      toast.success('已删除')
      invalidate()
    },
  })

  const page = typeof search.page === 'number' ? search.page : 1
  const size = typeof search.pageSize === 'number' ? search.pageSize : 20

  const columns: ColumnDef<AssetRow>[] = [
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
    {
      id: 'filename',
      accessorKey: 'filename',
      header: '文件名',
      cell: ({ row }) => (
        <span className='max-w-60 truncate font-medium'>{row.original.filename}</span>
      ),
    },
    {
      id: 'kind',
      accessorKey: 'kind',
      header: '类型',
      cell: ({ row }) => (
        <span>{KIND_LABELS[row.original.kind] ?? row.original.kind}</span>
      ),
    },
    {
      id: 'mime',
      accessorKey: 'mime',
      header: 'MIME',
      cell: ({ row }) => (
        <span className='font-mono text-xs text-muted-foreground'>
          {row.original.mime ?? '—'}
        </span>
      ),
    },
    {
      id: 'size',
      accessorKey: 'size',
      header: '大小',
      cell: ({ row }) => (
        <span className='text-muted-foreground'>{formatSize(row.original.size)}</span>
      ),
    },
    {
      id: 'urlPath',
      accessorKey: 'urlPath',
      header: '访问路径',
      cell: ({ row }) => (
        <span className='font-mono text-xs'>{row.original.urlPath}</span>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <Button
          variant='ghost'
          size='icon'
          className='size-8 text-destructive'
          onClick={() => setDeleteRow(row.original)}
        >
          <Trash2 className='size-4' />
          <span className='sr-only'>删除</span>
        </Button>
      ),
    },
  ]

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
        <div className='flex flex-wrap items-end justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>资产管理</h2>
            <p className='text-muted-foreground'>
              上传站点静态资产(字体、Logo、图片),同名内容按哈希去重。
            </p>
          </div>
          <Button
            disabled={uploadMut.isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadMut.isPending ? (
              <Loader2 className='size-4 animate-spin' />
            ) : (
              <Plus />
            )}
            上传文件
          </Button>
          <input
            ref={fileInputRef}
            type='file'
            className='hidden'
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) uploadMut.mutate(file)
              e.target.value = ''
            }}
          />
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <SelectDropdown
            isControlled
            defaultValue={kindFilter ?? 'all'}
            onValueChange={(v) => setKindFilter(v === 'all' ? undefined : v)}
            items={[
              { label: '全部类型', value: 'all' },
              ...Object.entries(KIND_LABELS).map(([value, label]) => ({
                label,
                value,
              })),
            ]}
            placeholder='类型筛选'
            className='w-36'
          />
          {uploadMut.isPending && (
            <span className='flex items-center gap-1.5 text-sm text-muted-foreground'>
              <Upload className='size-4 animate-bounce' />
              上传中…
            </span>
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
            onSizeChange={(s) =>
              navigate({ search: (prev) => ({ ...prev, pageSize: s, page: undefined }) })
            }
          />
        </div>
      </Main>

      <ConfirmDialog
        open={!!deleteRow}
        onOpenChange={(v) => {
          if (!v) setDeleteRow(null)
        }}
        destructive
        isLoading={deleteMut.isPending}
        title='删除资产'
        desc={
          <>
            确定要删除 {deleteRow?.filename} 吗?磁盘文件与记录将一并移除。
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
    </>
  )
}
