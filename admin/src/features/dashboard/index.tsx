import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  FolderKanban,
  Image,
  Loader2,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { apiGet } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'

type EntityStat = { total: number; published: number }
type RecentActivity = {
  id: number
  action: string
  entityType: string
  entityId: number | null
  ip: string
  createdAt: string
}
type Stats = {
  memberUsers: number
  adminUsers: number
  modules: EntityStat
  lessons: EntityStat
  lessonTopics: EntityStat
  interviewTopics: EntityStat
  interviewQuestions: EntityStat
  interviewCompanies: EntityStat
  glossaryEntries: EntityStat
  pages: EntityStat
  redirects: number
  assets: number
  recentActivities: RecentActivity[]
}

const ACTION_LABELS: Record<string, string> = {
  create: '创建',
  update: '更新',
  update_role: '修改角色',
  update_password: '重置密码',
  publish: '发布',
  unpublish: '下线',
  delete: '删除',
  login: '登录',
  reauthenticate: '重验证',
  suspend: '停用',
  activate: '启用',
}

function StatCard({
  title,
  value,
  icon,
  href,
}: {
  title: string
  value: string | number
  icon: React.ReactNode
  href?: string
}) {
  const body = (
    <Card className='transition-shadow hover:shadow-md'>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium'>{title}</CardTitle>
        <span className='text-muted-foreground'>{icon}</span>
      </CardHeader>
      <CardContent>
        <div className='text-2xl font-bold'>{value}</div>
      </CardContent>
    </Card>
  )
  return href ? (
    <Link to={href} className='block'>
      {body}
    </Link>
  ) : (
    body
  )
}

/** 管理后台首页:真实统计概览 */
export function Dashboard() {
  const query = useQuery({
    queryKey: ['crud', '/api/admin/stats'],
    queryFn: () => apiGet<Stats>('/api/admin/stats'),
  })
  const stats = query.data

  const publishedTotal = stats
    ? stats.modules.published +
      stats.lessons.published +
      stats.lessonTopics.published +
      stats.interviewTopics.published +
      stats.interviewQuestions.published +
      stats.interviewCompanies.published +
      stats.glossaryEntries.published +
      stats.pages.published
    : 0

  const contentRows = stats
    ? [
        { label: '模块', href: '/modules', ...stats.modules },
        { label: '课程', href: '/lessons', ...stats.lessons },
        { label: '主题', href: '/lesson-topics', ...stats.lessonTopics },
        { label: '面试话题', href: '/interview-topics', ...stats.interviewTopics },
        { label: '面试题', href: '/interview-questions', ...stats.interviewQuestions },
        { label: '公司', href: '/interview-companies', ...stats.interviewCompanies },
        { label: '术语表', href: '/glossary', ...stats.glossaryEntries },
        { label: '页面', href: '/pages', ...stats.pages },
        { label: '重定向', href: '/redirects', total: stats.redirects, published: 0 },
      ]
    : []

  return (
    <>
      <Header>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2'>
          <h1 className='text-2xl font-bold tracking-tight'>总览</h1>
        </div>

        {query.isLoading ? (
          <div className='flex h-64 items-center justify-center'>
            <Loader2 className='size-6 animate-spin text-muted-foreground' />
          </div>
        ) : (
          <div className='space-y-4'>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              <StatCard
                title='会员用户'
                value={stats?.memberUsers ?? 0}
                icon={<Users className='size-4' />}
              />
              <StatCard
                title='后台管理员'
                value={stats?.adminUsers ?? 0}
                icon={<ShieldCheck className='size-4' />}
                href='/admin-users'
              />
              <StatCard
                title='已发布内容'
                value={publishedTotal}
                icon={<BookOpen className='size-4' />}
              />
              <StatCard
                title='静态资产'
                value={stats?.assets ?? 0}
                icon={<Image className='size-4' />}
                href='/assets'
              />
            </div>

            <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
              <Card className='col-span-1 lg:col-span-4'>
                <CardHeader>
                  <CardTitle>内容统计</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>类型</TableHead>
                        <TableHead className='text-end'>总数</TableHead>
                        <TableHead className='text-end'>已发布</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {contentRows.map((row) => (
                        <TableRow key={row.label}>
                          <TableCell>
                            <Link
                              to={row.href}
                              className='inline-flex items-center gap-1.5 font-medium hover:underline'
                            >
                              {row.label}
                            </Link>
                          </TableCell>
                          <TableCell className='text-end tabular-nums'>
                            {row.total}
                          </TableCell>
                          <TableCell className='text-end tabular-nums'>
                            {row.published > 0 || row.label === '重定向' ? (
                              <span className='text-green-600'>{row.published}</span>
                            ) : (
                              <span className='text-muted-foreground'>—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card className='col-span-1 lg:col-span-3'>
                <CardHeader className='flex-row items-center justify-between space-y-0'>
                  <CardTitle>最近活动</CardTitle>
                  <Link
                    to='/audit-logs'
                    className='text-sm text-muted-foreground hover:underline'
                  >
                    查看全部
                  </Link>
                </CardHeader>
                <CardContent>
                  {stats?.recentActivities.length ? (
                    <ul className='space-y-3'>
                      {stats.recentActivities.map((a) => (
                        <li key={a.id} className='flex items-center gap-3 text-sm'>
                          <span className='flex size-7 shrink-0 items-center justify-center rounded-full bg-muted'>
                            <FolderKanban className='size-3.5 text-muted-foreground' />
                          </span>
                          <span className='flex-1 truncate'>
                            <span className='font-medium'>
                              {ACTION_LABELS[a.action] ?? a.action}
                            </span>{' '}
                            {a.entityType}
                            {a.entityId != null ? ` #${a.entityId}` : ''}
                          </span>
                          <span className='shrink-0 text-xs text-muted-foreground'>
                            {formatTime(a.createdAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className='text-sm text-muted-foreground'>暂无活动记录。</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </Main>
    </>
  )
}

function formatTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
