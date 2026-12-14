import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { AdminUsersPage } from '@/features/admin/admin-users-page'

const searchSchema = z.object({
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(20),
  keyword: z.string().optional().catch(''),
  status: z.string().optional().catch(''),
})

export const Route = createFileRoute('/_authenticated/admin-users/')({
  validateSearch: searchSchema,
  component: AdminUsersRoute,
})

function AdminUsersRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return <AdminUsersPage search={search} navigate={navigate} />
}
