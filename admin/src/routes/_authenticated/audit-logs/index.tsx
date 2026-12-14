import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { AuditLogsPage } from '@/features/admin/audit-logs-page'

const searchSchema = z.object({
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(20),
  keyword: z.string().optional().catch(''),
  status: z.string().optional().catch(''),
})

export const Route = createFileRoute('/_authenticated/audit-logs/')({
  validateSearch: searchSchema,
  component: AuditLogsRoute,
})

function AuditLogsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return <AuditLogsPage search={search} navigate={navigate} />
}
