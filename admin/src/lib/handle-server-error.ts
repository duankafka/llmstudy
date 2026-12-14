import { toast } from 'sonner'
import { ApiError } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import { useReauthStore } from '@/stores/reauth-store'

/** 统一错误处理:401 清会话回登录页(登录页自身 401 只提示),428 弹全局重验窗,其余 toast 后端文案 */
export function handleServerError(error: unknown) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.log(error)
  }

  if (error instanceof ApiError) {
    if (error.status === 401) {
      toast.error(error.message)
      if (window.location.pathname !== '/sign-in') {
        useAuthStore.getState().setUser(null)
        const redirect = `${window.location.pathname}${window.location.search}`
        window.location.href = `/sign-in?redirect=${encodeURIComponent(redirect)}`
      }
      return
    }
    if (error.status === 428) {
      toast.error(error.message)
      useReauthStore.getState().setOpen(true)
      return
    }
    toast.error(error.message)
    return
  }

  toast.error('请求失败,请稍后重试')
}
