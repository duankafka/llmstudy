import type { ComponentType } from 'react'

export interface CrudRow {
  id: number
  status?: string
  [key: string]: unknown
}

export interface CrudFieldOption {
  label: string
  value: string
}

interface CrudFieldBase {
  name: string
  label: string
  required?: boolean
  placeholder?: string
  hideInTable?: boolean
  hideInForm?: boolean
  /** 表格单元格额外 class(如限制列宽 max-w-40) */
  tableCellClass?: string
  /** 点击单元格弹出格式化 Markdown 全文 */
  viewMdOnClick?: boolean
}

export type CrudField =
  | (CrudFieldBase & {
      type: 'text' | 'textarea' | 'number' | 'tags' | 'select'
      options?: CrudFieldOption[]
    })
  | (CrudFieldBase & {
      type: 'remoteSelect'
      optionsLoader: () => Promise<CrudFieldOption[]>
    })
  | (CrudFieldBase & {
      type: 'json'
    })

export interface CrudEntityConfig {
  /** API 前缀,如 /api/admin/modules */
  baseUrl: string
  /** 写操作权限码,如 module:write;控制创建/编辑/删除按钮显隐(后端另有强制校验) */
  writePerm: string
  /** 实体中文名,如 "模块" */
  label: string
  description?: string
  searchPlaceholder: string
  fields: CrudField[]
  /** 状态筛选选项(仅含 status 字段的实体需要) */
  statusOptions?: CrudFieldOption[]
  /** 行菜单额外操作(如公司题目关联),组件负责自己的弹窗 */
  extraRowAction?: {
    label: string
    component: ComponentType<{ row: CrudRow; onClose: () => void }>
  }
}
