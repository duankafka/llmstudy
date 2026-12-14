import { useState } from 'react'
import { Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { apiPost } from '@/lib/api'
import { handleServerError } from '@/lib/handle-server-error'
import { useAuthStore } from '@/stores/auth-store'
import { useReauthStore } from '@/stores/reauth-store'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from '@/components/ui/input-otp'
import { PasswordInput } from '@/components/password-input'

/** 全局重验弹窗:开了 TOTP 的管理员输验证码,否则输密码;成功后 10 分钟内敏感操作放行 */
export function ReauthDialog() {
  const { open, setOpen } = useReauthStore()
  const user = useAuthStore((s) => s.user)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const verify = async () => {
    setIsLoading(true)
    try {
      if (user?.totpEnabled) {
        if (code.length < 6) return
        await apiPost('/api/admin/auth/reverify', { code })
      } else {
        if (!password) return
        await apiPost('/api/admin/auth/reverify', { password })
      }
      setOpen(false)
      setCode('')
      setPassword('')
      toast.success('验证成功,请重试刚才的操作')
    } catch (e) {
      handleServerError(e)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setOpen(false) }}>
      <DialogContent className='sm:max-w-sm'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <ShieldCheck className='size-5 text-primary' />
            需要重新验证身份
          </DialogTitle>
          <DialogDescription>
            {user?.totpEnabled
              ? '此操作需要 10 分钟内的强验证。请输入两步验证码,然后重试刚才的操作。'
              : '此操作需要 10 分钟内的强验证。请输入登录密码,然后重试刚才的操作。'}
          </DialogDescription>
        </DialogHeader>

        {user?.totpEnabled ? (
          <div className='flex justify-center py-2'>
            <InputOTP
              maxLength={6}
              value={code}
              onChange={setCode}
              containerClassName='justify-center sm:[&>[data-slot="input-otp-group"]>div]:w-11'
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
              </InputOTPGroup>
              <InputOTPSeparator />
              <InputOTPGroup>
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>
        ) : (
          <div className='py-2'>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='登录密码'
              autoFocus
            />
          </div>
        )}

        <DialogFooter>
          <Button
            variant='outline'
            onClick={() => setOpen(false)}
            disabled={isLoading}
          >
            取消
          </Button>
          <Button
            onClick={verify}
            disabled={
              isLoading || (user?.totpEnabled ? code.length < 6 : !password)
            }
          >
            {isLoading && <Loader2 className='animate-spin' />}
            验证
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
