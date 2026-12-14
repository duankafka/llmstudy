/** 角色列表项(/api/admin/roles) */
export interface RoleView {
  id: number
  code: string
  name: string
  builtin: boolean
  remark: string | null
  userCount: number
}

export const ROLE_LABELS: Record<string, string> = {
  owner: '所有者',
  admin: '管理员',
  editor: '编辑',
  viewer: '访客',
}

export function roleLabel(code: string): string {
  return ROLE_LABELS[code] ?? code
}

export const MENU_TYPE_LABELS: Record<string, string> = {
  group: '分组',
  menu: '菜单',
  permission: '权限点',
}
