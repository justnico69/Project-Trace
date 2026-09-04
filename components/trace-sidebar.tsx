'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboardIcon,
  BookOpenIcon,
  ClipboardListIcon,
  ShieldCheckIcon,
  GraduationCapIcon,
  UsersIcon,
  CalendarClockIcon,
} from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarMenuAction,
} from '@/components/ui/sidebar'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import { NavUser } from '@/components/nav-user'
import { cn } from '@/lib/utils'
import { ChevronRightIcon } from 'lucide-react'

const instructorNav = [
  {
    title: 'Overview',
    url: '/instructor',
    icon: LayoutDashboardIcon,
    tooltip: 'Dashboard overview and quick stats',
  },

  {
    title: 'Class Work Templates',
    url: '/instructor/templates',
    icon: BookOpenIcon,
    tooltip: 'Build reusable classwork activities for your classes',
  },
  {
    title: 'Agenda Templates',
    url: '/instructor/agenda-templates',
    icon: CalendarClockIcon,
    tooltip: 'Build reusable session agenda timelines',
  },
]

const adminNav = [
  {
    title: 'Overview',
    url: '/admin',
    icon: LayoutDashboardIcon,
    tooltip: 'Admin dashboard',
  },
  {
    title: 'Manage Courses',
    url: '/admin/courses',
    icon: GraduationCapIcon,
    tooltip: 'Create and manage courses',
  },
  {
    title: 'Manage Users',
    url: '/admin/users',
    icon: UsersIcon,
    tooltip: 'View and manage student and instructor accounts',
  },
]

interface TraceSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: { name: string; universityId: string; role: string }
  sections?: { id: string; name: string; course: { title: string } }[]
}

export function TraceSidebar({ user, ...props }: TraceSidebarProps) {
  const pathname = usePathname()
  const isAdmin = user.role === 'SUPER_ADMIN'
  const navItems = isAdmin ? adminNav : instructorNav

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link href="/instructor" />}
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                <img src="/logo.png" alt="TRACE Logo" className="h-full w-full object-contain" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-base font-semibold">TRACE</span>
                <span className="text-xs text-muted-foreground">
                  {isAdmin ? 'Admin Portal' : 'Instructor Portal'}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            {isAdmin ? 'Administration' : 'Teaching'}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.url
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      tooltip={item.tooltip}
                      isActive={isActive}
                      render={<Link href={item.url} />}
                      className={cn(
                        isActive && 'bg-green-100/60 dark:bg-green-950/40 text-foreground font-bold'
                      )}
                    >
                      <Icon className="size-4" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}

              {!isAdmin && (
                <Collapsible className="group/collapsible">
                  <SidebarMenuItem>
                    <SidebarMenuButton 
                      render={<Link href="/instructor/sections" />} 
                      tooltip="Manage your class sections"
                      isActive={pathname === '/instructor/sections'}
                      className={cn(
                        pathname === '/instructor/sections' && 'bg-green-100/60 dark:bg-green-950/40 text-foreground font-bold'
                      )}
                    >
                      <ClipboardListIcon className="size-4" />
                      <span>Classes</span>
                    </SidebarMenuButton>
                    <CollapsibleTrigger 
                      render={<SidebarMenuAction showOnHover={false} />}
                    >
                      <ChevronRightIcon className="size-4 transition-transform group-data-[state=open]/collapsible:rotate-90" />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub className="space-y-1 mt-1">
                        {props.sections?.map((section) => {
                          const isSubActive = pathname === `/instructor/sections/${section.id}`
                          return (
                            <SidebarMenuSubItem key={section.id}>
                              <SidebarMenuSubButton 
                                render={<Link href={`/instructor/sections/${section.id}`} />} 
                                isActive={isSubActive}
                                className={cn(
                                  isSubActive && 'bg-green-100/60 dark:bg-green-950/40 text-foreground font-bold'
                                )}
                              >
                                <span className="truncate">{section.name}</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          )
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser
          user={{
            name: user.name,
            email: `ID: ${user.universityId}`,
            avatar: '',
            universityId: user.universityId,
            role: user.role,
          }}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
