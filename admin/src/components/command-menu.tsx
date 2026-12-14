import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowRight, Laptop, Moon, Sun } from 'lucide-react'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { useMenuStore, type MenuNode } from '@/stores/menu-store'
import { ScrollArea } from './ui/scroll-area'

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

export function CommandMenu() {
  const navigate = useNavigate()
  const { setTheme } = useTheme()
  const { open, setOpen } = useSearch()
  const tree = useMenuStore((s) => s.tree)

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder='输入命令或搜索…' />
      <CommandList>
        <ScrollArea type='hover' className='h-72 pe-1'>
          <CommandEmpty>无结果</CommandEmpty>
          {tree.map((node) => {
            const items = node.children.length > 0 ? flattenMenus(node.children) : []
            if (items.length === 0 && !node.url) return null
            return (
              <CommandGroup key={node.id} heading={node.title}>
                {(items.length > 0 ? items : [{ title: node.title, url: node.url! }]).map(
                  (item, i) => (
                    <CommandItem
                      key={`${item.url}-${i}`}
                      value={`${node.title}-${item.title}`}
                      onSelect={() => {
                        runCommand(() => navigate({ to: item.url }))
                      }}
                    >
                      <div className='flex size-4 items-center justify-center'>
                        <ArrowRight className='size-2 text-muted-foreground/80' />
                      </div>
                      {item.title}
                    </CommandItem>
                  )
                )}
              </CommandGroup>
            )
          })}
          <CommandSeparator />
          <CommandGroup heading='主题'>
            <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
              <Sun /> <span>浅色</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
              <Moon className='scale-90' />
              <span>深色</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('system'))}>
              <Laptop />
              <span>跟随系统</span>
            </CommandItem>
          </CommandGroup>
        </ScrollArea>
      </CommandList>
    </CommandDialog>
  )
}
