import { create } from 'zustand'

/** 428 全局重验弹窗:敏感操作被拒时打开,验证成功后用户重试原操作 */
interface ReauthState {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useReauthStore = create<ReauthState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
