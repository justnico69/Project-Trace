import React from 'react'
import { GraduationCapIcon, MoreVerticalIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Course } from '../../admin-courses-manager'

interface CourseCardGridProps {
  courses: Course[]
  onOpenEdit: (course: Course) => void
  onOpenDelete: (course: Course) => void
}

export function CourseCardGrid({
  courses,
  onOpenEdit,
  onOpenDelete
}: CourseCardGridProps) {
  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg bg-slate-50/50">
        <GraduationCapIcon className="size-10 text-muted-foreground mb-3" />
        <p className="font-medium">No courses yet</p>
        <p className="text-sm text-muted-foreground">Click &apos;New Course&apos; to get started.</p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => (
        <Card key={course.id} className="relative group">
          <CardHeader className="pb-3 pr-10">
            <CardTitle className="text-base leading-snug">
              <span className="text-muted-foreground font-mono font-medium mr-2">{course.code}</span>
              {course.title}
            </CardTitle>
            <CardDescription className="line-clamp-2">{course.description || 'No description provided'}</CardDescription>
            
            {/* Actions Menu */}
            <div className="absolute top-3 right-3">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="ghost" size="icon" className="size-8">
                      <MoreVerticalIcon className="size-4" />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Manage Course</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => onOpenEdit(course)}>
                      <PencilIcon className="size-4 mr-2" />
                      Edit Details
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onOpenDelete(course)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2Icon className="size-4 mr-2" />
                      Delete Course
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>
          <CardContent>
            <Badge variant="secondary">
              {course._count.sections} section{course._count.sections !== 1 ? 's' : ''}
            </Badge>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
