'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { logoutAction } from '@/app/actions/auth'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { SettingsIcon, UserIcon, LogOutIcon } from 'lucide-react'
import { toast } from 'sonner'

export interface StudentNavUserProps {
  user: {
    id: string
    name: string
    universityId: string
    email?: string | null
  }
}

export function StudentNavUser({ user }: StudentNavUserProps) {
  const router = useRouter()
  const [isEnding, setIsEnding] = React.useState(false)

  async function handleSignOut() {
    setIsEnding(true)
    const res = await logoutAction()
    if (res.success) {
      toast.success('Signed out successfully')
      router.push('/login')
      router.refresh()
    } else {
      toast.error('Failed to sign out')
      setIsEnding(false)
    }
  }

  // Generate initials (e.g. "Andreanne Gorres" -> "AG")
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground hidden sm:inline-block">
        Hello, <span className="text-foreground font-semibold">{user.name}</span>
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger className="focus:outline-none">
          <Avatar className="size-8 cursor-pointer ring-offset-background transition-all hover:ring-2 hover:ring-primary/20">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user.name}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  ID: {user.universityId}
                </p>
                {user.email && (
                  <p className="text-xs leading-none text-muted-foreground/70 truncate">
                    {user.email}
                  </p>
                )}
              </div>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => toast.info('Profile editing is not available in this demo.')}>
              <UserIcon className="size-4 mr-2" />
              Edit Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast.info('Settings are not available in this demo.')}>
              <SettingsIcon className="size-4 mr-2" />
              Settings
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem 
            className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer" 
            onClick={handleSignOut}
            disabled={isEnding}
          >
            <LogOutIcon className="size-4 mr-2" />
            {isEnding ? 'Signing out...' : 'Sign Out'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
