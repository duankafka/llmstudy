import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { CrudPage } from '@/features/admin/crud/crud-page'
import { glossaryConfig } from '@/features/admin/configs'

const searchSchema = z.object({
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(20),
  keyword: z.string().optional().catch(''),
  status: z.string().optional().catch(''),
})

export const Route = createFileRoute('/_authenticated/glossary/')({
  validateSearch: searchSchema,
  component: GlossaryPage,
})

function GlossaryPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return <CrudPage config={glossaryConfig} search={search} navigate={navigate} />
}
