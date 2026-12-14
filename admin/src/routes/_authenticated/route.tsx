import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { useAuthStore } from '@/stores/auth-store'
import { collectUrls, useMenuStore } from '@/stores/menu-store'

/** 不在菜单表里但所有登录用户可访问的路径前缀 */
const ALWAYS_ALLOWED = ['/settings', '/help-center', '/errors']

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location }) => {
    const user = await useAuthStore.getState().ensureMe()
    if (!user) {
      throw redirect({
        to: '/sign-in',
        search: { redirect: location.href },
      })
    }
    // 路由守卫:非 owner 只能访问自己菜单树里的路由(owner 全量放行)
    if (!user.roles.includes('owner')) {
      let tree
      try {
        tree = await useMenuStore.getState().load(user.id)
      } catch {
        return // 菜单接口失败时不拦截(后端接口仍有权限校验)
      }
      const path = location.pathname
      const allowed =
        collectUrls(tree).some((u) => path === u || path.startsWith(u + '/')) ||
        ALWAYS_ALLOWED.some((p) => path === p || path.startsWith(p + '/'))
      if (!allowed) {
        throw redirect({ to: '/' })
      }
    }
  },
  component: AuthenticatedLayout,
})
