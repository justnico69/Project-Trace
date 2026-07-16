'use client'

import * as React from 'react'
import Papa from 'papaparse'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Badge } from '@/components/ui/badge'
import { TrashIcon, UploadIcon, PlusIcon, UsersIcon } from 'lucide-react'
import { createSectionAction, uploadRosterAction, removeStudentFromSectionAction } from '@/app/actions/instructor'
import { useRouter } from 'next/navigation'

interface Course { id: string; title: string }
interface Section { 
  id: string; 
  name: string; 
  course: { title: string }; 
  _count: { rosters: number };
  rosteredIds: string[];
  registeredStudents: { universityId: string; name: string; email: string | null }[];
}

interface SectionsManagerProps {
  courses: Course[]
  sections: Section[]
}

export function SectionsManager({ courses, sections }: SectionsManagerProps) {
  const router = useRouter()

  // Create Section state
  const [createOpen, setCreateOpen] = React.useState(false)
  const [newSectionName, setNewSectionName] = React.useState('')
  const [newSectionCourse, setNewSectionCourse] = React.useState('')
  const [isCreating, setIsCreating] = React.useState(false)

  // Upload Roster state
  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [uploadSection, setUploadSection] = React.useState('')
  const [parsedIds, setParsedIds] = React.useState<string[]>([])
  const [isUploading, setIsUploading] = React.useState(false)

  // View Section state is removed since we navigate to a new page

  async function handleCreateSection() {
    if (!newSectionName || !newSectionCourse) return
    setIsCreating(true)
    const res = await createSectionAction({ name: newSectionName, courseId: newSectionCourse })
    if (res.success) {
      toast.success(`Section "${newSectionName}" created.`)
      setCreateOpen(false)
      setNewSectionName('')
      setNewSectionCourse('')
      setIsCreating(false)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to create section.')
      setIsCreating(false)
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    // Client-side CSV parse using papaparse — only builds the array, never touches DB
    Papa.parse(file, {
      header: false,
      skipEmptyLines: true,
      complete(results) {
        const ids = (results.data as string[][]).map((row) => String(row[0]).trim()).filter(Boolean)
        setParsedIds(ids)
        toast.info(`Parsed ${ids.length} student IDs from CSV.`)
      },
      error() {
        toast.error('Failed to parse CSV file.')
      },
    })
  }

  async function handleUploadRoster() {
    if (!uploadSection || parsedIds.length === 0) return
    setIsUploading(true)
    // Only the parsed array goes to the Server Action — client never writes to DB
    const res = await uploadRosterAction({ sectionId: uploadSection, studentIds: parsedIds })
    if (res.success) {
      toast.success(`${(res.data as any).inserted} IDs added to roster.`)
      setUploadOpen(false)
      setUploadSection('')
      setParsedIds([])
      setIsUploading(false)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to upload roster.')
      setIsUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6">
      {/* Toolbar */}
      <div className="flex items-center gap-2">
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger
            render={
              <Button size="sm">
                <PlusIcon className="size-4" />
                New Section
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Section</DialogTitle>
              <DialogDescription>Add a new class section and link it to a course.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-2">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Section Name</label>
                <Input
                  placeholder="e.g. CS101-A"
                  value={newSectionName}
                  onChange={(e) => setNewSectionName(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Course</label>
                <Select value={newSectionCourse} onValueChange={(v) => setNewSectionCourse(v ?? '')}>
                  <SelectTrigger className="w-full">
                    <span className="truncate">
                      {newSectionCourse 
                        ? courses.find(c => c.id === newSectionCourse)?.title 
                        : "Select a course..."}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button disabled={!newSectionName || !newSectionCourse || isCreating} onClick={handleCreateSection}>
                {isCreating ? 'Creating...' : 'Create Section'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogTrigger
            render={
              <Button size="sm" variant="outline">
                <UploadIcon className="size-4" />
                Upload Roster
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Student Roster</DialogTitle>
              <DialogDescription>
                Upload a CSV file with one Student ID per row. IDs will be securely saved to the selected section's roster.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-2">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Target Section</label>
                <Select value={uploadSection} onValueChange={(v) => setUploadSection(v ?? '')}>
                  <SelectTrigger className="w-full">
                    <span className="truncate">
                      {uploadSection 
                        ? (() => {
                            const sec = sections.find(s => s.id === uploadSection)
                            return sec ? `${sec.course.title} — ${sec.name}` : "Select a section..."
                          })()
                        : "Select a section..."}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {sections.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.course.title} — {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">CSV File</label>
                <Input type="file" accept=".csv" onChange={handleFileChange} />
                {parsedIds.length > 0 && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{parsedIds.length}</span> IDs ready to upload.
                  </p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
              <Button disabled={!uploadSection || parsedIds.length === 0 || isUploading} onClick={handleUploadRoster}>
                {isUploading ? 'Uploading...' : 'Upload Roster'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        

      </div>

      {/* Sections Grid */}
      {sections.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg">
          <UsersIcon className="size-10 text-muted-foreground mb-3" />
          <p className="font-medium">No sections yet</p>
          <p className="text-sm text-muted-foreground">Create a section to start managing rosters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {sections.map((sec) => (
            <div 
              key={sec.id} 
              className="group cursor-pointer rounded-xl border bg-card text-card-foreground shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
              onClick={() => router.push(`/instructor/sections/${sec.id}`)}
            >
              {/* Card Header with brand styling */}
              <div className="bg-primary p-5 flex flex-col gap-1 relative overflow-hidden">
                <div className="absolute -right-4 -top-8 opacity-10">
                  <UsersIcon className="size-24" />
                </div>
                <h3 className="text-xl font-bold text-primary-foreground tracking-tight z-10">{sec.name}</h3>
                <p className="text-primary-foreground/80 text-sm font-medium z-10">{sec.course.title}</p>
              </div>
              
              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-end">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground font-medium">Registered</span>
                  <Badge variant="default" className="bg-green-600 hover:bg-green-600/80">
                    {sec.registeredStudents.length} students
                  </Badge>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
