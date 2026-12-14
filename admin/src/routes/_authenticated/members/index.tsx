import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { MembersPage } from '@/features/admin/members-page'

const searchSchema = z.object({
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(20),
  keyword: z.string().optional().catch(''),
  status: z.string().optional().catch(''),
})

export const Route = createFileRoute('/_authenticated/members/')({
  validateSearch: searchSchema,
  component: MembersRoute,
})

function MembersRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return <MembersPage search={search} navigate={navigate} />
}
