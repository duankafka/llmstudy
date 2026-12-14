import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { toast } from 'sonner'
import { apiGet, apiPut, type PageData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { SelectDropdown } from '@/components/select-dropdown'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { CrudRow } from './types'

type QuestionRef = { id: number; title: string }
type QuestionRow = { id: number; title: string; status: string }

/** 公司题目关联编辑:整体替换(PUT /{id}/questions),顺序即前台展示顺序 */
export function CompanyQuestionsDialog({
  row,
  onClose,
}: {
  row: CrudRow
  onClose: () => void
}) {
  const [ids, setIds] = useState<number[] | null>(null)
  const [addValue, setAddValue] = useState('')

  const linked = useQuery({
    queryKey: ['company-questions', row.id],
    queryFn: () =>
      apiGet<QuestionRef[]>(`/api/admin/companies/${row.id}/questions`),
  })
  const all = useQuery({
    queryKey: ['all-questions'],
    queryFn: () =>
      apiGet<PageData<QuestionRow>>('/api/admin/interview-questions', {
        page: 1,
        size: 500,
      }),
  })

  useEffect(() => {
    if (linked.data && ids === null) {
      setIds(linked.data.map((q) => q.id))
    }
  }, [linked.data, ids])

  const qc = useQueryClient()
  const saveMut = useMutation({
    mutationFn: (questionIds: number[]) =>
      apiPut(`/api/admin/companies/${row.id}/questions`, { questionIds }),
    onSuccess: () => {
      toast.success('题目关联已保存')
      qc.invalidateQueries({ queryKey: ['crud', '/api/admin/companies'] })
      qc.invalidateQueries({ queryKey: ['company-questions', row.id] })
      onClose()
    },
  })

  const titleById = new Map(
    (all.data?.records ?? []).map((q) => [q.id, q.title])
  )
  const linkedById = new Map(
    (linked.data ?? []).map((q) => [q.id, q.title])
  )

  const selected = (ids ?? []).map((id) => ({
    id,
    title: linkedById.get(id) ?? titleById.get(id) ?? String(id),
  }))
  const selectedSet = new Set(ids ?? [])
  const available = (all.data?.records ?? [])
    .filter((q) => !selectedSet.has(q.id))
    .map((q) => ({
      label: q.status === 'draft' ? `${q.title} · 草稿` : q.title,
      value: String(q.id),
    }))

  const move = (index: number, delta: number) => {
    if (!ids) return
    const target = index + delta
    if (target < 0 || target >= ids.length) return
    const next = [...ids]
    ;[next[index], next[target]] = [next[target], next[index]]
    setIds(next)
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onClose()
      }}
    >
      <DialogContent className='max-w-lg'>
        <DialogHeader>
          <DialogTitle>
            题目关联 — {String(row.name ?? row.slug ?? '')}
          </DialogTitle>
          <DialogDescription>
            整体替换关联的面试题,顺序即前台展示顺序。共 {selected.length} 题。
          </DialogDescription>
        </DialogHeader>

        <div className='space-y-3'>
          <SelectDropdown
            isControlled
            defaultValue={addValue}
            onValueChange={(v) => {
              setIds((prev) => [...(prev ?? []), Number(v)])
              setAddValue('')
            }}
            items={available}
            isPending={all.isLoading}
            placeholder='添加面试题…'
            className='w-full'
          />

          <div className='max-h-80 overflow-y-auto rounded-md border'>
            {ids === null ? (
              <p className='p-6 text-center text-sm text-muted-foreground'>
                加载中…
              </p>
            ) : selected.length === 0 ? (
              <p className='p-6 text-center text-sm text-muted-foreground'>
                尚未关联题目。
              </p>
            ) : (
              <ul className='divide-y'>
                {selected.map((q, i) => (
                  <li
                    key={q.id}
                    className='flex items-center gap-2 px-3 py-2 text-sm'
                  >
                    <span className='w-6 shrink-0 text-center text-xs text-muted-foreground'>
                      {i + 1}
                    </span>
                    <span className='flex-1 truncate'>{q.title}</span>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='size-7'
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    >
                      <ArrowUp className='size-3.5' />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='size-7'
                      disabled={i === selected.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown className='size-3.5' />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='size-7 text-destructive'
                      onClick={() =>
                        setIds((prev) =>
                          (prev ?? []).filter((id) => id !== q.id)
                        )
                      }
                    >
                      <X className='size-3.5' />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <DialogFooter className='gap-2'>
          <Button variant='outline' onClick={onClose}>
            取消
          </Button>
          <Button
            disabled={ids === null || saveMut.isPending}
            onClick={() => {
              if (ids) saveMut.mutateAsync(ids).catch(() => {})
            }}
          >
            {saveMut.isPending ? '保存中…' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
