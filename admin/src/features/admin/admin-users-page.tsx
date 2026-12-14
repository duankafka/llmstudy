import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { KeyRound, Loader2, Plus, Trash2, UserCog } from 'lucide-react'
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/lib/api'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ConfigDrawer } from '@/components/config-drawer'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { PaginationBar, usePagedQuery, type ListSearch } from './crud/paged-list'
import { roleLabel, type RoleView } from './rbac-types'

type AdminUserRow = {
  id: number
  email: string
  displayName: string
  roles: string[]
  status: 'active' | 'suspended'
  totpEnabled: boolean
  lastLoginAt: string | null
  createdAt: string
}

/** 角色列表(创建/改角色对话框用) */
function useRoles() {
  return useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: () => apiGet<RoleView[]>('/api/admin/roles'),
  })
}

const STATUS_LABELS: Record<AdminUserRow['status'], string> = {
  active: '正常',
  suspended: '已停用',
}

const columns: ColumnDef<AdminUserRow>[] = [
  {
    id: 'id',
    accessorKey: 'id',
    header: 'ID',
    cell: ({ row }) => (
      <span className='font-mono text-xs text-muted-foreground'>{row.original.id}</span>
    ),
  },
  {
    id: 'email',
    accessorKey: 'email',
    header: '邮箱',
    cell: ({ row }) => (
      <span className='font-medium'>{row.original.email}</span>
    ),
  },
  {
    id: 'displayName',
    accessorKey: 'displayName',
    header: '姓名',
    cell: ({ row }) => <span>{row.original.displayName}</span>,
  },
  {
    id: 'roles',
    accessorKey: 'roles',
    header: '角色',
    cell: ({ row }) => (
      <span>{row.original.roles.map((r) => roleLabel(r)).join('、')}</span>
    ),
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
    id: 'totpEnabled',
    accessorKey: 'totpEnabled',
    header: '两步验证',
    cell: ({ row }) => (
      <span className='text-muted-foreground'>
        {row.original.totpEnabled ? '已开启' : '未开启'}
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
]

type AdminUsersPageProps = {
  search: ListSearch
  navigate: (opts: {
    search: ListSearch | ((prev: ListSearch) => Partial<ListSearch>)
    replace?: boolean
  }) => void
}

/** 管理员账号管理(仅 owner 可见) */
export function AdminUsersPage({ search, navigate }: AdminUsersPageProps) {
  const [keywordInput, setKeywordInput] = useState(
    typeof search.keyword === 'string' ? search.keyword : ''
  )
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [createOpen, setCreateOpen] = useState(false)
  const [roleRow, setRoleRow] = useState<AdminUserRow | null>(null)
  const [passwordRow, setPasswordRow] = useState<AdminUserRow | null>(null)
  const [deleteRow, setDeleteRow] = useState<AdminUserRow | null>(null)
  const [toggleRow, setToggleRow] = useState<AdminUserRow | null>(null)

  const toggleMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiPatch(`/api/admin/users/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('状态已更新')
      invalidate()
    },
  })

  const query = usePagedQuery<AdminUserRow>('/api/admin/users', search)
  const data = query.data
  const qc = useQueryClient()
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ['crud', '/api/admin/users'] })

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
        <div className='flex flex-wrap items-end justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>管理员</h2>
            <p className='text-muted-foreground'>后台账号与角色管理,仅所有者可访问。</p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus />
            新建管理员
          </Button>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <Input
            value={keywordInput}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder='搜索邮箱或姓名…'
            className='h-9 w-60'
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
                            <DropdownMenuItem onClick={() => setRoleRow(row.original)}>
                              <UserCog size={14} className='me-2' />
                              修改角色
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setToggleRow(row.original)}
                            >
                              {row.original.status === 'active' ? '停用' : '启用'}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setPasswordRow(row.original)}>
                              <KeyRound size={14} className='me-2' />
                              重置密码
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

      <CreateAdminDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={invalidate}
      />
      <RoleDialog
        row={roleRow}
        onOpenChange={(v) => {
          if (!v) setRoleRow(null)
        }}
        onDone={invalidate}
      />
      <PasswordDialog
        row={passwordRow}
        onOpenChange={(v) => {
          if (!v) setPasswordRow(null)
        }}
      />
      <ConfirmDialog
        open={!!toggleRow}
        onOpenChange={(v) => {
          if (!v) setToggleRow(null)
        }}
        isLoading={toggleMut.isPending}
        title={toggleRow?.status === 'active' ? '停用管理员' : '启用管理员'}
        desc={
          toggleRow?.status === 'active' ? (
            <>
              停用后 {toggleRow.email} 将无法登录后台,其会话立即失效。确定停用吗?
            </>
          ) : (
            <>确定重新启用 {toggleRow?.email} 吗?</>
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
        open={!!deleteRow}
        onOpenChange={(v) => {
          if (!v) setDeleteRow(null)
        }}
        destructive
        title='删除管理员'
        desc={
          <>
            确定要删除管理员 {deleteRow?.email} 吗?该账号的会话与恢复码将一并删除。
          </>
        }
        confirmText='删除'
        handleConfirm={async () => {
          if (!deleteRow) return
          try {
            await apiDelete(`/api/admin/users/${deleteRow.id}`)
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

function CreateAdminDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}) {
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [roles, setRoles] = useState<string[]>(['editor'])
  const rolesQuery = useRoles()
  const mut = useMutation({
    mutationFn: () =>
      apiPost('/api/admin/users', { email, displayName, password, roles }),
    onSuccess: () => {
      toast.success('已创建')
      onOpenChange(false)
      setEmail('')
      setDisplayName('')
      setPassword('')
      setRoles(['editor'])
      onCreated()
    },
  })

  const toggleRole = (code: string, checked: boolean) => {
    setRoles((prev) =>
      checked ? [...prev, code] : prev.filter((r) => r !== code)
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader className='text-start'>
          <DialogTitle>新建管理员</DialogTitle>
          <DialogDescription>
            密码至少 8 位。创建后新管理员需自行开启两步验证。
          </DialogDescription>
        </DialogHeader>
        <div className='space-y-4'>
          <div className='space-y-1.5'>
            <Label htmlFor='admin-email'>邮箱 *</Label>
            <Input
              id='admin-email'
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder='name@llmdojo.dev'
            />
          </div>
          <div className='space-y-1.5'>
            <Label htmlFor='admin-name'>姓名 *</Label>
            <Input
              id='admin-name'
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder='张三'
            />
          </div>
          <div className='space-y-1.5'>
            <Label htmlFor='admin-password'>初始密码 *</Label>
            <Input
              id='admin-password'
              type='password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='至少 8 位'
            />
          </div>
          <div className='space-y-1.5'>
            <Label>角色 *</Label>
            <div className='space-y-2 rounded-md border p-3'>
              {rolesQuery.data?.map((r) => (
                <label key={r.id} className='flex items-center gap-2 text-sm'>
                  <Checkbox
                    checked={roles.includes(r.code)}
                    onCheckedChange={(c) => toggleRole(r.code, c === true)}
                  />
                  <span>{r.name}</span>
                  <span className='font-mono text-xs text-muted-foreground'>
                    {r.code}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter className='gap-2'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={
              mut.isPending ||
              !email ||
              !displayName ||
              password.length < 8 ||
              roles.length === 0
            }
            onClick={() => mut.mutate()}
          >
            {mut.isPending ? '创建中…' : '创建'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function RoleDialog({
  row,
  onOpenChange,
  onDone,
}: {
  row: AdminUserRow | null
  onOpenChange: (open: boolean) => void
  onDone: () => void
}) {
  const [roles, setRoles] = useState<string[]>([])
  const rolesQuery = useRoles()
  const mut = useMutation({
    mutationFn: () =>
      apiPut(`/api/admin/users/${row?.id}/roles`, { roles }),
    onSuccess: () => {
      toast.success('角色已更新')
      onOpenChange(false)
      onDone()
    },
  })

  const toggleRole = (code: string, checked: boolean) => {
    setRoles((prev) =>
      checked ? [...prev, code] : prev.filter((r) => r !== code)
    )
  }

  return (
    <Dialog
      open={!!row}
      onOpenChange={(open) => {
        if (open && row) setRoles(row.roles)
        onOpenChange(open)
      }}
    >
      <DialogContent className='sm:max-w-sm'>
        <DialogHeader className='text-start'>
          <DialogTitle>修改角色</DialogTitle>
          <DialogDescription>{row?.email} 的角色。保存需重新验证身份。</DialogDescription>
        </DialogHeader>
        <div className='space-y-1.5'>
          <Label>角色</Label>
          <div className='space-y-2 rounded-md border p-3'>
            {rolesQuery.data?.map((r) => (
              <label key={r.id} className='flex items-center gap-2 text-sm'>
                <Checkbox
                  checked={roles.includes(r.code)}
                  onCheckedChange={(c) => toggleRole(r.code, c === true)}
                />
                <span>{r.name}</span>
                <span className='font-mono text-xs text-muted-foreground'>
                  {r.code}
                </span>
              </label>
            ))}
          </div>
        </div>
        <DialogFooter className='gap-2'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={mut.isPending || roles.length === 0}
            onClick={() => mut.mutate()}
          >
            {mut.isPending ? '保存中…' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PasswordDialog({
  row,
  onOpenChange,
}: {
  row: AdminUserRow | null
  onOpenChange: (open: boolean) => void
}) {
  const [password, setPassword] = useState('')
  const mut = useMutation({
    mutationFn: () =>
      apiPatch(`/api/admin/users/${row?.id}/password`, { password }),
    onSuccess: () => {
      toast.success('密码已重置,该账号需重新登录')
      setPassword('')
      onOpenChange(false)
    },
  })

  return (
    <Dialog open={!!row} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-sm'>
        <DialogHeader className='text-start'>
          <DialogTitle>重置密码</DialogTitle>
          <DialogDescription>
            为 {row?.email} 设置新密码,其现有会话将全部失效。
          </DialogDescription>
        </DialogHeader>
        <div className='space-y-1.5'>
          <Label htmlFor='reset-password'>新密码 *</Label>
          <Input
            id='reset-password'
            type='password'
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder='至少 8 位'
          />
        </div>
        <DialogFooter className='gap-2'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={mut.isPending || password.length < 8}
            onClick={() => mut.mutate()}
          >
            {mut.isPending ? '重置中…' : '重置'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function formatDateTime(value: unknown): string {
  if (!value) return '—'
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-CN', { hour12: false })
}
