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
import { UploadIcon, PlusIcon, UsersIcon } from 'lucide-react'
import { createSectionAction, uploadRosterAction } from '@/app/actions/instructor'
import { useRouter } from 'next/navigation'

interface Course { id: string; title: string }
interface Section { id: string; name: string; course: { title: string }; _count: { rosters: number } }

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

  async function handleCreateSection() {
    if (!newSectionName || !newSectionCourse) return
    setIsCreating(true)
    const res = await createSectionAction({ name: newSectionName, courseId: newSectionCourse })
    if (res.success) {
      toast.success(`Section "${newSectionName}" created.`)
      setCreateOpen(false)
      setNewSectionName('')
      setNewSectionCourse('')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to create section.')
    }
    setIsCreating(false)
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
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to upload roster.')
    }
    setIsUploading(false)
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

      {/* Sections Table */}
      {sections.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg">
          <UsersIcon className="size-10 text-muted-foreground mb-3" />
          <p className="font-medium">No sections yet</p>
          <p className="text-sm text-muted-foreground">Create a section to start managing rosters.</p>
        </div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Section Name</th>
                <th className="text-left px-4 py-3 font-medium">Course</th>
                <th className="text-left px-4 py-3 font-medium">Rostered Students</th>
              </tr>
            </thead>
            <tbody>
              {sections.map((sec) => (
                <tr key={sec.id} className="border-t">
                  <td className="px-4 py-3 font-medium">{sec.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{sec.course.title}</td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary">{sec._count.rosters} students</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
