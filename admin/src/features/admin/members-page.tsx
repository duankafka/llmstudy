import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { Loader2, LogOut, Trash2, UserRound } from 'lucide-react'
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import { apiDelete, apiGet, apiPatch } from '@/lib/api'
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
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'
import { PaginationBar, usePagedQuery, type ListSearch } from './crud/paged-list'

type MemberRow = {
  id: number
  email: string | null
  displayName: string
  authMethods: string[]
  status: 'active' | 'suspended'
  startedCount: number
  completedCount: number
  activeSessions: number
  lastLoginAt: string | null
  createdAt: string
}

type MemberDetail = {
  id: number
  email: string | null
  emailVerified: boolean
  displayName: string
  avatarUrl: string | null
  authMethods: string[]
  status: 'active' | 'suspended'
  lastLoginAt: string | null
  createdAt: string
  identities: { id: number; provider: string; providerLabel: string; providerSub: string; createdAt: string }[]
  progressSummary: { entityType: string; started: number; completed: number }[]
  recentProgress: { entityType: string; title: string; status: string; updatedAt: string }[]
  sessions: { id: number; ip: string | null; userAgent: string | null; createdAt: string; expiresAt: string }[]
}

const STATUS_LABELS: Record<MemberRow['status'], string> = {
  active: '正常',
  suspended: '已停用',
}

const ENTITY_LABELS: Record<string, string> = {
  lesson_topic: '课程主题',
  interview_question: '面试题',
  glossary: '术语',
}

const PROGRESS_STATUS_LABELS: Record<string, string> = {
  in_progress: '学习中',
  completed: '已完成',
}

function formatDateTime(value: unknown): string {
  if (!value) return '—'
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-CN', { hour12: false })
}

type MembersPageProps = {
  search: ListSearch
  navigate: (opts: {
    search: ListSearch | ((prev: ListSearch) => Partial<ListSearch>)
    replace?: boolean
  }) => void
}

/** 前台会员管理:查看/停用/软删除/强制登出。与后台管理员体系完全独立 */
export function MembersPage({ search, navigate }: MembersPageProps) {
  const [keywordInput, setKeywordInput] = useState(
    typeof search.keyword === 'string' ? search.keyword : ''
  )
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [detailRow, setDetailRow] = useState<MemberRow | null>(null)
  const [toggleRow, setToggleRow] = useState<MemberRow | null>(null)
  const [revokeRow, setRevokeRow] = useState<MemberRow | null>(null)
  const [deleteRow, setDeleteRow] = useState<MemberRow | null>(null)

  const qc = useQueryClient()
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ['crud', '/api/admin/members'] })

  const toggleMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiPatch(`/api/admin/members/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('状态已更新')
      invalidate()
    },
  })
  const revokeMut = useMutation({
    mutationFn: (id: number) => apiDelete(`/api/admin/members/${id}/sessions`),
    onSuccess: () => {
      toast.success('已强制登出,该会员所有会话已清除')
      invalidate()
    },
  })

  const query = usePagedQuery<MemberRow>('/api/admin/members', search)
  const data = query.data
  const page = typeof search.page === 'number' ? search.page : 1
  const size = typeof search.pageSize === 'number' ? search.pageSize : 20
  const status = typeof search.status === 'string' && search.status !== '' ? search.status : undefined

  const updateSearch = (patch: Partial<ListSearch>) => {
    navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }) })
  }

  const onKeywordChange = (value: string) => {
    setKeywordInput(value)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      updateSearch({ keyword: value || undefined })
    }, 400)
  }

  const columns: ColumnDef<MemberRow>[] = [
    {
      id: 'id',
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }) => (
        <span className='font-mono text-xs text-muted-foreground'>{row.original.id}</span>
      ),
    },
    {
      id: 'displayName',
      accessorKey: 'displayName',
      header: '昵称',
      cell: ({ row }) => <span className='font-medium'>{row.original.displayName}</span>,
    },
    {
      id: 'email',
      accessorKey: 'email',
      header: '邮箱',
      cell: ({ row }) => (
        <span className='text-muted-foreground'>{row.original.email ?? '—'}</span>
      ),
    },
    {
      id: 'authMethods',
      accessorKey: 'authMethods',
      header: '注册方式',
      cell: ({ row }) => <span>{row.original.authMethods.join('、')}</span>,
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: '状态',
      cell: ({ row }) => (
        <span
          className={
            row.original.status === 'active' ? 'text-green-600' : 'text-destructive'
          }
        >
          {STATUS_LABELS[row.original.status]}
        </span>
      ),
    },
    {
      id: 'progress',
      header: '学习进度',
      cell: ({ row }) => (
        <span className='text-muted-foreground'>
          {row.original.startedCount > 0
            ? `${row.original.completedCount}/${row.original.startedCount}`
            : '—'}
        </span>
      ),
    },
    {
      id: 'lastLoginAt',
      accessorKey: 'lastLoginAt',
      header: '最后登录',
      cell: ({ row }) => (
        <span className='text-xs text-muted-foreground'>
          {formatDateTime(row.original.lastLoginAt)}
        </span>
      ),
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: '注册时间',
      cell: ({ row }) => (
        <span className='text-xs text-muted-foreground'>
          {formatDateTime(row.original.createdAt)}
        </span>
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
            <h2 className='text-2xl font-bold tracking-tight'>前台用户</h2>
            <p className='text-muted-foreground'>
              前台站会员账号:查看登录方式、学习进度与会话,可停用、软删除或强制登出。
            </p>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <Input
            value={keywordInput}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder='搜索昵称或邮箱…'
            className='h-9 w-60'
          />
          <SelectDropdown
            isControlled
            defaultValue={status ?? 'all'}
            onValueChange={(v) =>
              updateSearch({ status: v === 'all' ? undefined : v })
            }
            items={[
              { label: '全部状态', value: 'all' },
              { label: '正常', value: 'active' },
              { label: '已停用', value: 'suspended' },
            ]}
            placeholder='状态筛选'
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
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                    <TableHead />
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {query.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={columns.length + 1} className='h-24 text-center'>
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
                      <TableCell>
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
                          <DropdownMenuContent align='end' className='w-40'>
                            <DropdownMenuItem onClick={() => setDetailRow(row.original)}>
                              <UserRound size={14} className='me-2' />
                              详情
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setToggleRow(row.original)}>
                              {row.original.status === 'active' ? '停用' : '启用'}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setRevokeRow(row.original)}>
                              <LogOut size={14} className='me-2' />
                              强制登出
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant='destructive'
                              onClick={() => setDeleteRow(row.original)}
                            >
                              删除
                              <Trash2 size={14} className='ms-auto' />
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length + 1} className='h-24 text-center'>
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

      <MemberDetailSheet row={detailRow} onOpenChange={(v) => { if (!v) setDetailRow(null) }} />

      <ConfirmDialog
        open={!!toggleRow}
        onOpenChange={(v) => {
          if (!v) setToggleRow(null)
        }}
        isLoading={toggleMut.isPending}
        title={toggleRow?.status === 'active' ? '停用会员' : '启用会员'}
        desc={
          toggleRow?.status === 'active' ? (
            <>
              停用后 {toggleRow.displayName} 将无法登录前台站,其现有会话立即失效。确定停用吗?
            </>
          ) : (
            <>确定重新启用 {toggleRow?.displayName} 吗?</>
          )
        }
        confirmText={toggleRow?.status === 'active' ? '停用' : '启用'}
        handleConfirm={async () => {
          if (!toggleRow) return
          try {
            await toggleMut.mutateAsync({
              id: toggleRow.id,
              status: toggleRow.status === 'active' ? 'suspended' : 'active',
            })
            setToggleRow(null)
          } catch {
            // 428 时保留弹窗,重验成功后重试
          }
        }}
      />
      <ConfirmDialog
        open={!!revokeRow}
        onOpenChange={(v) => {
          if (!v) setRevokeRow(null)
        }}
        isLoading={revokeMut.isPending}
        title='强制登出'
        desc={
          <>
            确定清除 {revokeRow?.displayName} 的所有登录会话吗?该会员下次访问需重新登录。
          </>
        }
        confirmText='强制登出'
        handleConfirm={async () => {
          if (!revokeRow) return
          try {
            await revokeMut.mutateAsync(revokeRow.id)
            setRevokeRow(null)
          } catch {
            // 428 时保留弹窗,重验成功后重试
          }
        }}
      />
      <ConfirmDialog
        open={!!deleteRow}
        onOpenChange={(v) => {
          if (!v) setDeleteRow(null)
        }}
        destructive
        title='删除会员'
        desc={
          <>
            确定要删除会员 {deleteRow?.displayName} 吗?账号将被软删除(不可登录,GDPR 合规),身份绑定与学习进度保留。
          </>
        }
        confirmText='删除'
        handleConfirm={async () => {
          if (!deleteRow) return
          try {
            await apiDelete(`/api/admin/members/${deleteRow.id}`)
            toast.success('已删除')
            setDeleteRow(null)
            invalidate()
          } catch {
            // 428 时保留弹窗,重验成功后重试
          }
        }}
      />
    </>
  )
}

/** 详情抽屉:基本信息 + OAuth 绑定 + 学习进度 + 会话列表 */
function MemberDetailSheet({
  row,
  onOpenChange,
}: {
  row: MemberRow | null
  onOpenChange: (open: boolean) => void
}) {
  const detailQuery = useQuery({
    queryKey: ['member-detail', row?.id],
    enabled: !!row,
    queryFn: () => apiGet<MemberDetail>(`/api/admin/members/${row!.id}`),
  })
  const d = detailQuery.data

  return (
    <Sheet open={!!row} onOpenChange={onOpenChange}>
      <SheetContent className='w-[28rem] overflow-y-auto sm:max-w-[28rem]'>
        <SheetHeader className='text-start'>
          <SheetTitle>{row?.displayName}</SheetTitle>
          <SheetDescription>
            <span
              className={
                row?.status === 'active' ? 'text-green-600' : 'text-destructive'
              }
            >
              {row ? STATUS_LABELS[row.status] : ''}
            </span>
            {' · '}ID {row?.id}
            {row?.email ? ` · ${row.email}` : ''}
          </SheetDescription>
        </SheetHeader>
        {detailQuery.isLoading || !d ? (
          <div className='flex h-40 items-center justify-center'>
            <Loader2 className='size-5 animate-spin text-muted-foreground' />
          </div>
        ) : (
          <div className='mt-4 space-y-6'>
            <section className='space-y-2'>
              <h3 className='text-sm font-semibold'>基本信息</h3>
              <dl className='space-y-1.5 text-sm'>
                <div className='flex justify-between'>
                  <dt className='text-muted-foreground'>注册方式</dt>
                  <dd>{d.authMethods.join('、')}</dd>
                </div>
                <div className='flex justify-between'>
                  <dt className='text-muted-foreground'>邮箱验证</dt>
                  <dd>{d.email ? (d.emailVerified ? '已验证' : '未验证') : '—'}</dd>
                </div>
                <div className='flex justify-between'>
                  <dt className='text-muted-foreground'>注册时间</dt>
                  <dd>{formatDateTime(d.createdAt)}</dd>
                </div>
                <div className='flex justify-between'>
                  <dt className='text-muted-foreground'>最后登录</dt>
                  <dd>{formatDateTime(d.lastLoginAt)}</dd>
                </div>
              </dl>
            </section>

            {d.identities.length > 0 && (
              <section className='space-y-2'>
                <h3 className='text-sm font-semibold'>OAuth 绑定</h3>
                <ul className='space-y-1.5 text-sm'>
                  {d.identities.map((i) => (
                    <li
                      key={i.id}
                      className='flex items-center justify-between rounded-md border p-2'
                    >
                      <span>{i.providerLabel}</span>
                      <span
                        className='max-w-40 truncate font-mono text-xs text-muted-foreground'
                        title={i.providerSub}
                      >
                        {i.providerSub}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className='space-y-2'>
              <h3 className='text-sm font-semibold'>学习进度</h3>
              {d.progressSummary.length === 0 ? (
                <p className='text-sm text-muted-foreground'>还没有学习记录。</p>
              ) : (
                <div className='space-y-1.5 text-sm'>
                  {d.progressSummary.map((s) => (
                    <div key={s.entityType} className='flex justify-between'>
                      <span className='text-muted-foreground'>
                        {ENTITY_LABELS[s.entityType] ?? s.entityType}
                      </span>
                      <span>
                        已完成 {s.completed} / 进行中 {s.started}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {d.recentProgress.length > 0 && (
                <ul className='space-y-1.5 text-sm'>
                  {d.recentProgress.map((p, idx) => (
                    <li
                      key={idx}
                      className='flex items-center justify-between gap-2 rounded-md border p-2'
                    >
                      <span className='min-w-0 flex-1 truncate' title={p.title}>
                        {p.title}
                      </span>
                      <span className='shrink-0 text-xs text-muted-foreground'>
                        {ENTITY_LABELS[p.entityType] ?? p.entityType} ·{' '}
                        {PROGRESS_STATUS_LABELS[p.status] ?? p.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className='space-y-2'>
              <h3 className='text-sm font-semibold'>登录会话</h3>
              {d.sessions.length === 0 ? (
                <p className='text-sm text-muted-foreground'>没有会话记录。</p>
              ) : (
                <ul className='space-y-1.5 text-sm'>
                  {d.sessions.map((s) => {
                    const expired = new Date(s.expiresAt).getTime() < Date.now()
                    return (
                      <li key={s.id} className='rounded-md border p-2'>
                        <div className='flex justify-between gap-2'>
                          <span className='font-mono text-xs'>
                            {s.ip ?? '未知 IP'}
                          </span>
                          <span
                            className={`text-xs ${expired ? 'text-muted-foreground' : 'text-green-600'}`}
                          >
                            {expired ? '已过期' : '活跃'}
                          </span>
                        </div>
                        <div className='mt-1 truncate text-xs text-muted-foreground' title={s.userAgent ?? ''}>
                          {s.userAgent ?? '未知设备'}
                        </div>
                        <div className='mt-0.5 text-xs text-muted-foreground'>
                          登录于 {formatDateTime(s.createdAt)}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
