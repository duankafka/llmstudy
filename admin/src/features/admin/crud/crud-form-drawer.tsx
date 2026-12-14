import { useEffect, useMemo, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { handleServerError } from '@/lib/handle-server-error'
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
import { Textarea } from '@/components/ui/textarea'
import { SelectDropdown } from '@/components/select-dropdown'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type {
  CrudEntityConfig,
  CrudField,
  CrudFieldOption,
  CrudRow,
} from './types'

type CrudFormDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: CrudEntityConfig
  row: CrudRow | null
  isSaving?: boolean
  onSave: (payload: Record<string, unknown>) => void
}

function isJson(value: string): boolean {
  try {
    JSON.parse(value)
    return true
  } catch {
    return false
  }
}

/** 按字段配置把表单值转成请求体:空值剔除(number 转数字,tags 拆数组,json 解析) */
export function buildPayload(
  values: Record<string, unknown>,
  fields: CrudField[]
): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  for (const f of fields) {
    const v = values[f.name]
    if (f.type === 'number') {
      if (v === '' || v == null) continue
      const n = Number(v)
      if (!Number.isNaN(n)) payload[f.name] = n
      continue
    }
    if (f.type === 'tags') {
      const arr = String(v ?? '')
        .split(/[,、]/)
        .map((s) => s.trim())
        .filter(Boolean)
      if (arr.length > 0) payload[f.name] = arr
      continue
    }
    if (f.type === 'json') {
      const s = String(v ?? '').trim()
      if (s === '') continue
      payload[f.name] = JSON.parse(s)
      continue
    }
    if (typeof v === 'string' && v !== '') payload[f.name] = v
  }
  return payload
}

/** 字段驱动的创建/编辑抽屉。父组件用 key 强制重挂以刷新 defaultValues */
export function CrudFormDrawer({
  open,
  onOpenChange,
  config,
  row,
  isSaving,
  onSave,
}: CrudFormDrawerProps) {
  const isUpdate = !!row
  const fields = config.fields.filter((f) => !f.hideInForm)
  const [remoteOptions, setRemoteOptions] = useState<
    Record<string, CrudFieldOption[]>
  >({})

  const schema = useMemo(() => {
    const shape: Record<string, z.ZodTypeAny> = {}
    for (const f of fields) {
      const s = z.string()
      shape[f.name] =
        f.type === 'json'
          ? s
              .optional()
              .refine((val) => !val || val.trim() === '' || isJson(val), {
                message: `${f.label}不是合法 JSON`,
              })
          : f.required
            ? s.min(1, `请填写${f.label}`)
            : s.optional()
    }
    return z.object(shape)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: Object.fromEntries(
      fields.map((f) => {
        const v = (row as Record<string, unknown> | null)?.[f.name]
        if (f.type === 'json' && v != null) {
          return [f.name, JSON.stringify(v, null, 2)]
        }
        if (Array.isArray(v)) return [f.name, v.join(', ')]
        return [f.name, v == null ? '' : String(v)]
      })
    ),
  })

  useEffect(() => {
    if (!open) return
    for (const f of fields) {
      if (f.type === 'remoteSelect' && !remoteOptions[f.name]) {
        f.optionsLoader()
          .then((opts) => setRemoteOptions((prev) => ({ ...prev, [f.name]: opts })))
          .catch(handleServerError)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const onSubmit = (values: Record<string, string | undefined>) => {
    onSave(buildPayload(values, fields))
  }

  function renderField(f: CrudField) {
    if (f.type === 'remoteSelect') {
      const opts = remoteOptions[f.name]
      return (
        <SelectDropdown
          isControlled
          defaultValue={fieldValue(f)}
          onValueChange={(v) => form.setValue(f.name, v)}
          items={opts}
          isPending={!opts}
          placeholder={f.placeholder ?? `选择${f.label}`}
        />
      )
    }
    if (f.type === 'select') {
      return (
        <SelectDropdown
          isControlled
          defaultValue={fieldValue(f)}
          onValueChange={(v) => form.setValue(f.name, v)}
          items={f.options ?? []}
          placeholder={f.placeholder ?? `选择${f.label}`}
        />
      )
    }
    if (f.type === 'textarea') {
      return (
        <Textarea
          {...form.register(f.name)}
          placeholder={f.placeholder}
          rows={6}
        />
      )
    }
    if (f.type === 'json') {
      return (
        <Textarea
          {...form.register(f.name)}
          placeholder={f.placeholder}
          rows={8}
          className='font-mono text-xs'
        />
      )
    }
    return <Input {...form.register(f.name)} placeholder={f.placeholder} />
  }

  function fieldValue(f: CrudField): string | undefined {
    return form.watch(f.name) ?? undefined
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col'>
        <SheetHeader className='text-start'>
          <SheetTitle>
            {isUpdate ? '编辑' : '新建'}
            {config.label}
          </SheetTitle>
          <SheetDescription>
            {isUpdate
              ? `修改该${config.label}的字段,留空的字段不会被修改。`
              : `填写必填项以创建新${config.label},创建后默认为草稿。`}
          </SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form
            id='crud-form'
            onSubmit={form.handleSubmit(onSubmit)}
            className='flex-1 space-y-5 overflow-y-auto px-4'
          >
            {fields.map((f) => (
              <FormField
                key={f.name}
                control={form.control}
                name={f.name}
                render={() => (
                  <FormItem>
                    <FormLabel>
                      {f.label}
                      {f.required && <span className='text-destructive'> *</span>}
                    </FormLabel>
                    <FormControl>{renderField(f)}</FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
          </form>
        </Form>
        <SheetFooter className='gap-2'>
          <SheetClose asChild>
            <Button variant='outline'>取消</Button>
          </SheetClose>
          <Button form='crud-form' type='submit' disabled={isSaving}>
            {isSaving ? '保存中…' : '保存'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
