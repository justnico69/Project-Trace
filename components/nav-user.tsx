"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { logoutAction } from "@/app/actions/auth"
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { UserIcon, SettingsIcon, LogOutIcon } from "lucide-react"
import { toast } from "sonner"
import { EditProfileDialog } from "@/components/edit-profile-dialog"

export function NavUser({
  user,
}: {
  user: {
    name: string
    email: string
    avatar: string
    universityId?: string
    role?: string
  }
}) {
  const { isMobile } = useSidebar()
  const router = useRouter()
  const [isEnding, setIsEnding] = React.useState(false)
  const [profileOpen, setProfileOpen] = React.useState(false)

  async function handleSignOut() {
    setIsEnding(true)
    const res = await logoutAction()
    if (res.success) {
      toast.success("Signed out successfully")
      window.location.href = "/login"
    } else {
      toast.error("Failed to sign out")
      setIsEnding(false)
    }
  }

  const userName = user?.name || "User"
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U"

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />
              }
            >
              <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg bg-primary/10 text-primary text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="min-w-56"
              side={isMobile ? "bottom" : "right"}
              align="end"
              sideOffset={4}
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar className="size-8">
                      <AvatarFallback className="rounded-lg bg-primary/10 text-primary text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-medium">{user.name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem 
                  className="cursor-pointer" 
                  onClick={() => setProfileOpen(true)}
                >
                  <UserIcon className="size-4 mr-2" />
                  Edit Profile
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="cursor-pointer"
                  onClick={() => setProfileOpen(true)}
                >
                  <SettingsIcon className="size-4 mr-2" />
                  Security & PIN
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer" 
                onClick={handleSignOut}
                disabled={isEnding}
              >
                <LogOutIcon className="size-4 mr-2" />
                {isEnding ? "Signing out..." : "Sign Out"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <EditProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        user={{
          name: user.name,
          email: user.email,
          universityId: user.universityId,
          role: user.role,
        }}
      />
    </>
  )
}
