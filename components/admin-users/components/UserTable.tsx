import React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  ShieldCheckIcon,
  GraduationCapIcon,
  MoreVerticalIcon,
  PencilIcon,
  Trash2Icon,
} from 'lucide-react'
import { UserItem } from '../../admin-users-manager'

interface UserTableProps {
  instructors: UserItem[]
  students: UserItem[]
  searchQuery: string
  filterUsers: (list: UserItem[]) => UserItem[]
  onOpenEdit: (user: UserItem) => void
  onOpenDelete: (user: UserItem) => void
}

export function UserTable({
  instructors,
  students,
  searchQuery,
  filterUsers,
  onOpenEdit,
  onOpenDelete
}: UserTableProps) {
  return (
    <Tabs defaultValue="instructors" className="w-full">
      <TabsList className="grid w-full grid-cols-2 max-w-md">
        <TabsTrigger value="instructors" className="flex items-center gap-2">
          <ShieldCheckIcon className="size-4" />
          <span>Instructors ({instructors.length})</span>
        </TabsTrigger>
        <TabsTrigger value="students" className="flex items-center gap-2">
          <GraduationCapIcon className="size-4" />
          <span>Students ({students.length})</span>
        </TabsTrigger>
      </TabsList>

      {/* INSTRUCTORS TAB */}
      <TabsContent value="instructors" className="mt-4">
        <div className="rounded-lg border overflow-hidden">
          {filterUsers(instructors).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShieldCheckIcon className="size-10 text-muted-foreground mb-3" />
              <p className="font-medium text-base">No instructors found</p>
              <p className="text-sm text-muted-foreground">
                {searchQuery
                  ? 'No instructor matches your search criteria.'
                  : 'Click "Add Instructor" above to create an instructor account.'}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Instructor ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Sections Managed</TableHead>
                  <TableHead>Joined Date</TableHead>
                  <TableHead className="w-[80px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filterUsers(instructors).map((inst) => (
                  <TableRow key={inst.id}>
                    <TableCell className="font-mono text-sm font-medium">
                      {inst.universityId}
                    </TableCell>
                    <TableCell className="font-medium">{inst.name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {inst.email || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {inst._count.sections ?? 0} section
                        {(inst._count.sections ?? 0) !== 1 ? 's' : ''}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(inst.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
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
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => onOpenEdit(inst)}>
                              <PencilIcon className="size-4 mr-2" />
                              Edit / Reset PIN
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => onOpenDelete(inst)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2Icon className="size-4 mr-2" />
                              Delete Account
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </TabsContent>

      {/* STUDENTS TAB */}
      <TabsContent value="students" className="mt-4">
        <div className="rounded-lg border overflow-hidden">
          {filterUsers(students).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <GraduationCapIcon className="size-10 text-muted-foreground mb-3" />
              <p className="font-medium text-base">No students found</p>
              <p className="text-sm text-muted-foreground">
                {searchQuery
                  ? 'No student matches your search criteria.'
                  : 'Registered students will appear here.'}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Submissions</TableHead>
                  <TableHead>Joined Date</TableHead>
                  <TableHead className="w-[80px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filterUsers(students).map((stud) => (
                  <TableRow key={stud.id}>
                    <TableCell className="font-mono text-sm font-medium">
                      {stud.universityId}
                    </TableCell>
                    <TableCell className="font-medium">{stud.name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {stud.email || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {stud._count.submissions ?? 0} submission
                        {(stud._count.submissions ?? 0) !== 1 ? 's' : ''}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(stud.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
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
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => onOpenEdit(stud)}>
                              <PencilIcon className="size-4 mr-2" />
                              Edit / Reset PIN
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => onOpenDelete(stud)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2Icon className="size-4 mr-2" />
                              Delete Account
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </TabsContent>
    </Tabs>
  )
}
