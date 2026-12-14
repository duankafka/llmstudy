import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { Loader2, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { apiDelete, apiGet, apiPost, apiPut } from '@/lib/api'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ConfigDrawer } from '@/components/config-drawer'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ConfirmDialog } from '@/components/confirm-dialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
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
import { type MenuNode } from '@/stores/menu-store'
import { MENU_TYPE_LABELS, type RoleView } from './rbac-types'

/** 角色管理:角色 CRUD + 按菜单树分配权限 */
export function RolesPage() {
  const qc = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [editRow, setEditRow] = useState<RoleView | null>(null)
  const [menusRow, setMenusRow] = useState<RoleView | null>(null)
  const [deleteRow, setDeleteRow] = useState<RoleView | null>(null)

  const query = useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: () => apiGet<RoleView[]>('/api/admin/roles'),
  })
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin', 'roles'] })

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiDelete(`/api/admin/roles/${id}`),
    onSuccess: () => {
      toast.success('角色已删除')
      setDeleteRow(null)
      invalidate()
    },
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
            <h2 className='text-2xl font-bold tracking-tight'>角色管理</h2>
            <p className='text-muted-foreground'>
              角色与菜单权限的绑定关系;内置角色不可删除,所有者角色权限由系统锁定。
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus />
            新建角色
          </Button>
        </div>

        <div className='flex flex-1 flex-col gap-4'>
          <div className='overflow-hidden rounded-md border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-16'>ID</TableHead>
                  <TableHead>编码</TableHead>
                  <TableHead>名称</TableHead>
                  <TableHead>备注</TableHead>
                  <TableHead className='w-20'>用户数</TableHead>
                  <TableHead className='w-20'>类型</TableHead>
                  <TableHead className='w-28' />
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className='h-24 text-center'>
                      <Loader2 className='mx-auto size-5 animate-spin text-muted-foreground' />
                    </TableCell>
                  </TableRow>
                ) : (query.data ?? []).length ? (
                  query.data!.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className='font-mono text-xs text-muted-foreground'>
                        {r.id}
                      </TableCell>
                      <TableCell className='font-mono'>{r.code}</TableCell>
                      <TableCell className='font-medium'>{r.name}</TableCell>
                      <TableCell className='text-muted-foreground'>
                        {r.remark ?? '—'}
                      </TableCell>
                      <TableCell>{r.userCount}</TableCell>
                      <TableCell>
                        <Badge variant='outline'>
                          {r.builtin ? '内置' : '自定义'}
                        </Badge>
                      </TableCell>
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
                            <DropdownMenuItem onClick={() => setMenusRow(r)}>
                              <ShieldCheck size={14} className='me-2' />
                              菜单权限
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setEditRow(r)}>
                              编辑
                            </DropdownMenuItem>
                            {!r.builtin && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant='destructive'
                                  onClick={() => setDeleteRow(r)}
                                >
                                  删除
                                  <Trash2 size={14} className='ms-auto' />
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className='h-24 text-center'>
                      没有数据。
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </Main>

      <RoleFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={invalidate}
      />
      <RoleEditDialog
        row={editRow}
        onOpenChange={(v) => {
          if (!v) setEditRow(null)
        }}
        onSaved={invalidate}
      />
      <RoleMenusDialog
        row={menusRow}
        onOpenChange={(v) => {
          if (!v) setMenusRow(null)
        }}
        onSaved={invalidate}
      />
      <ConfirmDialog
        open={!!deleteRow}
        onOpenChange={(v) => {
          if (!v) setDeleteRow(null)
        }}
        destructive
        isLoading={deleteMut.isPending}
        title='删除角色'
        desc={
          <>
            确定要删除角色「{deleteRow?.name}」吗?已分配该角色的用户将失去对应权限。
          </>
        }
        confirmText='删除'
        handleConfirm={async () => {
          if (!deleteRow) return
          try {
            await deleteMut.mutateAsync(deleteRow.id)
          } catch {
            // 428 时保留弹窗,重验成功后重试
          }
        }}
      />
    </>
  )
}

function RoleFormDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [remark, setRemark] = useState('')
  const mut = useMutation({
    mutationFn: () => apiPost('/api/admin/roles', { code, name, remark }),
    onSuccess: () => {
      toast.success('角色已创建')
      onOpenChange(false)
      setCode('')
      setName('')
      setRemark('')
      onSaved()
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader className='text-start'>
          <DialogTitle>新建角色</DialogTitle>
          <DialogDescription>
            编码用于权限码校验,仅小写字母开头,可含数字与连字符。
          </DialogDescription>
        </DialogHeader>
        <div className='space-y-4'>
          <div className='space-y-1.5'>
            <Label htmlFor='role-code'>编码 *</Label>
            <Input
              id='role-code'
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder='content-manager'
            />
          </div>
          <div className='space-y-1.5'>
            <Label htmlFor='role-name'>名称 *</Label>
            <Input
              id='role-name'
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='内容管理员'
            />
          </div>
          <div className='space-y-1.5'>
            <Label htmlFor='role-remark'>备注</Label>
            <Input
              id='role-remark'
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className='gap-2'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={mut.isPending || !code.trim() || !name.trim()}
            onClick={() => mut.mutate()}
          >
            {mut.isPending ? '创建中…' : '创建'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function RoleEditDialog({
  row,
  onOpenChange,
  onSaved,
}: {
  row: RoleView | null
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [name, setName] = useState('')
  const [remark, setRemark] = useState('')
  const mut = useMutation({
    mutationFn: () => apiPut(`/api/admin/roles/${row?.id}`, { name, remark }),
    onSuccess: () => {
      toast.success('角色已更新')
      onOpenChange(false)
      onSaved()
    },
  })

  return (
    <Dialog
      open={!!row}
      onOpenChange={(open) => {
        if (open && row) {
          setName(row.name)
          setRemark(row.remark ?? '')
        }
        onOpenChange(open)
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <DialogHeader className='text-start'>
          <DialogTitle>编辑角色</DialogTitle>
          <DialogDescription>
            编码 {row?.code} 不可修改{row?.builtin ? ',内置角色名称可改' : ''}。
          </DialogDescription>
        </DialogHeader>
        <div className='space-y-4'>
          <div className='space-y-1.5'>
            <Label htmlFor='role-edit-name'>名称 *</Label>
            <Input
              id='role-edit-name'
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className='space-y-1.5'>
            <Label htmlFor='role-edit-remark'>备注</Label>
            <Input
              id='role-edit-remark'
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className='gap-2'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button disabled={mut.isPending || !name.trim()} onClick={() => mut.mutate()}>
            {mut.isPending ? '保存中…' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function collectIds(nodes: MenuNode[]): number[] {
  return nodes.flatMap((n) => [n.id, ...collectIds(n.children)])
}

function RoleMenusDialog({
  row,
  onOpenChange,
  onSaved,
}: {
  row: RoleView | null
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [checked, setChecked] = useState<Set<number>>(new Set())
  const allQuery = useQuery({
    queryKey: ['admin', 'menus', 'all'],
    queryFn: () => apiGet<MenuNode[]>('/api/admin/menus/all'),
    enabled: !!row,
  })
  const roleMenusQuery = useQuery({
    queryKey: ['admin', 'roles', row?.id, 'menus'],
    queryFn: () => apiGet<number[]>(`/api/admin/roles/${row?.id}/menus`),
    enabled: !!row,
  })

  useEffect(() => {
    if (row && roleMenusQuery.data) {
      setChecked(new Set(roleMenusQuery.data))
    }
  }, [row, roleMenusQuery.data])

  const locked = row?.code === 'owner'
  const mut = useMutation({
    mutationFn: () =>
      apiPut(`/api/admin/roles/${row?.id}/menus`, {
        menuIds: [...checked],
      }),
    onSuccess: () => {
      toast.success('权限已更新,相关用户下次请求生效')
      onOpenChange(false)
      onSaved()
    },
  })

  const toggleNode = (node: MenuNode) => {
    const ids = [node.id, ...collectIds(node.children)]
    const allOn = ids.every((id) => checked.has(id))
    setChecked((prev) => {
      const next = new Set(prev)
      if (allOn) ids.forEach((id) => next.delete(id))
      else ids.forEach((id) => next.add(id))
      return next
    })
  }

  return (
    <Dialog open={!!row} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader className='text-start'>
          <DialogTitle>菜单权限</DialogTitle>
          <DialogDescription>
            {locked
              ? '所有者角色的权限由系统锁定,不可修改。'
              : `勾选「${row?.name}」可访问的菜单与权限点。保存需重新验证身份。`}
          </DialogDescription>
        </DialogHeader>
        {locked ? (
          <div className='rounded-md border p-4 text-sm text-muted-foreground'>
            所有者自动拥有全部权限。
          </div>
        ) : (
          <ScrollArea className='max-h-96 rounded-md border'>
            <div className='space-y-1 p-3'>
              {allQuery.data?.map((node) => (
                <MenuCheckNode
                  key={node.id}
                  node={node}
                  depth={0}
                  checked={checked}
                  onToggle={toggleNode}
                />
              ))}
            </div>
          </ScrollArea>
        )}
        <DialogFooter className='gap-2'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={locked || mut.isPending}
            onClick={() => mut.mutate()}
          >
            {mut.isPending ? '保存中…' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function MenuCheckNode({
  node,
  depth,
  checked,
  onToggle,
}: {
  node: MenuNode
  depth: number
  checked: Set<number>
  onToggle: (node: MenuNode) => void
}) {
  const descIds = collectIds(node.children)
  const allOn = descIds.length > 0 ? descIds.every((id) => checked.has(id)) : checked.has(node.id)
  return (
    <div>
      <label
        className='flex items-center gap-2 rounded px-1 py-1 text-sm hover:bg-muted'
        style={{ paddingLeft: depth * 20 }}
      >
        <Checkbox
          checked={descIds.length > 0 ? allOn : checked.has(node.id)}
          onCheckedChange={() => onToggle(node)}
        />
        <span>{node.title}</span>
        <span className='rounded bg-muted px-1 text-xs text-muted-foreground'>
          {MENU_TYPE_LABELS[node.type] ?? node.type}
        </span>
        {node.permCode && (
          <span className='font-mono text-xs text-muted-foreground'>
            {node.permCode}
          </span>
        )}
      </label>
      {node.children.length > 0 && (
        <div>
          {node.children.map((child) => (
            <MenuCheckNode
              key={child.id}
              node={child}
              depth={depth + 1}
              checked={checked}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  )
}
