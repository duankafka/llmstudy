import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Markdown } from '@/components/markdown'

/** 表格单元格:截断显示,点击弹出格式化 Markdown 全文 */
export function MdCell({
  label,
  value,
  cellClass,
}: {
  label: string
  value: unknown
  cellClass?: string
}) {
  const [open, setOpen] = useState(false)
  if (value == null || value === '') {
    return <span className='text-muted-foreground'>—</span>
  }
  return (
    <>
      <span
        className={`line-clamp-1 cursor-pointer hover:text-primary hover:underline ${cellClass ?? ''}`}
        title='点击查看全文'
        onClick={() => setOpen(true)}
      >
        {String(value)}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='max-w-3xl sm:max-w-3xl'>
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
          </DialogHeader>
          <div className='max-h-[70vh] overflow-y-auto'>
            <Markdown md={String(value)} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
