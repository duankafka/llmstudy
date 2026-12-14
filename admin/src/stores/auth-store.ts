import { create } from 'zustand'
import { ApiError, apiGet, apiPost } from '@/lib/api'
import { useMenuStore } from './menu-store'

export interface AdminUser {
  id: number
  email: string
  displayName: string
  roles: string[]
  perms: string[]
  totpEnabled: boolean
}

export interface LoginResult {
  requiresTotp: boolean
  tempToken: string | null
  admin: AdminUser | null
}

interface AuthState {
  user: AdminUser | null
  setUser: (user: AdminUser | null) => void
  /** 已缓存直接返回;否则调 /me,401 时返回 null 不抛错 */
  ensureMe: () => Promise<AdminUser | null>
  logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  setUser: (user) => {
    if (user === null) useMenuStore.getState().clear()
    set({ user })
  },
  ensureMe: async () => {
    if (get().user) return get().user
    try {
      const user = await apiGet<AdminUser>('/api/admin/auth/me')
      set({ user })
      return user
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        set({ user: null })
        return null
      }
      throw e
    }
  },
  logout: async () => {
    try {
      await apiPost('/api/admin/auth/logout')
    } catch {
      // 后端失败也清理本地状态
    }
    useMenuStore.getState().clear()
    set({ user: null })
  },
}))

/** 是否拥有某权限码(owner 后端已返回全部码,这里无需特判) */
export function hasPerm(user: AdminUser | null, code: string): boolean {
  return !!user && (user.roles.includes('owner') || user.perms.includes(code))
}
