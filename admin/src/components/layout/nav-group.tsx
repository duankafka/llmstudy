import { Link, useLocation } from '@tanstack/react-router'
import {
  ArrowLeftRight,
  BookOpen,
  Briefcase,
  Building2,
  ChevronRight,
  FileText,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  Library,
  ListTree,
  MessagesSquare,
  ScrollText,
  ShieldCheck,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { type MenuNode } from '@/stores/menu-store'

/** 菜单表 icon 字段(lucide 图标名)→ 组件 */
const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  FileText,
  MessagesSquare,
  Briefcase,
  Building2,
  Library,
  Globe,
  ArrowLeftRight,
  Image: ImageIcon,
  UserCog,
  ScrollText,
  ShieldCheck,
  ListTree,
  Users,
}

function resolveIcon(name: string | null): LucideIcon | null {
  return name ? (ICONS[name] ?? null) : null
}

function isActivePath(pathname: string, node: MenuNode): boolean {
  if (node.url && (pathname === node.url || pathname.startsWith(node.url + '/'))) {
    return true
  }
  return node.children.some((c) => isActivePath(pathname, c))
}

/** 侧栏导航:按后端菜单树递归渲染,支持任意层级 */
export function MenuNav({ nodes }: { nodes: MenuNode[] }) {
  return (
    <>
      {nodes.map((node) => {
        if (node.type === 'group' && node.children.length > 0) {
          return (
            <SidebarGroup key={node.id}>
              <SidebarGroupLabel>{node.title}</SidebarGroupLabel>
              <SidebarMenu>
                {node.children.map((child) => (
                  <TreeItem key={child.id} node={child} depth={1} />
                ))}
              </SidebarMenu>
            </SidebarGroup>
          )
        }
        return (
          <SidebarGroup key={node.id}>
            {node.type === 'group' && (
              <SidebarGroupLabel>{node.title}</SidebarGroupLabel>
            )}
            <SidebarMenu>
              <TreeItem node={node} depth={0} />
            </SidebarMenu>
          </SidebarGroup>
        )
      })}
    </>
  )
}

function TreeItem({ node, depth }: { node: MenuNode; depth: number }) {
  const { state, isMobile } = useSidebar()
  const pathname = useLocation({ select: (location) => location.pathname })

  if (node.type === 'menu' || node.children.length === 0) {
    return <LeafItem node={node} pathname={pathname} />
  }
  // 侧栏折叠时,一级分组用悬浮下拉
  if (depth === 1 && state === 'collapsed' && !isMobile) {
    return <CollapsedDropdown node={node} pathname={pathname} />
  }
  return <BranchItem node={node} pathname={pathname} />
}

function LeafItem({ node, pathname }: { node: MenuNode; pathname: string }) {
  const { setOpenMobile } = useSidebar()
  const Icon = resolveIcon(node.icon)
  const inner = (
    <>
      {Icon && <Icon />}
      <span>{node.title}</span>
    </>
  )
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild={!!node.url}
        isActive={isActivePath(pathname, node)}
        tooltip={node.title}
      >
        {node.url ? (
          <Link to={node.url} onClick={() => setOpenMobile(false)}>
            {inner}
          </Link>
        ) : (
          <span>{inner}</span>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function BranchItem({ node, pathname }: { node: MenuNode; pathname: string }) {
  const Icon = resolveIcon(node.icon)
  return (
    <Collapsible
      asChild
      defaultOpen={isActivePath(pathname, node)}
      className='group/collapsible'
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={node.title}>
            {Icon && <Icon />}
            <span>{node.title}</span>
            <ChevronRight className='ms-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 rtl:rotate-180' />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent className='CollapsibleContent'>
          <SidebarMenuSub>
            {node.children.map((child) => (
              <SubItem key={child.id} node={child} pathname={pathname} />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

function SubItem({ node, pathname }: { node: MenuNode; pathname: string }) {
  if (node.type === 'menu' || node.children.length === 0) {
    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton
          asChild={!!node.url}
          isActive={isActivePath(pathname, node)}
        >
          {node.url ? <Link to={node.url}>{node.title}</Link> : <span>{node.title}</span>}
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    )
  }
  return (
    <SidebarMenuSubItem>
      <Collapsible
        asChild
        defaultOpen={isActivePath(pathname, node)}
        className='group/collapsible'
      >
        <div>
          <CollapsibleTrigger asChild>
            <SidebarMenuSubButton>
              <span>{node.title}</span>
              <ChevronRight className='ms-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
            </SidebarMenuSubButton>
          </CollapsibleTrigger>
          <CollapsibleContent className='CollapsibleContent'>
            <SidebarMenuSub>
              {node.children.map((child) => (
                <SubItem key={child.id} node={child} pathname={pathname} />
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </div>
      </Collapsible>
    </SidebarMenuSubItem>
  )
}

/** 折叠侧栏时一级分组的悬浮下拉:展示所有后代菜单 */
function CollapsedDropdown({ node, pathname }: { node: MenuNode; pathname: string }) {
  const Icon = resolveIcon(node.icon)
  const flat = flattenMenus(node.children)
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            tooltip={node.title}
            isActive={isActivePath(pathname, node)}
          >
            {Icon && <Icon />}
            <span>{node.title}</span>
            <ChevronRight className='ms-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='right' align='start' sideOffset={4}>
          <DropdownMenuLabel>{node.title}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {flat.map((item) => (
            <DropdownMenuItem key={item.url} asChild>
              <Link to={item.url} className={pathname === item.url ? 'bg-secondary' : ''}>
                <span className='max-w-52 text-wrap'>{item.title}</span>
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

function flattenMenus(nodes: MenuNode[]): { title: string; url: string }[] {
  return nodes.flatMap((n) => {
    if (n.children.length === 0) {
      return n.url ? [{ title: n.title, url: n.url }] : []
    }
    return flattenMenus(n.children).map((item) => ({
      title: `${n.title} / ${item.title}`,
      url: item.url,
    }))
  })
}
