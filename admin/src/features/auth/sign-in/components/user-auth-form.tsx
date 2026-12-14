import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { KeyRound, Loader2, LogIn, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { apiPost } from '@/lib/api'
import { handleServerError } from '@/lib/handle-server-error'
import { useAuthStore, type LoginResult } from '@/stores/auth-store'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from '@/components/ui/input-otp'

const passwordSchema = z.object({
  email: z.email({
    error: (iss) => (iss.input === '' ? '请输入邮箱' : undefined),
  }),
  password: z.string().min(1, '请输入密码'),
})

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

/** 登录三步:密码 → (TOTP | 恢复码) → 会话。输错验证码不消耗临时令牌,可重试 */
export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [step, setStep] = useState<'password' | 'totp' | 'recovery'>('password')
  const [tempToken, setTempToken] = useState('')
  const [code, setCode] = useState('')
  const [recoveryCode, setRecoveryCode] = useState('')
  const navigate = useNavigate()
  const setUser = useAuthStore((s) => s.setUser)

  const form = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { email: '', password: '' },
  })

  function finishLogin(result: LoginResult) {
    setUser(result.admin)
    toast.success(`欢迎回来,${result.admin?.displayName ?? ''}!`)
    navigate({ to: redirectTo || '/', replace: true })
  }

  async function onPasswordSubmit(data: z.infer<typeof passwordSchema>) {
    setIsLoading(true)
    try {
      const result = await apiPost<LoginResult>('/api/admin/auth/login', data)
      if (result.requiresTotp) {
        setTempToken(result.tempToken ?? '')
        setStep('totp')
      } else {
        finishLogin(result)
      }
    } catch (e) {
      handleServerError(e)
    } finally {
      setIsLoading(false)
    }
  }

  async function onTotpSubmit() {
    if (code.length < 6) return
    setIsLoading(true)
    try {
      const result = await apiPost<LoginResult>('/api/admin/auth/totp-login', {
        tempToken,
        code,
      })
      finishLogin(result)
    } catch (e) {
      handleServerError(e)
    } finally {
      setIsLoading(false)
    }
  }

  async function onRecoverySubmit() {
    if (!recoveryCode) return
    setIsLoading(true)
    try {
      const result = await apiPost<LoginResult>(
        '/api/admin/auth/recovery-login',
        { tempToken, recoveryCode }
      )
      finishLogin(result)
    } catch (e) {
      handleServerError(e)
    } finally {
      setIsLoading(false)
    }
  }

  if (step === 'totp') {
    return (
      <div className={cn('grid gap-4', className)}>
        <div className='flex flex-col items-center gap-2 py-2 text-center'>
          <ShieldCheck className='size-8 text-primary' />
          <p className='text-sm text-muted-foreground'>
            该账号已开启两步验证,请输入验证器应用中的 6 位动态验证码
          </p>
        </div>
        <InputOTP
          maxLength={6}
          value={code}
          onChange={setCode}
          autoFocus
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
        <Button
          className='mt-2'
          onClick={onTotpSubmit}
          disabled={isLoading || code.length < 6}
        >
          {isLoading ? <Loader2 className='animate-spin' /> : <ShieldCheck />}
          验证并登录
        </Button>
        <Button
          variant='ghost'
          type='button'
          disabled={isLoading}
          onClick={() => {
            setCode('')
            setStep('recovery')
          }}
        >
          <KeyRound />
          使用恢复码登录
        </Button>
      </div>
    )
  }

  if (step === 'recovery') {
    return (
      <div className={cn('grid gap-3', className)}>
        <div className='flex flex-col items-center gap-2 py-2 text-center'>
          <KeyRound className='size-8 text-primary' />
          <p className='text-sm text-muted-foreground'>
            请输入开启两步验证时保存的一次性恢复码
          </p>
        </div>
        <Input
          value={recoveryCode}
          onChange={(e) => setRecoveryCode(e.target.value)}
          placeholder='例如 XXXX-XXXX-XXXX-XXXX'
          autoFocus
        />
        <Button
          className='mt-2'
          onClick={onRecoverySubmit}
          disabled={isLoading || !recoveryCode}
        >
          {isLoading ? <Loader2 className='animate-spin' /> : <KeyRound />}
          使用恢复码登录
        </Button>
        <Button
          variant='ghost'
          type='button'
          disabled={isLoading}
          onClick={() => {
            setRecoveryCode('')
            setStep('totp')
          }}
        >
          <ShieldCheck />
          使用验证码登录
        </Button>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onPasswordSubmit)}
        className={cn('grid gap-3', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>邮箱</FormLabel>
              <FormControl>
                <Input placeholder='name@example.com' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem>
              <FormLabel>密码</FormLabel>
              <FormControl>
                <PasswordInput placeholder='********' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button className='mt-2' disabled={isLoading}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          登录
        </Button>
      </form>
    </Form>
  )
}
