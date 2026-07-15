'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { logoutAction } from '@/app/actions/auth'
import {
  LayoutDashboardIcon,
  UsersIcon,
  BookOpenIcon,
  ClipboardListIcon,
  ShieldCheckIcon,
  LogOutIcon,
  GraduationCapIcon,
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
} from '@/components/ui/sidebar'
import { NavUser } from '@/components/nav-user'
import { cn } from '@/lib/utils'

const instructorNav = [
  {
    title: 'Overview',
    url: '/instructor',
    icon: LayoutDashboardIcon,
    tooltip: 'Dashboard overview and quick stats',
  },
  {
    title: 'Pending Approvals',
    url: '/instructor/pending',
    icon: UsersIcon,
    tooltip: 'Review and approve student registrations',
  },
  {
    title: 'Sections & Rosters',
    url: '/instructor/sections',
    icon: ClipboardListIcon,
    tooltip: 'Manage course sections and upload student rosters',
  },
  {
    title: 'Submissions',
    url: '/instructor/submissions',
    icon: BookOpenIcon,
    tooltip: 'View student submissions and cheating flags',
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
    title: 'Manage Instructors',
    url: '/admin/instructors',
    icon: ShieldCheckIcon,
    tooltip: 'View and manage instructor accounts',
  },
]

interface TraceSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: { name: string; universityId: string; role: string }
}

export function TraceSidebar({ user, ...props }: TraceSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const isAdmin = user.role === 'SUPER_ADMIN'
  const navItems = isAdmin ? adminNav : instructorNav

  async function handleSignOut(e: React.MouseEvent) {
    e.preventDefault()
    await logoutAction()
    router.push('/login')
    router.refresh()
  }

  const initials = user.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link href="/instructor" />}
            >
              <GraduationCapIcon className="size-5! text-primary" />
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
            <SidebarMenu>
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
                        isActive && 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                      )}
                    >
                      <Icon className="size-4" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Sign out"
              onClick={handleSignOut}
              className="text-muted-foreground hover:text-destructive cursor-pointer"
            >
              <LogOutIcon className="size-4" />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser
          user={{
            name: user.name,
            email: `ID: ${user.universityId}`,
            avatar: '',
          }}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
