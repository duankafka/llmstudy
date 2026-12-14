import { Badge } from '@/components/ui/badge'

const statusMap: Record<string, { label: string; variant: 'default' | 'outline' }> = {
  published: { label: '已发布', variant: 'default' },
  draft: { label: '草稿', variant: 'outline' },
}

export function StatusBadge({ status }: { status: string }) {
  const s = statusMap[status]
  if (!s) {
    return <span className='text-sm text-muted-foreground'>{status}</span>
  }
  return <Badge variant={s.variant}>{s.label}</Badge>
}
