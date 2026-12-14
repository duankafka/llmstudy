import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { FolderOpen, Loader2, Plus, Trash2 } from 'lucide-react'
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
import { useAuthStore } from '@/stores/auth-store'
import { useMenuStore, type MenuNode } from '@/stores/menu-store'
import { MENU_TYPE_LABELS } from './rbac-types'

const TYPE_BADGE: Record<string, string> = {
  group: 'bg-muted text-muted-foreground',
  menu: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  permission: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
}

type FlatRow = { node: MenuNode; depth: number }

function flatten(nodes: MenuNode[], depth = 0): FlatRow[] {
  return nodes.flatMap((n) => [
    { node: n, depth },
    ...flatten(n.children, depth + 1),
  ])
}

type MenuForm = {
  parentId: string
  type: 'group' | 'menu' | 'permission'
  title: string
  url: string
  icon: string
  permCode: string
  sortOrder: string
}

const EMPTY_FORM: MenuForm = {
  parentId: 'root',
  type: 'menu',
  title: '',
  url: '',
  icon: '',
  permCode: '',
  sortOrder: '0',
}

/** 菜单管理:无限层级树 + CRUD */
export function MenusPage() {
  const qc = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const [createParent, setCreateParent] = useState<MenuNode | null | undefined>(undefined)
  const [editRow, setEditRow] = useState<MenuNode | null>(null)
  const [deleteRow, setDeleteRow] = useState<MenuNode | null>(null)

  const query = useQuery({
    queryKey: ['admin', 'menus', 'all'],
    queryFn: () => apiGet<MenuNode[]>('/api/admin/menus/all'),
  })
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin', 'menus', 'all'] })
  const refreshSidebar = () => {
    if (user) useMenuStore.getState().refresh(user.id).catch(() => {})
  }

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiDelete(`/api/admin/menus/${id}`),
    onSuccess: () => {
      toast.success('菜单已删除')
      setDeleteRow(null)
      invalidate()
      refreshSidebar()
    },
  })

  const rows = useMemo(() => flatten(query.data ?? []), [query.data])
  const parentOptions = useMemo(
    () =>
      flatten(query.data ?? [])
        .filter((r) => r.node.type !== 'permission')
        .map((r) => ({
          label: `${'　'.repeat(r.depth)}${r.depth > 0 ? '└ ' : ''}${r.node.title}`,
          value: String(r.node.id),
        })),
    [query.data]
  )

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
            <h2 className='text-2xl font-bold tracking-tight'>菜单管理</h2>
            <p className='text-muted-foreground'>
              侧栏菜单与权限点。分组下挂菜单,权限点挂在菜单下控制写操作。
            </p>
          </div>
          <Button onClick={() => setCreateParent(null)}>
            <Plus />
            新建菜单
          </Button>
        </div>

        <div className='flex flex-1 flex-col gap-4'>
          <div className='overflow-hidden rounded-md border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-16'>ID</TableHead>
                  <TableHead>标题</TableHead>
                  <TableHead className='w-24'>类型</TableHead>
                  <TableHead>路由</TableHead>
                  <TableHead>图标</TableHead>
                  <TableHead>权限码</TableHead>
                  <TableHead className='w-20'>排序</TableHead>
                  <TableHead className='w-28' />
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className='h-24 text-center'>
                      <Loader2 className='mx-auto size-5 animate-spin text-muted-foreground' />
                    </TableCell>
                  </TableRow>
                ) : rows.length ? (
                  rows.map(({ node, depth }) => (
                    <TableRow key={node.id}>
                      <TableCell className='font-mono text-xs text-muted-foreground'>
                        {node.id}
                      </TableCell>
                      <TableCell>
                        <span
                          className='flex items-center gap-1.5 font-medium'
                          style={{ paddingLeft: depth * 20 }}
                        >
                          {node.type === 'group' && (
                            <FolderOpen size={14} className='text-muted-foreground' />
                          )}
                          {node.title}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant='outline' className={TYPE_BADGE[node.type]}>
                          {MENU_TYPE_LABELS[node.type] ?? node.type}
                        </Badge>
                      </TableCell>
                      <TableCell className='font-mono text-xs'>
                        {node.url ?? '—'}
                      </TableCell>
                      <TableCell className='font-mono text-xs text-muted-foreground'>
                        {node.icon ?? '—'}
                      </TableCell>
                      <TableCell className='font-mono text-xs text-muted-foreground'>
                        {node.permCode ?? '—'}
                      </TableCell>
                      <TableCell>{node.sortOrder}</TableCell>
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
                            <DropdownMenuItem onClick={() => setCreateParent(node)}>
                              <Plus size={14} className='me-2' />
                              新建子项
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setEditRow(node)}>
                              编辑
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant='destructive'
                              onClick={() => setDeleteRow(node)}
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
                    <TableCell colSpan={8} className='h-24 text-center'>
                      没有数据。
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </Main>

      <MenuFormDialog
        open={createParent !== undefined}
        row={null}
        presetParent={createParent ?? null}
        parentOptions={parentOptions}
        onOpenChange={(v) => {
          if (!v) setCreateParent(undefined)
        }}
        onSaved={() => {
          invalidate()
          refreshSidebar()
        }}
      />
      <MenuFormDialog
        open={!!editRow}
        row={editRow}
        presetParent={null}
        parentOptions={parentOptions}
        onOpenChange={(v) => {
          if (!v) setEditRow(null)
        }}
        onSaved={() => {
          invalidate()
          refreshSidebar()
        }}
      />
      <ConfirmDialog
        open={!!deleteRow}
        onOpenChange={(v) => {
          if (!v) setDeleteRow(null)
        }}
        destructive
        isLoading={deleteMut.isPending}
        title='删除菜单'
        desc={
          <>
            确定要删除「{deleteRow?.title}」吗?已分配给角色的关联会自动移除。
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

function MenuFormDialog({
  open,
  row,
  presetParent,
  parentOptions,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  row: MenuNode | null
  presetParent: MenuNode | null
  parentOptions: { label: string; value: string }[]
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [form, setForm] = useState<MenuForm>(EMPTY_FORM)
  const isEdit = !!row

  const excluded = useMemo(() => {
    if (!row) return new Set<number>()
    const ids = collectIds([row])
    return new Set(ids)
  }, [row])
  const options = useMemo(
    () => parentOptions.filter((o) => !excluded.has(Number(o.value))),
    [parentOptions, excluded]
  )

  const set = <K extends keyof MenuForm>(key: K, value: MenuForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        parentId: form.parentId === 'root' ? null : Number(form.parentId),
        type: form.type,
        title: form.title,
        url: form.type === 'menu' ? form.url : null,
        icon: form.type === 'menu' ? form.icon : null,
        permCode:
          form.type !== 'group' && form.permCode ? form.permCode : null,
        sortOrder: Number(form.sortOrder) || 0,
      }
      return isEdit
        ? apiPut(`/api/admin/menus/${row!.id}`, payload)
        : apiPost('/api/admin/menus', payload)
    },
    onSuccess: () => {
      toast.success(isEdit ? '菜单已更新' : '菜单已创建')
      onOpenChange(false)
      onSaved()
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (open) {
          setForm(
            row
              ? {
                  parentId: row.parentId ? String(row.parentId) : 'root',
                  type: row.type,
                  title: row.title,
                  url: row.url ?? '',
                  icon: row.icon ?? '',
                  permCode: row.permCode ?? '',
                  sortOrder: String(row.sortOrder),
                }
              : {
                  ...EMPTY_FORM,
                  parentId: presetParent ? String(presetParent.id) : 'root',
                }
          )
        }
        onOpenChange(open)
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <DialogHeader className='text-start'>
          <DialogTitle>{isEdit ? '编辑菜单' : '新建菜单'}</DialogTitle>
          <DialogDescription>
            分组仅作容器;菜单对应前端路由;权限点控制写操作(侧栏不显示)。
          </DialogDescription>
        </DialogHeader>
        <div className='space-y-4'>
          <div className='space-y-1.5'>
            <Label>上级</Label>
            <SelectDropdown
              isControlled
              defaultValue={form.parentId}
              onValueChange={(v) => set('parentId', v)}
              items={[{ label: '无(顶层)', value: 'root' }, ...options]}
              className='w-full'
            />
          </div>
          <div className='space-y-1.5'>
            <Label>类型 *</Label>
            <SelectDropdown
              isControlled
              defaultValue={form.type}
              onValueChange={(v) => set('type', v as MenuForm['type'])}
              items={Object.entries(MENU_TYPE_LABELS).map(([value, label]) => ({
                label,
                value,
              }))}
              className='w-full'
            />
          </div>
          <div className='space-y-1.5'>
            <Label htmlFor='menu-title'>标题 *</Label>
            <Input
              id='menu-title'
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder='如 仪表盘'
            />
          </div>
          {form.type === 'menu' && (
            <>
              <div className='space-y-1.5'>
                <Label htmlFor='menu-url'>路由 *</Label>
                <Input
                  id='menu-url'
                  value={form.url}
                  onChange={(e) => set('url', e.target.value)}
                  placeholder='/modules'
                />
              </div>
              <div className='space-y-1.5'>
                <Label htmlFor='menu-icon'>图标(lucide 图标名)</Label>
                <Input
                  id='menu-icon'
                  value={form.icon}
                  onChange={(e) => set('icon', e.target.value)}
                  placeholder='BookOpen'
                />
              </div>
            </>
          )}
          {form.type !== 'group' && (
            <div className='space-y-1.5'>
              <Label htmlFor='menu-perm'>权限码</Label>
              <Input
                id='menu-perm'
                value={form.permCode}
                onChange={(e) => set('permCode', e.target.value)}
                placeholder='module:write'
              />
            </div>
          )}
          <div className='space-y-1.5'>
            <Label htmlFor='menu-sort'>排序</Label>
            <Input
              id='menu-sort'
              type='number'
              value={form.sortOrder}
              onChange={(e) => set('sortOrder', e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className='gap-2'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={
              mut.isPending ||
              !form.title.trim() ||
              (form.type === 'menu' && !form.url.trim())
            }
            onClick={() => mut.mutate()}
          >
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
