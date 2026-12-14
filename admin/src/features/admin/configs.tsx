import { apiGet, type PageData } from '@/lib/api'
import { CompanyQuestionsDialog } from './crud/company-questions-dialog'
import type { CrudEntityConfig, CrudFieldOption } from './crud/types'

export const statusOptions: CrudFieldOption[] = [
  { label: '已发布', value: 'published' },
  { label: '草稿', value: 'draft' },
]

export const visibilityOptions: CrudFieldOption[] = [
  { label: '公开', value: 'public' },
  { label: '会员可见', value: 'member' },
]

export const levelOptions: CrudFieldOption[] = [
  { label: '入门', value: 'beginner' },
  { label: '进阶', value: 'intermediate' },
  { label: '高级', value: 'advanced' },
]

export const redirectStatusCodes: CrudFieldOption[] = [
  { label: '301', value: '301' },
  { label: '302', value: '302' },
  { label: '307', value: '307' },
  { label: '308', value: '308' },
]

type OptionRow = {
  id: number
  title?: string
  term?: string
  name?: string
  slug?: string
}

async function pickList(
  baseUrl: string,
  size = 500
): Promise<CrudFieldOption[]> {
  const data = await apiGet<PageData<OptionRow>>(baseUrl, { page: 1, size })
  return data.records.map((r) => ({
    label: r.title ?? r.term ?? r.name ?? r.slug ?? String(r.id),
    value: String(r.id),
  }))
}

export const moduleOptions = () => pickList('/api/admin/modules', 100)
export const lessonOptions = () => pickList('/api/admin/lessons', 500)
export const interviewTopicOptions = () =>
  pickList('/api/admin/interview-topics', 100)

export const modulesConfig: CrudEntityConfig = {
  baseUrl: '/api/admin/modules',
  writePerm: 'module:write',
  label: '模块',
  description: '课程模块。发布时重算课程/主题统计。',
  searchPlaceholder: '搜索标题或 slug…',
  statusOptions,
  fields: [
    {
      name: 'slug',
      label: 'Slug',
      type: 'text',
      required: true,
      placeholder: 'how-networks-learn',
    },
    { name: 'title', label: '标题', type: 'text', required: true },
    { name: 'description', label: '描述', type: 'textarea' },
    { name: 'sortOrder', label: '排序', type: 'number' },
    { name: 'status', label: '状态', type: 'select', options: statusOptions, hideInForm: true },
  ],
}

export const lessonsConfig: CrudEntityConfig = {
  baseUrl: '/api/admin/lessons',
  writePerm: 'lesson:write',
  label: '课程',
  description: '课程单元,隶属于模块。',
  searchPlaceholder: '搜索标题或 slug…',
  statusOptions,
  fields: [
    {
      name: 'moduleTitle',
      label: '所属模块',
      type: 'text',
      hideInForm: true,
    },
    {
      name: 'moduleId',
      label: '所属模块',
      type: 'remoteSelect',
      required: true,
      optionsLoader: moduleOptions,
      hideInTable: true,
    },
    { name: 'slug', label: 'Slug', type: 'text', required: true },
    { name: 'title', label: '标题', type: 'text', required: true },
    { name: 'blurb', label: '简介', type: 'textarea' },
    { name: 'level', label: '难度', type: 'select', options: levelOptions },
    { name: 'durationMin', label: '时长(分钟)', type: 'number' },
    { name: 'sortOrder', label: '排序', type: 'number' },
    { name: 'visibility', label: '可见性', type: 'select', options: visibilityOptions },
    { name: 'status', label: '状态', type: 'select', options: statusOptions, hideInForm: true },
  ],
}

export const lessonTopicsConfig: CrudEntityConfig = {
  baseUrl: '/api/admin/lesson-topics',
  writePerm: 'lesson-topic:write',
  label: '主题',
  description: '课程主题正文页。',
  searchPlaceholder: '搜索标题或 slug…',
  statusOptions,
  fields: [
    {
      name: 'lessonTitle',
      label: '所属课程',
      type: 'text',
      hideInForm: true,
    },
    {
      name: 'lessonId',
      label: '所属课程',
      type: 'remoteSelect',
      required: true,
      optionsLoader: lessonOptions,
      hideInTable: true,
    },
    { name: 'slug', label: 'Slug', type: 'text', required: true },
    { name: 'title', label: '标题', type: 'text', required: true },
    {
      name: 'bodyMd',
      label: '正文 Markdown',
      type: 'textarea',
      tableCellClass: 'max-w-40',
      viewMdOnClick: true,
    },
    { name: 'sortOrder', label: '排序', type: 'number' },
    { name: 'visibility', label: '可见性', type: 'select', options: visibilityOptions },
    { name: 'status', label: '状态', type: 'select', options: statusOptions, hideInForm: true },
  ],
}

export const interviewTopicsConfig: CrudEntityConfig = {
  baseUrl: '/api/admin/interview-topics',
  writePerm: 'interview-topic:write',
  label: '面试话题',
  description: '面试话题,可关联课程。',
  searchPlaceholder: '搜索标题或 slug…',
  statusOptions,
  fields: [
    { name: 'slug', label: 'Slug', type: 'text', required: true },
    { name: 'title', label: '标题', type: 'text', required: true },
    { name: 'description', label: '描述', type: 'textarea' },
    {
      name: 'lessonId',
      label: '关联课程',
      type: 'remoteSelect',
      optionsLoader: lessonOptions,
      hideInTable: true,
    },
    {
      name: 'shortLabel',
      label: '短名',
      type: 'text',
      placeholder: '公司页 chip 短名,如 context & KV cache',
    },
    {
      name: 'companyPhrase',
      label: '公司页短语',
      type: 'text',
      placeholder: '公司页 intro 短语,如 context windows and the KV cache',
    },
    { name: 'sortOrder', label: '排序', type: 'number' },
    { name: 'visibility', label: '可见性', type: 'select', options: visibilityOptions },
    { name: 'status', label: '状态', type: 'select', options: statusOptions, hideInForm: true },
  ],
}

export const interviewQuestionsConfig: CrudEntityConfig = {
  baseUrl: '/api/admin/interview-questions',
  writePerm: 'interview-question:write',
  label: '面试题',
  description: '面试真题,隶属于话题。',
  searchPlaceholder: '搜索标题或 slug…',
  statusOptions,
  fields: [
    {
      name: 'topicId',
      label: '所属话题',
      type: 'remoteSelect',
      required: true,
      optionsLoader: interviewTopicOptions,
      hideInTable: true,
    },
    { name: 'slug', label: 'Slug', type: 'text', required: true },
    { name: 'title', label: '标题', type: 'text', required: true },
    { name: 'blurb', label: '简介', type: 'textarea' },
    { name: 'bodyMd', label: '题解 Markdown', type: 'textarea' },
    { name: 'level', label: '难度', type: 'select', options: levelOptions },
    { name: 'source', label: '来源', type: 'text' },
    {
      name: 'related',
      label: '关联(JSON)',
      type: 'json',
      placeholder:
        '形如 [{"kind":"interview_question","slug":"..."}]。留空不修改,填 [] 清空',
      hideInTable: true,
    },
    { name: 'sortOrder', label: '排序', type: 'number' },
    { name: 'visibility', label: '可见性', type: 'select', options: visibilityOptions },
    { name: 'status', label: '状态', type: 'select', options: statusOptions, hideInForm: true },
  ],
}

export const companiesConfig: CrudEntityConfig = {
  baseUrl: '/api/admin/companies',
  writePerm: 'company:write',
  label: '公司',
  description: '面试公司档案。',
  searchPlaceholder: '搜索名称或 slug…',
  statusOptions,
  fields: [
    { name: 'slug', label: 'Slug', type: 'text', required: true },
    { name: 'name', label: '名称', type: 'text', required: true },
    { name: 'description', label: '描述', type: 'textarea' },
    {
      name: 'metaJson',
      label: '分类(JSON)',
      type: 'json',
      placeholder:
        '{"category": "AI lab"}。仅 category 生效,question_count/levels 发布时自动重算;留空不修改',
      hideInTable: true,
    },
    { name: 'sortOrder', label: '排序', type: 'number' },
    { name: 'visibility', label: '可见性', type: 'select', options: visibilityOptions },
    { name: 'status', label: '状态', type: 'select', options: statusOptions, hideInForm: true },
  ],
  extraRowAction: {
    label: '题目关联',
    component: CompanyQuestionsDialog,
  },
}

export const glossaryConfig: CrudEntityConfig = {
  baseUrl: '/api/admin/glossary',
  writePerm: 'glossary:write',
  label: '术语',
  description: '术语表词条。',
  searchPlaceholder: '搜索术语或 slug…',
  statusOptions,
  fields: [
    { name: 'slug', label: 'Slug', type: 'text', required: true },
    { name: 'term', label: '术语', type: 'text', required: true },
    { name: 'blurb', label: '简介', type: 'textarea' },
    { name: 'bodyMd', label: '正文 Markdown', type: 'textarea' },
    { name: 'tags', label: '标签(逗号分隔)', type: 'tags' },
    {
      name: 'taughtAt',
      label: '教授位置(JSON)',
      type: 'json',
      placeholder:
        '{"module":"model-foundations","lesson":"attention","topic":"many-heads"}。留空不修改',
      hideInTable: true,
    },
    {
      name: 'questionSlugs',
      label: '关联面试题(JSON)',
      type: 'json',
      placeholder: '["question-slug-1"]。留空不修改,填 [] 清空',
      hideInTable: true,
    },
    { name: 'sortOrder', label: '排序', type: 'number' },
    { name: 'visibility', label: '可见性', type: 'select', options: visibilityOptions },
    { name: 'status', label: '状态', type: 'select', options: statusOptions, hideInForm: true },
  ],
}

export const pagesConfig: CrudEntityConfig = {
  baseUrl: '/api/admin/pages',
  writePerm: 'page:write',
  label: '页面',
  description: '静态内容页(关于、隐私政策等)。',
  searchPlaceholder: '搜索标题或 slug…',
  statusOptions,
  fields: [
    { name: 'slug', label: 'Slug', type: 'text', required: true },
    { name: 'title', label: '标题', type: 'text', required: true },
    { name: 'bodyMd', label: '正文 Markdown', type: 'textarea' },
    { name: 'visibility', label: '可见性', type: 'select', options: visibilityOptions },
    { name: 'status', label: '状态', type: 'select', options: statusOptions, hideInForm: true },
  ],
}

export const redirectsConfig: CrudEntityConfig = {
  baseUrl: '/api/admin/redirects',
  writePerm: 'redirect:write',
  label: '重定向',
  description: '旧链接到新链接的跳转规则(301/302/307/308)。',
  searchPlaceholder: '搜索路径或目标…',
  fields: [
    { name: 'path', label: '路径', type: 'text', required: true, placeholder: '/old-url' },
    { name: 'target', label: '目标', type: 'text', required: true, placeholder: '/new-url' },
    { name: 'statusCode', label: '状态码', type: 'select', options: redirectStatusCodes },
  ],
}
