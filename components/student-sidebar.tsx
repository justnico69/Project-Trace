'use client'

import * as React from 'react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupContent,
} from '@/components/ui/sidebar'
import { NavUser } from '@/components/nav-user'
import { GraduationCapIcon, BookOpenIcon, CalendarIcon, AwardIcon, LayoutDashboardIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StudentSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: { name: string; universityId: string; role: string; email?: string | null }
  activeTab: string
  setActiveTab: (tab: string) => void
  badges?: {
    classworkCount?: number
    liveSession?: boolean
  }
}

export function StudentSidebar({ user, activeTab, setActiveTab, badges, ...props }: StudentSidebarProps) {
  const hasPendingClasswork = (badges?.classworkCount ?? 0) > 0

  const navItems = [
    {
      title: 'Overview',
      id: 'overview',
      icon: LayoutDashboardIcon,
      hasLiveSession: badges?.liveSession,
    },
    {
      title: 'Classwork',
      id: 'classwork',
      icon: BookOpenIcon,
      hasUrgency: hasPendingClasswork,
      urgencyCount: badges?.classworkCount,
    },
    {
      title: 'Calendar',
      id: 'calendar',
      icon: CalendarIcon,
    },
    {
      title: 'Grades',
      id: 'grades',
      icon: AwardIcon,
    },
  ]

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              onClick={() => setActiveTab('overview')}
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                <img src="/logo.png" alt="TRACE Logo" className="h-full w-full object-contain" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-base font-semibold">TRACE</span>
                <span className="text-xs text-muted-foreground">Student Portal</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1.5 mt-4">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = activeTab === item.id
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => setActiveTab(item.id)}
                      className={cn(
                        'flex items-center justify-between',
                        isActive && 'bg-blue-100/60 dark:bg-blue-950/40 text-foreground font-bold'
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="size-4" />
                        <span>{item.title}</span>
                      </div>
                      
                      {item.hasUrgency && (
                        <span 
                          className="flex size-4 items-center justify-center rounded-full bg-amber-500 text-white dark:bg-amber-500 text-[10px] font-black shadow-xs shrink-0" 
                          title={`${item.urgencyCount} pending assignment${(item.urgencyCount || 0) > 1 ? 's' : ''}`}
                        >
                          !
                        </span>
                      )}

                      {item.hasLiveSession && (
                        <span 
                          className="flex size-2 rounded-full bg-emerald-500 animate-pulse shrink-0" 
                          title="Live class session in progress" 
                        />
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser
          user={{
            name: user.name,
            email: user.email || `ID: ${user.universityId}`,
            avatar: '',
          }}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
