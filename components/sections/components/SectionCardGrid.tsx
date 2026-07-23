import React from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { UsersIcon, MoreHorizontalIcon, Edit2Icon, Trash2Icon } from 'lucide-react'
import { Section } from '../../sections-manager'

interface SectionCardGridProps {
  sections: Section[]
  onOpenEdit: (sec: Section) => void
  onOpenDelete: (sec: Section) => void
}

export function SectionCardGrid({
  sections,
  onOpenEdit,
  onOpenDelete
}: SectionCardGridProps) {
  const router = useRouter()

  if (sections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg">
        <UsersIcon className="size-10 text-muted-foreground mb-3" />
        <p className="font-medium">No sections yet</p>
        <p className="text-sm text-muted-foreground">Create a section to start managing rosters.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {sections.map((sec) => (
        <div 
          key={sec.id} 
          className="group rounded-xl border bg-card text-card-foreground shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
        >
          {/* Card Header with brand styling */}
          <div 
            className="p-5 flex flex-col gap-1 relative overflow-hidden cursor-pointer"
            style={{ backgroundColor: sec.colorCode || '#18181b' }}
            onClick={() => router.push(`/instructor/sections/${sec.id}`)}
          >
            <div className="absolute -right-4 -top-8 opacity-10">
              <UsersIcon className="size-24 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white tracking-tight z-10">{sec.name}</h3>
            <p className="text-white/80 text-sm font-medium z-10">{sec.course.title}</p>
          </div>
          
          {/* Card Body */}
          <div className="p-4 flex-1 flex items-center justify-between bg-card border-t">
            <DropdownMenu>
              <DropdownMenuTrigger render={
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                  <MoreHorizontalIcon className="size-4" />
                </Button>
              } />
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => onOpenEdit(sec)} className="cursor-pointer">
                  <Edit2Icon className="size-4 mr-2" />
                  Edit Section
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950 cursor-pointer" 
                  onClick={() => onOpenDelete(sec)}
                >
                  <Trash2Icon className="size-4 mr-2" />
                  Delete Section
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Badge variant="default" className="bg-green-600 text-white hover:bg-green-600/80 cursor-default">
              {sec.registeredStudents.length} students
            </Badge>
          </div>
        </div>
      ))}
    </div>
  )
}
