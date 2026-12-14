import { createFileRoute } from '@tanstack/react-router'
import { MenusPage } from '@/features/admin/menus-page'

export const Route = createFileRoute('/_authenticated/menus/')({
  component: MenusPage,
})
