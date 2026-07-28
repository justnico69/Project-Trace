'use client'

import * as React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Papa from 'papaparse'
import { UploadIcon, TrashIcon, CheckIcon, XIcon, FileTextIcon, ClockIcon, AlertTriangleIcon, ShieldAlertIcon } from 'lucide-react'
import { uploadRosterAction, removeStudentFromSectionAction, approveStudentAction, rejectStudentAction, createResourceAction, deleteResourceAction } from '@/app/actions/instructor'
import { deployTemplateAction, removeDeployedTemplateAction, updateSectionActivityScheduleAction } from '@/app/actions/templates'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { AttendanceManager } from '@/components/attendance-manager'
import { GradebookManager } from '@/components/gradebook-manager'
import { SubmissionsTable } from '@/components/submissions-table'
import { getSubmissionsAction } from '@/app/actions/instructor'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

function DateTimeInput({ value, onChange }: { value: string, onChange: (val: string) => void }) {
  const datePart = value ? value.split('T')[0] : ''
  const timePart = value ? value.split('T')[1] : ''

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value
    if (!newDate) {
      onChange('')
      return
    }
    onChange(`${newDate}T${timePart || '00:00'}`)
  }

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = e.target.value
    if (!datePart) return
    onChange(`${datePart}T${newTime || '00:00'}`)
  }

  return (
    <div className="flex items-center gap-2">
      <Input 
        type="date" 
        value={datePart} 
        onChange={handleDateChange} 
        className="flex-1 cursor-pointer"
      />
      <Input 
        type="time" 
        value={timePart} 
        onChange={handleTimeChange} 
        className="w-[140px] cursor-pointer"
        disabled={!datePart}
      />
      {value && (
        <Button 
          variant="ghost" 
          size="sm" 
          className="px-2 text-muted-foreground hover:text-red-500 hover:bg-red-50"
          onClick={() => onChange('')}
          title="Clear Date & Time"
          type="button"
        >
          <XIcon className="size-4" />
        </Button>
      )}
    </div>
  )
}

interface SectionDashboardProps {
  section: any
  pendingRegistrations: any[]
  availableTemplates: any[]
  deployedActivities: any[]
  gradebookSettings: any
  gradebookRecords: any[]
  sessions: any[]
  submissions: any[]
  gradebookColumns: any[]
  gradebookScores: any[]
  resources: any[]
}

export function SectionDashboard({ 
  section, 
  pendingRegistrations, 
  availableTemplates, 
  deployedActivities,
  gradebookSettings,
  gradebookRecords,
  sessions,
  submissions,
  gradebookColumns,
  gradebookScores,
  resources
}: SectionDashboardProps) {
  const router = useRouter()
  const [isProcessing, setIsProcessing] = React.useState(false)
  const [deletingActivityId, setDeletingActivityId] = React.useState<string | null>(null)
  
  const [scheduleActivityId, setScheduleActivityId] = React.useState<string | null>(null)
  const [scheduleIsActive, setScheduleIsActive] = React.useState(false)
  const [scheduleOpenMode, setScheduleOpenMode] = React.useState('manual')
  const [scheduledOpenAt, setScheduledOpenAt] = React.useState('')
  const [scheduledCloseAt, setScheduledCloseAt] = React.useState('')
  const [latePenalty, setLatePenalty] = React.useState(0)
  
  const [enableAntiCheatDeduction, setEnableAntiCheatDeduction] = React.useState(false)
  const [violationThreshold, setViolationThreshold] = React.useState(3)
  const [deductionPerViolation, setDeductionPerViolation] = React.useState(1.0)
  const [maxAntiCheatDeduction, setMaxAntiCheatDeduction] = React.useState<number | ''>('')
  
  const [viewSubmissionsActivityId, setViewSubmissionsActivityId] = React.useState<string | null>(null)
  
  // Resource state
  const [resourceTitle, setResourceTitle] = React.useState('')
  const [resourceDesc, setResourceDesc] = React.useState('')
  const [resourceUrl, setResourceUrl] = React.useState('')
  
  // Submissions state
  const [submissionsData, setSubmissionsData] = React.useState<any[]>([])
  const [submissionsPage, setSubmissionsPage] = React.useState(1)
  const [submissionsTotalPages, setSubmissionsTotalPages] = React.useState(1)
  const [isLoadingSubmissions, setIsLoadingSubmissions] = React.useState(false)

  // Fetch submissions when dialog opens or page changes
  React.useEffect(() => {
    if (!viewSubmissionsActivityId) return
    let active = true

    async function load() {
      setIsLoadingSubmissions(true)
      const res = await getSubmissionsAction({ 
        activityId: viewSubmissionsActivityId || undefined,
        page: submissionsPage, 
        pageSize: 15
      })
      if (active) {
        if (res.success && res.data) {
          setSubmissionsData((res.data as any).data)
          setSubmissionsTotalPages((res.data as any).totalPages)
        } else {
          toast.error((res as any).error || 'Failed to load submissions')
        }
        setIsLoadingSubmissions(false)
      }
    }
    
    load()
    return () => { active = false }
  }, [viewSubmissionsActivityId, submissionsPage])
  // Upload Roster state
  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [parsedIds, setParsedIds] = React.useState<string[]>([])
  const [isUploading, setIsUploading] = React.useState(false)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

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
    if (parsedIds.length === 0) return
    setIsUploading(true)
    const res = await uploadRosterAction({ sectionId: section.id, studentIds: parsedIds })
    if (res.success) {
      toast.success(`${(res.data as any).inserted} IDs added to roster.`)
      setUploadOpen(false)
      setParsedIds([])
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to upload roster.')
    }
    setIsUploading(false)
  }

  function formatLocalDate(dateStr: string) {
    const d = new Date(dateStr)
    const tzoffset = d.getTimezoneOffset() * 60000
    return new Date(d.getTime() - tzoffset).toISOString().slice(0, 16)
  }

  function openScheduleDialog(activity: any) {
    setScheduleActivityId(activity.id)
    setScheduleIsActive(activity.isActive)
    setScheduleOpenMode(activity.openMode || 'manual')
    setScheduledOpenAt(activity.scheduledOpenAt ? formatLocalDate(activity.scheduledOpenAt) : '')
    setScheduledCloseAt(activity.scheduledCloseAt ? formatLocalDate(activity.scheduledCloseAt) : '')
    setLatePenalty(activity.latePenalty || 0)
    setEnableAntiCheatDeduction(activity.enableAntiCheatDeduction || false)
    setViolationThreshold(activity.violationThreshold ?? 3)
    setDeductionPerViolation(activity.deductionPerViolation ?? 1.0)
    setMaxAntiCheatDeduction(activity.maxAntiCheatDeduction ?? '')
  }

  async function handleSaveSchedule() {
    if (!scheduleActivityId) return
    setIsProcessing(true)
    const res = await updateSectionActivityScheduleAction({
      activityId: scheduleActivityId,
      isActive: scheduleIsActive,
      openMode: (scheduledOpenAt || scheduledCloseAt) ? 'auto' : 'manual',
      scheduledOpenAt: scheduledOpenAt || null,
      scheduledCloseAt: scheduledCloseAt || null,
      latePenalty: latePenalty,
      enableAntiCheatDeduction,
      violationThreshold,
      deductionPerViolation,
      maxAntiCheatDeduction: maxAntiCheatDeduction === '' ? null : Number(maxAntiCheatDeduction)
    })
    if (res.success) {
      toast.success('Settings updated')
      setScheduleActivityId(null)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to update settings')
    }
    setIsProcessing(false)
  }

  async function handleRemove(uid: string) {
    if (!window.confirm('Remove this student from the section?')) return
    setIsProcessing(true)
    const res = await removeStudentFromSectionAction({ sectionId: section.id, studentId: uid })
    if (res.success) {
      toast.success('Student removed.')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to remove')
    }
    setIsProcessing(false)
  }

  async function handleApprove(pendingId: string) {
    setIsProcessing(true)
    const res = await approveStudentAction({ pendingId, sectionId: section.id })
    if (res.success) {
      toast.success('Student approved and registered.')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to approve')
    }
    setIsProcessing(false)
  }

  async function handleReject(pendingId: string) {
    if (!window.confirm('Reject this registration?')) return
    setIsProcessing(true)
    const res = await rejectStudentAction({ pendingId })
    if (res.success) {
      toast.success('Registration rejected.')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to reject')
    }
    setIsProcessing(false)
  }

  async function handleRemoveActivity(activityId: string) {
    setIsProcessing(true)
    const res = await removeDeployedTemplateAction({ activityId })
    if (res.success) {
      toast.success('Deployment removed.')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to remove')
    }
    setIsProcessing(false)
  }

  async function handleAddResource(e: React.FormEvent) {
    e.preventDefault()
    setIsProcessing(true)
    const res = await createResourceAction({
      sectionId: section.id,
      title: resourceTitle,
      description: resourceDesc,
      url: resourceUrl
    })
    if (res.success) {
      toast.success('Resource added!')
      setResourceTitle('')
      setResourceDesc('')
      setResourceUrl('')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to add resource')
    }
    setIsProcessing(false)
  }

  async function handleDeleteResource(resourceId: string) {
    if (!window.confirm('Delete this resource?')) return
    setIsProcessing(true)
    const res = await deleteResourceAction({ resourceId })
    if (res.success) {
      toast.success('Resource deleted')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to delete')
    }
    setIsProcessing(false)
  }

  return (
    <div className="flex flex-col gap-6 -mx-6 -mt-6">
      {/* Bleeding Header Banner */}
      <div className="relative overflow-hidden border-b border-border/50 bg-gradient-to-r from-green-50/50 via-white to-transparent px-6 py-6 dark:from-green-950/10 dark:via-zinc-900/50 dark:to-transparent">
        <div className="relative z-10 flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-green-700 dark:text-green-400">Class Section</span>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{section.name}</h1>
          <p className="text-sm text-muted-foreground">{section.course.title}</p>
        </div>
        {/* Subtle decorative background light/blur */}
        <div className="absolute top-0 right-0 -mr-6 -mt-6 size-32 rounded-full bg-green-200/20 blur-2xl dark:bg-green-800/10" />
      </div>

      <div className="px-6 flex flex-col gap-6">
        <Tabs defaultValue="resources" className="w-full">
          {/* Segmented Tabs List with Semantic Divider */}
          <TabsList className="mb-6 inline-flex w-fit items-center justify-center rounded-xl p-[4px] bg-muted/60 border border-border/40 gap-1">
            <TabsTrigger 
              value="resources" 
              className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-4 py-1 text-sm font-medium transition-all"
            >
              Resources
            </TabsTrigger>
            <TabsTrigger 
              value="overview" 
              className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-4 py-1 text-sm font-medium transition-all"
            >
              Roster
            </TabsTrigger>
            <TabsTrigger 
              value="pending" 
              className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-4 py-1 text-sm font-medium transition-all"
            >
              Pending 
              {pendingRegistrations.length > 0 && (
                <Badge variant="secondary" className="ml-2 bg-red-100 text-red-800 hover:bg-red-100/80">{pendingRegistrations.length}</Badge>
              )}
            </TabsTrigger>
            
            <div className="h-4 w-px bg-border/80 mx-2 self-center" />
            
            <TabsTrigger 
              value="classwork" 
              className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-4 py-1 text-sm font-medium transition-all"
            >
              Classwork
            </TabsTrigger>
            <TabsTrigger 
              value="attendance" 
              className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-4 py-1 text-sm font-medium transition-all"
            >
              Attendance / Live Session
            </TabsTrigger>
            <TabsTrigger 
              value="gradebook" 
              className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-4 py-1 text-sm font-medium transition-all"
            >
              Gradebook
            </TabsTrigger>
          </TabsList>

          <TabsContent value="resources" className="mt-0 outline-none">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-xl font-semibold tracking-tight">Class Resources</h3>
                </div>
                {resources.length === 0 ? (
                  <div className="border border-dashed rounded-xl p-12 text-center text-muted-foreground bg-muted/20">
                    No resources or announcements posted yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {resources.map(resource => (
                      <div key={resource.id} className="border bg-card rounded-xl p-4 flex gap-4 hover:shadow-sm transition-all group">
                        <div className="mt-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 p-2 rounded-lg h-fit">
                          <FileTextIcon className="size-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <h4 className="font-semibold text-base break-words"><a href={resource.url} target="_blank" rel="noreferrer" className="hover:underline">{resource.title}</a></h4>
                              {resource.description && (
                                <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{resource.description}</p>
                              )}
                              <a href={resource.url} target="_blank" rel="noreferrer" className="text-sm text-blue-600 dark:text-blue-400 hover:underline mt-2 inline-block truncate max-w-[300px] sm:max-w-[400px]">
                                {resource.url}
                              </a>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-muted-foreground hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                              onClick={() => handleDeleteResource(resource.id)}
                            >
                              <TrashIcon className="size-4" />
                            </Button>
                          </div>
                          <div className="text-xs text-muted-foreground mt-3 pt-3 border-t">
                            Posted on {new Date(resource.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="lg:col-span-1">
                <div className="border bg-muted/10 rounded-xl p-5 sticky top-24">
                  <h4 className="font-semibold mb-4">Post New Resource</h4>
                  <form onSubmit={handleAddResource} className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-1 block">Title</label>
                      <Input 
                        placeholder="e.g. Syllabus, Reading Material..." 
                        value={resourceTitle} 
                        onChange={e => setResourceTitle(e.target.value)} 
                        required 
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Link URL</label>
                      <Input 
                        type="url"
                        placeholder="https://docs.google.com/..." 
                        value={resourceUrl} 
                        onChange={e => setResourceUrl(e.target.value)} 
                        required 
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Description (Optional)</label>
                      <textarea 
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 min-h-[80px]"
                        placeholder="Add some context..."
                        value={resourceDesc}
                        onChange={e => setResourceDesc(e.target.value)}
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isProcessing}>
                      {isProcessing ? 'Posting...' : 'Post Resource'}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="overview" className="mt-0 outline-none">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold leading-none tracking-tight">Registered Students</h3>
              <p className="text-sm text-muted-foreground mt-1.5">Manage the active roster for this section.</p>
            </div>
            <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
              <DialogTrigger
                render={
                  <Button size="sm">
                    <UploadIcon className="size-4 mr-2" />
                    Upload Roster
                  </Button>
                }
              />
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload Student Roster</DialogTitle>
                  <DialogDescription>
                    Upload a CSV file with one Student ID per row. IDs will be securely saved to this section's roster.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-4 py-2">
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
                  <Button disabled={parsedIds.length === 0 || isUploading} onClick={handleUploadRoster}>
                    {isUploading ? 'Uploading...' : 'Upload Roster'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="p-0">
              {section.rosteredIds.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No students in roster.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="text-left px-6 py-3 font-medium">Student ID</th>
                      <th className="text-left px-6 py-3 font-medium">Name</th>
                      <th className="text-left px-6 py-3 font-medium">Status</th>
                      <th className="text-right px-6 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const sortedIds = [...section.rosteredIds].sort((a, b) => {
                        const regA = section.registeredStudents.find((s: any) => s.universityId === a)
                        const regB = section.registeredStudents.find((s: any) => s.universityId === b)
                        const nameA = regA?.name || 'zzzzz'
                        const nameB = regB?.name || 'zzzzz'
                        return nameA.localeCompare(nameB)
                      })

                      return sortedIds.map(uid => {
                        const reg = section.registeredStudents.find((s: any) => s.universityId === uid)
                        return (
                          <tr key={uid} className="border-t">
                            <td className="px-6 py-3">{uid}</td>
                            <td className="px-6 py-3">{reg ? reg.name : <span className="italic text-muted-foreground">N/A</span>}</td>
                            <td className="px-6 py-3">
                              {reg ? <Badge className="bg-green-100 text-green-800 hover:bg-green-200 border-green-200 shadow-none">Registered</Badge> : <Badge variant="outline">Pending / Not Registered</Badge>}
                            </td>
                            <td className="px-6 py-3 text-right">
                              <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600" onClick={() => handleRemove(uid)} disabled={isProcessing}>
                                <TrashIcon className="size-4" />
                              </Button>
                            </td>
                          </tr>
                        )
                      })
                    })()}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="pending" className="space-y-6">
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6 border-b">
              <h3 className="font-semibold leading-none tracking-tight">Pending Approvals</h3>
              <p className="text-sm text-muted-foreground">Review students who registered but were not found in the uploaded roster.</p>
            </div>
            <div className="p-0">
              {pendingRegistrations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No pending registrations.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="text-left px-6 py-3 font-medium">University ID</th>
                      <th className="text-left px-6 py-3 font-medium">Full Name</th>
                      <th className="text-right px-6 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingRegistrations.map((p) => (
                      <tr key={p.id} className="border-t">
                        <td className="px-6 py-3">{p.universityId}</td>
                        <td className="px-6 py-3">{p.name}</td>
                        <td className="px-6 py-3 text-right space-x-2">
                          <Button variant="outline" size="sm" className="text-green-600 hover:text-green-700" onClick={() => handleApprove(p.id)} disabled={isProcessing}>
                            <CheckIcon className="size-4 mr-1" /> Approve
                          </Button>
                          <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700" onClick={() => handleReject(p.id)} disabled={isProcessing}>
                            <XIcon className="size-4 mr-1" /> Reject
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="classwork" className="space-y-6">
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold text-lg">Classwork & Quizzes</h3>
            <div className="flex gap-2">
              <select 
                className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                id="template-select"
              >
                <option value="">Select a template...</option>
                {availableTemplates.map(t => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
              <select 
                id="period-select"
                className="w-32 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="MIDTERM">Midterm</option>
                <option value="FINAL">Final</option>
              </select>
              <select 
                id="column-select"
                className="flex-1 min-w-[200px] h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Map to Gradebook </option>
                {gradebookColumns.map(col => (
                  <option key={col.id} value={col.id}>{col.name} ({col.period})</option>
                ))}
              </select>
              <Button 
                onClick={async () => {
                  const select = document.getElementById('template-select') as HTMLSelectElement;
                  const colSelect = document.getElementById('column-select') as HTMLSelectElement;
                  const periodSelect = document.getElementById('period-select') as HTMLSelectElement;
                  if (!select.value) return;
                  setIsProcessing(true);
                  const res = await deployTemplateAction({ 
                    sectionId: section.id, 
                    templateId: select.value, 
                    gradebookColumnId: colSelect.value || null,
                    period: (periodSelect.value as 'MIDTERM' | 'FINAL') || 'MIDTERM'
                  });
                  if (res.success) {
                    toast.success('Template deployed!');
                    select.value = '';
                    colSelect.value = '';
                    router.refresh();
                  } else {
                    toast.error(res.error || 'Failed to deploy');
                  }
                  setIsProcessing(false);
                }}
                disabled={isProcessing}
              >
                Deploy
              </Button>
            </div>
          </div>
          
          {deployedActivities.length === 0 ? (
           <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-8 text-center">
             <FileTextIcon className="size-12 mx-auto text-muted-foreground mb-4 opacity-20" />
             <h3 className="text-lg font-semibold">No Classwork Yet</h3>
             <p className="text-muted-foreground">Select a Quiz Template from the dropdown and click Deploy.</p>
           </div>
          ) : (
            <div className="space-y-4">
              {deployedActivities.map((activity) => (
                <div key={activity.id} className="rounded-lg border bg-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-lg">{activity.template.title}</h4>
                      {activity.isActive ? (
                        <Badge className="bg-green-600">Open</Badge>
                      ) : activity.openMode === 'auto' && activity.scheduledOpenAt && new Date(activity.scheduledOpenAt) > new Date() ? (
                        <Badge variant="outline" className="text-blue-600 border-blue-600">Scheduled</Badge>
                      ) : (
                        <Badge variant="secondary">Closed</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">Deployed: {new Date(activity.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-center pr-2">
                      <span className="block text-2xl font-bold">{activity._count.submissions}</span>
                      <span className="text-xs text-muted-foreground uppercase">Submissions</span>
                    </div>
                    <Button variant="outline" onClick={() => openScheduleDialog(activity)}>Schedule</Button>
                    <Button variant="outline" onClick={() => setViewSubmissionsActivityId(activity.id)}>View Submissions</Button>
                    <Button 
                      variant="destructive" 
                      size="icon"
                      onClick={() => setDeletingActivityId(activity.id)}
                      disabled={isProcessing}
                      title="Remove Deployment"
                    >
                      <TrashIcon className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="attendance" className="space-y-6">
          <AttendanceManager
            sectionId={section.id}
            sectionName={section.name}
            courseTitle={section.course.title}
          />
        </TabsContent>

        <TabsContent value="gradebook" className="space-y-6">
          <GradebookManager
            sectionId={section.id}
            students={section.registeredStudents}
            initialSettings={gradebookSettings}
            initialRecords={gradebookRecords}
            sessions={sessions}
            submissions={submissions}
            deployedActivities={deployedActivities}
            initialColumns={gradebookColumns}
            initialScores={gradebookScores}
          />
        </TabsContent>

      </Tabs>

      {/* Schedule Activity Dialog */}
      <Dialog 
        open={scheduleActivityId !== null} 
        onOpenChange={(open) => {
          if (!open) setScheduleActivityId(null)
        }}
      >
        <DialogContent className="sm:max-w-[750px]">
          <DialogHeader>
            <DialogTitle>Quiz Scheduling & Settings</DialogTitle>
            <DialogDescription>
              Configure availability schedule, late penalties, and anti-cheat point deduction rules.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
            {/* Left Column: Schedule & Availability */}
            <div className="space-y-4">
              <h4 className="text-xs uppercase font-bold text-muted-foreground tracking-wider border-b pb-1">Availability & Schedule</h4>
              
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Status</label>
                <div className="flex items-center gap-2">
                  <Button 
                    variant={scheduleIsActive ? "default" : "outline"} 
                    size="sm" 
                    type="button"
                    onClick={() => setScheduleIsActive(true)}
                    className={scheduleIsActive ? "bg-green-600 hover:bg-green-700" : ""}
                  >
                    Open / Reopen
                  </Button>
                  <Button 
                    variant={!scheduleIsActive ? "default" : "outline"} 
                    size="sm"
                    type="button"
                    onClick={() => setScheduleIsActive(false)}
                  >
                    Closed
                  </Button>
                </div>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Scheduled Open At (Optional)</label>
                <DateTimeInput 
                  value={scheduledOpenAt}
                  onChange={setScheduledOpenAt}
                />
                <p className="text-[10px] text-muted-foreground">Students will see when it opens, but won't be able to start until this time.</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Scheduled Close At (Optional)</label>
                <DateTimeInput 
                  value={scheduledCloseAt}
                  onChange={setScheduledCloseAt}
                />
                <p className="text-[10px] text-muted-foreground">Students will be locked out after this time passes.</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Late Penalty (%)</label>
                <div className="flex items-center gap-2">
                  <Input 
                    type="number" 
                    className="w-24"
                    value={latePenalty}
                    onChange={e => setLatePenalty(parseFloat(e.target.value) || 0)}
                    min={0} max={100}
                  />
                  <span className="text-sm text-muted-foreground">% reduction</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed mt-1">
                  Students taking this quiz after reopening will have their final score reduced by this percentage.
                </p>
              </div>
            </div>

            {/* Right Column: Anti-Cheat Controls */}
            <div className="space-y-4 border-t md:border-t-0 md:border-l md:pl-6 pt-4 md:pt-0">
              <h4 className="text-xs uppercase font-bold text-muted-foreground tracking-wider border-b pb-1">Security & Point Deductions</h4>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-1.5 text-foreground">
                    <ShieldAlertIcon className="size-4 text-indigo-600" />
                    Anti-Cheat Deductions
                  </h4>
                  <p className="text-[11px] text-muted-foreground">Deduct points on focus loss/exits.</p>
                </div>
                <Button
                  variant={enableAntiCheatDeduction ? "default" : "outline"}
                  size="sm"
                  type="button"
                  onClick={() => setEnableAntiCheatDeduction(!enableAntiCheatDeduction)}
                  className={enableAntiCheatDeduction ? "bg-indigo-600 hover:bg-indigo-700 text-white" : ""}
                >
                  {enableAntiCheatDeduction ? "Enabled" : "Disabled"}
                </Button>
              </div>

              {enableAntiCheatDeduction ? (
                <div className="bg-muted/40 p-3.5 rounded-lg border space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-medium text-foreground block mb-1">Grace Exits</label>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={violationThreshold}
                        onChange={e => setViolationThreshold(parseInt(e.target.value) || 1)}
                        className="h-8 text-xs bg-background"
                      />
                      <span className="text-[10px] text-muted-foreground">Penalty starts at exit #{violationThreshold}</span>
                    </div>

                    <div>
                      <label className="font-medium text-foreground block mb-1">Deduction / Exit</label>
                      <Input
                        type="number"
                        step="0.5"
                        min={0}
                        max={50}
                        value={deductionPerViolation}
                        onChange={e => setDeductionPerViolation(parseFloat(e.target.value) || 0)}
                        className="h-8 text-xs bg-background"
                      />
                      <span className="text-[10px] text-muted-foreground">Pts per violation</span>
                    </div>
                  </div>

                  <div>
                    <label className="font-medium text-foreground block mb-1">Max Penalty Cap (Optional)</label>
                    <Input
                      type="number"
                      placeholder="No limit"
                      min={0}
                      max={100}
                      value={maxAntiCheatDeduction}
                      onChange={e => setMaxAntiCheatDeduction(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      className="h-8 text-xs bg-background"
                    />
                    <span className="text-[10px] text-muted-foreground">Maximum total points that can be deducted</span>
                  </div>

                  <div className="bg-indigo-50 dark:bg-indigo-950/30 p-2.5 rounded border border-indigo-200 dark:border-indigo-900/50 text-[11px] text-indigo-900 dark:text-indigo-300 leading-relaxed">
                    💡 <strong>Preview:</strong> Exits 1–{violationThreshold - 1} are free warnings. Exit #{violationThreshold} deducts {deductionPerViolation} pt(s).
                  </div>
                </div>
              ) : (
                <div className="bg-muted/20 border border-dashed rounded-lg p-6 text-center text-xs text-muted-foreground">
                  Anti-cheat point deduction is currently disabled for this quiz. Students will still be warned, but no points will be automatically deducted.
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleActivityId(null)}>Cancel</Button>
            <Button onClick={handleSaveSchedule} disabled={isProcessing}>
              {isProcessing ? 'Saving...' : 'Save Settings'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Deployment Confirmation Dialog */}
      <Dialog 
        open={deletingActivityId !== null} 
        onOpenChange={(open) => {
          if (!open) setDeletingActivityId(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Deployed Quiz?</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this deployed quiz? This will delete the assignment and all student submissions for it. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingActivityId(null)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => {
                if (deletingActivityId) {
                  handleRemoveActivity(deletingActivityId)
                  setDeletingActivityId(null)
                }
              }}
              disabled={isProcessing}
            >
              {isProcessing ? 'Removing...' : 'Yes, Remove'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Submissions Dialog */}
      <Dialog 
        open={viewSubmissionsActivityId !== null} 
        onOpenChange={(open) => {
          if (!open) setViewSubmissionsActivityId(null)
        }}
      >
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Student Submissions</DialogTitle>
            <DialogDescription>
              Review all student scores and warnings for this deployment.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-auto py-4">
            {isLoadingSubmissions ? (
              <p className="text-muted-foreground text-center py-8">Loading submissions...</p>
            ) : (
              <>
                <SubmissionsTable submissions={submissionsData} />
                
                {submissionsTotalPages > 1 && (
                  <div className="pt-4">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious 
                            onClick={() => { if (submissionsPage > 1) setSubmissionsPage(submissionsPage - 1) }}
                            className={submissionsPage <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                        <PaginationItem>
                          <span className="text-sm font-medium px-4">Page {submissionsPage} of {submissionsTotalPages}</span>
                        </PaginationItem>
                        <PaginationItem>
                          <PaginationNext 
                            onClick={() => { if (submissionsPage < submissionsTotalPages) setSubmissionsPage(submissionsPage + 1) }}
                            className={submissionsPage >= submissionsTotalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  )
}
