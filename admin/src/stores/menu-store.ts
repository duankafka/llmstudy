import { create } from 'zustand'
import { apiGet } from '@/lib/api'

/** 后端 /api/admin/menus 返回的菜单树节点(permission 行已被后端过滤) */
export interface MenuNode {
  id: number
  parentId: number | null
  type: 'group' | 'menu' | 'permission'
  title: string
  url: string | null
  icon: string | null
  permCode: string | null
  sortOrder: number
  children: MenuNode[]
}

interface MenuState {
  tree: MenuNode[]
  /** tree 归属的用户;切换账号时强制重拉 */
  userId: number | null
  load: (userId: number) => Promise<MenuNode[]>
  /** 菜单被修改后强制重拉(忽略缓存) */
  refresh: (userId: number) => Promise<MenuNode[]>
  clear: () => void
}

export const useMenuStore = create<MenuState>()((set, get) => ({
  tree: [],
  userId: null,
  load: async (userId) => {
    if (get().userId === userId && get().tree.length > 0) return get().tree
    const tree = await apiGet<MenuNode[]>('/api/admin/menus')
    set({ tree, userId })
    return tree
  },
  refresh: async (userId) => {
    const tree = await apiGet<MenuNode[]>('/api/admin/menus')
    set({ tree, userId })
    return tree
  },
  clear: () => set({ tree: [], userId: null }),
}))

/** 树中全部前端路由(menu 节点的 url 集合,含嵌套) */
export function collectUrls(nodes: MenuNode[]): string[] {
  return nodes.flatMap((n) =>
    n.url ? [n.url, ...collectUrls(n.children)] : collectUrls(n.children)
  )
}
