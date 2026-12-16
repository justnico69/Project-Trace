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
import { UploadIcon, TrashIcon, CheckIcon, XIcon, FileTextIcon, ClockIcon, AlertTriangleIcon, ShieldAlertIcon, ClipboardCopyIcon, CopyCheckIcon, ArrowLeftIcon, RefreshCwIcon } from 'lucide-react'
import { uploadRosterAction, removeStudentFromSectionAction, approveStudentAction, rejectStudentAction, createResourceAction, deleteResourceAction } from '@/app/actions/instructor'
import {
  deployTemplateAction,
  removeDeployedTemplateAction,
  updateSectionActivityPeriodAction,
  updateSectionActivityScheduleAction,
} from '@/app/actions/templates'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { AttendanceManager } from '@/components/attendance-manager'
import { GradebookManager } from '@/components/gradebook-manager'
import { SubmissionsTable } from '@/components/submissions-table'
import { SubmissionDetailModal } from '@/components/submission-detail-modal'
import { getSubmissionsAction, getActivityScoresForCopyAction } from '@/app/actions/instructor'
import { usePolling } from '@/lib/hooks/usePolling'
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
          aria-label="Clear Date and Time"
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
  gradebookColumns: Array<{ id: string; name: string; period: string }>
  resources: any[]
}

export function SectionDashboard({ 
  section, 
  pendingRegistrations, 
  availableTemplates, 
  deployedActivities,
  gradebookSettings,
  gradebookRecords,
  gradebookColumns,
  resources
}: SectionDashboardProps) {
  const router = useRouter()
  const [isProcessing, setIsProcessing] = React.useState(false)
  const [deletingActivityId, setDeletingActivityId] = React.useState<string | null>(null)
  const [removingStudent, setRemovingStudent] = React.useState<{ studentId: string; name: string } | null>(null)
  
  const [scheduleActivityId, setScheduleActivityId] = React.useState<string | null>(null)
  const [periodActivityId, setPeriodActivityId] = React.useState<string | null>(null)
  const [selectedActivityPeriod, setSelectedActivityPeriod] = React.useState<'MIDTERM' | 'FINAL'>('MIDTERM')
  const [selectedActivityColumnId, setSelectedActivityColumnId] = React.useState('')
  const [scheduleIsActive, setScheduleIsActive] = React.useState(false)
  const [scheduleOpenMode, setScheduleOpenMode] = React.useState('manual')
  const [scheduledOpenAt, setScheduledOpenAt] = React.useState('')
  const [scheduledCloseAt, setScheduledCloseAt] = React.useState('')
  const [latePenalty, setLatePenalty] = React.useState(0)
  const [isFeedbackPublished, setIsFeedbackPublished] = React.useState(false)
  
  const currentSchedulingActivity = React.useMemo(() => {
    return deployedActivities.find((a: any) => a.id === scheduleActivityId)
  }, [deployedActivities, scheduleActivityId])
  const currentPeriodActivity = React.useMemo(() => {
    return deployedActivities.find((activity: any) => activity.id === periodActivityId)
  }, [deployedActivities, periodActivityId])

  const scheduleActivityStats = React.useMemo(() => {
    if (!currentSchedulingActivity?.template?.questions) {
      return { questionCount: 0, totalMaxScore: 0 }
    }
    try {
      const q = typeof currentSchedulingActivity.template.questions === 'string'
        ? JSON.parse(currentSchedulingActivity.template.questions)
        : currentSchedulingActivity.template.questions
      if (Array.isArray(q)) {
        const totalMaxScore = q.reduce((acc: number, item: any) => acc + (typeof item?.maxScore === 'number' ? item.maxScore : 1), 0)
        return { questionCount: q.length, totalMaxScore }
      }
    } catch (e) {}
    return { questionCount: 0, totalMaxScore: 0 }
  }, [currentSchedulingActivity])

  const [viewSubmissionsActivityId, setViewSubmissionsActivityId] = React.useState<string | null>(null)
  const [viewingSubmissionId, setViewingSubmissionId] = React.useState<string | null>(null)
  const viewedSubmissionsActivity = deployedActivities.find(
    (activity: any) => activity.id === viewSubmissionsActivityId
  )
  const viewedSubmissionsActivityTitle =
    viewedSubmissionsActivity?.template?.title || viewedSubmissionsActivity?.title || 'Selected activity'
  
  // Resource state
  const [resourceTitle, setResourceTitle] = React.useState('')
  const [resourceDesc, setResourceDesc] = React.useState('')
  const [resourceUrl, setResourceUrl] = React.useState('')
  
  // Submissions state
  const [submissionsData, setSubmissionsData] = React.useState<any[]>([])
  const [submissionsPage, setSubmissionsPage] = React.useState(1)
  const [submissionsTotalPages, setSubmissionsTotalPages] = React.useState(1)
  const [isLoadingSubmissions, setIsLoadingSubmissions] = React.useState(false)
  const [isRefreshingSubmissions, setIsRefreshingSubmissions] = React.useState(false)
  const [isCopyingScores, setIsCopyingScores] = React.useState(false)
  const [copiedScores, setCopiedScores] = React.useState(false)

  const fetchSubmissions = React.useCallback(async (silent = false) => {
    if (!viewSubmissionsActivityId) return
    if (!silent) setIsLoadingSubmissions(true)
    else setIsRefreshingSubmissions(true)
    try {
      const res = await getSubmissionsAction({ 
        activityId: viewSubmissionsActivityId || undefined,
        page: submissionsPage, 
        pageSize: 50
      })
      if (res.success && res.data) {
        setSubmissionsData((res.data as any).data)
        setSubmissionsTotalPages((res.data as any).totalPages)
      } else {
        if (!silent) toast.error((res as any).error || 'Failed to load submissions')
      }
    } catch {
      if (!silent) toast.error('Failed to load submissions')
    } finally {
      if (!silent) setIsLoadingSubmissions(false)
      else setIsRefreshingSubmissions(false)
    }
  }, [viewSubmissionsActivityId, submissionsPage])

  const handleManualRefreshSubmissions = React.useCallback(() => {
    fetchSubmissions(false)
  }, [fetchSubmissions])

  const handleScoreUpdated = React.useCallback((submissionId: string, earnedPoints: number, scorePercent: number) => {
    setSubmissionsData(prev => {
      const target = prev.find(s => s.id === submissionId)
      const targetGroupId = target?.groupId
      return prev.map(s => {
        if (s.id === submissionId || (targetGroupId && s.groupId === targetGroupId)) {
          return { ...s, score: scorePercent, pointsEarned: earnedPoints }
        }
        return s
      })
    })
  }, [])

  // Fetch submissions when dialog opens or page changes
  React.useEffect(() => {
    fetchSubmissions(false)
  }, [fetchSubmissions])

  // Live poll submissions every 15s silently while the submissions dialog is open
  usePolling(() => {
    fetchSubmissions(true)
  }, 15000, viewSubmissionsActivityId !== null)
  // Upload Roster state
  interface ParsedStudentEntry {
    studentId: string
    name?: string
    program?: string
    level?: string
    email?: string
    contact?: string
    gender?: string
  }

  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [parsedStudents, setParsedStudents] = React.useState<ParsedStudentEntry[]>([])
  const [isUploading, setIsUploading] = React.useState(false)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    Papa.parse(file, {
      header: false,
      skipEmptyLines: true,
      complete(results) {
        const rows = results.data as string[][]
        
        let headerRowIndex = -1
        let idColIndex = -1
        let nameColIndex = -1
        let programColIndex = -1
        let levelColIndex = -1
        let emailColIndex = -1
        let contactColIndex = -1
        let genderColIndex = -1

        // 1. Scan rows to find the header row containing "Student No"
        for (let i = 0; i < Math.min(40, rows.length); i++) {
          const row = rows[i]
          const studentNoIdx = row.findIndex(cell => {
            const clean = String(cell).toLowerCase().replace(/[^a-z0-9]/g, '')
            return clean === 'studentno' || clean === 'studentid' || clean === 'idnumber'
          })

          if (studentNoIdx !== -1) {
            headerRowIndex = i
            idColIndex = studentNoIdx

            // Find other column indices on the same header row
            row.forEach((cell, colIdx) => {
              const clean = String(cell).toLowerCase().replace(/[^a-z0-9]/g, '')
              if (clean === 'fullname' || clean === 'name' || clean === 'studentname') {
                nameColIndex = colIdx
              } else if (clean === 'program' || clean === 'course') {
                programColIndex = colIdx
              } else if (clean === 'level' || clean === 'yearlevel' || clean === 'year') {
                levelColIndex = colIdx
              } else if (clean === 'email' || clean === 'emailaddress') {
                emailColIndex = colIdx
              } else if (clean === 'contact' || clean === 'contactno' || clean === 'phone' || clean === 'mobileno') {
                contactColIndex = colIdx
              } else if (clean === 'gender' || clean === 'sex') {
                genderColIndex = colIdx
              }
            })
            break
          }
        }

        // If no header found, default idColIndex to 0
        if (idColIndex === -1) {
          idColIndex = 0
        }

        const startIdx = headerRowIndex !== -1 ? headerRowIndex + 1 : 0
        let currentGender = ''
        const students: ParsedStudentEntry[] = []

        for (let r = startIdx; r < rows.length; r++) {
          const row = rows[r]
          if (!row || row.length === 0) continue

          // Check if this row is a standalone gender indicator like "M" or "F"
          const nonEmpties = row.map(c => String(c).trim()).filter(Boolean)
          if (nonEmpties.length === 1 && (nonEmpties[0] === 'M' || nonEmpties[0] === 'F' || nonEmpties[0].toLowerCase() === 'male' || nonEmpties[0].toLowerCase() === 'female')) {
            currentGender = nonEmpties[0].toUpperCase()
            continue
          }

          const rawId = String(row[idColIndex] || '').trim()
          
          // Check if valid student ID (at least 4 chars, alphanumeric/dashes, not header or summary row)
          const isValidId = 
            rawId.length >= 4 && 
            /^[A-Za-z0-9-]+$/.test(rawId) && 
            !rawId.toLowerCase().includes('student') &&
            !rawId.toLowerCase().includes('total') &&
            !rawId.toLowerCase().includes('date') &&
            !rawId.toLowerCase().includes('page')

          if (isValidId) {
            const rawName = nameColIndex !== -1 ? String(row[nameColIndex] || '').trim() : ''
            const rawProgram = programColIndex !== -1 ? String(row[programColIndex] || '').trim() : ''
            const rawLevel = levelColIndex !== -1 ? String(row[levelColIndex] || '').trim() : ''
            const rawEmail = emailColIndex !== -1 ? String(row[emailColIndex] || '').trim() : ''
            const rawContact = contactColIndex !== -1 ? String(row[contactColIndex] || '').trim() : ''
            const rawGender = genderColIndex !== -1 ? String(row[genderColIndex] || '').trim() : currentGender

            students.push({
              studentId: rawId,
              name: rawName || undefined,
              program: rawProgram || undefined,
              level: rawLevel || undefined,
              email: rawEmail || undefined,
              contact: rawContact || undefined,
              gender: rawGender || undefined,
            })
          } else {
            // Fallback: Check if the entire line is a raw copied string from a PDF
            // e.g. "2022305894 FLORES, John Vincent R BSCS 8/12/26 2:55 PM 4th Yr. M flores.johnvincent.ranara@gm ail.com (+63) 955 087-1726"
            const fullLine = row.join(' ').trim()
            const progMatch = fullLine.match(/\b(CITC-BSIT|BSIT|BSCS|BSIS|BSCE|BSEE|BSME|BSEMC|BSHM|BSTM|BSA|BSCpE|BSEd|BSED|BS[A-Za-z]+)\b/i)
            
            if (progMatch && progMatch.index !== undefined) {
              const progIdx = progMatch.index
              const program = progMatch[0]
              const beforeProg = fullLine.slice(0, progIdx).trim()
              const afterProg = fullLine.slice(progIdx + program.length).trim()
              
              const idMatch = beforeProg.match(/^(\d{4,12}|[A-Za-z0-9-]+)\s+(.*)$/)
              if (idMatch) {
                const studentId = idMatch[1].trim()
                const name = idMatch[2].trim()
                const genderMatch = afterProg.match(/\b([MF]|Male|Female)\b/i)
                const gender = genderMatch ? genderMatch[1].toUpperCase()[0] : undefined
                const levelMatch = afterProg.match(/(\d+(?:st|nd|rd|th)?\s*(?:Yr\.?|Year))/i)
                const level = levelMatch ? levelMatch[1].trim() : undefined
                const emailRaw = afterProg.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9\s.-]+\.[a-zA-Z]{2,})/)
                const email = emailRaw ? emailRaw[1].replace(/\s+/g, '').trim() : undefined
                const contactMatch = afterProg.match(/(\(?\+?63\)?\s*9[0-9\s-]{8,15}|\b09[0-9\s-]{8,12}\b)/)
                const contact = contactMatch ? contactMatch[0].trim() : undefined

                students.push({
                  studentId,
                  name: name || undefined,
                  program,
                  level,
                  gender,
                  email,
                  contact,
                })
              }
            }
          }
        }

        // Deduplicate by studentId
        const uniqueStudentsMap = new Map<string, ParsedStudentEntry>()
        for (const s of students) {
          if (!uniqueStudentsMap.has(s.studentId)) {
            uniqueStudentsMap.set(s.studentId, s)
          }
        }

        const finalStudents = Array.from(uniqueStudentsMap.values())
        setParsedStudents(finalStudents)
        if (finalStudents.length > 0) {
          toast.info(`Parsed ${finalStudents.length} student records from CSV.`)
        } else {
          toast.warning('No valid student records found in CSV.')
        }
      },
      error() {
        toast.error('Failed to parse CSV file.')
      },
    })
  }

  async function handleUploadRoster() {
    if (parsedStudents.length === 0) return
    setIsUploading(true)
    try {
      const res = await uploadRosterAction({ sectionId: section.id, students: parsedStudents })
      if (res.success) {
        const data = res.data as any
        toast.success(`${data.inserted} students enrolled in roster (${data.accountsCreated} accounts provisioned).`)
        setUploadOpen(false)
        setParsedStudents([])
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to upload roster.')
      }
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while uploading the roster.')
    } finally {
      setIsUploading(false)
    }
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
    setIsFeedbackPublished(activity.isFeedbackPublished || false)
  }

  function openActivityPeriodDialog(activity: {
    id: string
    period: string
    gradebookColumnId?: string | null
  }) {
    const period = activity.period === 'FINAL' ? 'FINAL' : 'MIDTERM'
    const mappedColumn = gradebookColumns.find((column) => column.id === activity.gradebookColumnId)
    setPeriodActivityId(activity.id)
    setSelectedActivityPeriod(period)
    setSelectedActivityColumnId(
      mappedColumn?.period.toUpperCase() === period ? mappedColumn.id : ''
    )
  }

  function handleActivityPeriodChange(value: 'MIDTERM' | 'FINAL') {
    setSelectedActivityPeriod(value)
    const selectedColumn = gradebookColumns.find((column) => column.id === selectedActivityColumnId)
    if (selectedColumn && selectedColumn.period.toUpperCase() !== value) {
      setSelectedActivityColumnId('')
    }
  }

  async function handleSaveActivityPeriod() {
    if (!periodActivityId) return

    setIsProcessing(true)
    try {
      const result = await updateSectionActivityPeriodAction({
        activityId: periodActivityId,
        period: selectedActivityPeriod,
        gradebookColumnId: selectedActivityColumnId || null,
      })
      if (!result.success) {
        toast.error(result.error || 'Failed to update activity period.')
        return
      }

      toast.success('Activity period updated.')
      setPeriodActivityId(null)
      router.refresh()
    } catch {
      toast.error('An error occurred while updating the activity period.')
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleSaveSchedule() {
    if (!scheduleActivityId) return
    setIsProcessing(true)
    try {
      const res = await updateSectionActivityScheduleAction({
        activityId: scheduleActivityId,
        isActive: scheduleIsActive,
        openMode: (scheduledOpenAt || scheduledCloseAt) ? 'auto' : 'manual',
        scheduledOpenAt: scheduledOpenAt ? new Date(scheduledOpenAt).toISOString() : null,
        scheduledCloseAt: scheduledCloseAt ? new Date(scheduledCloseAt).toISOString() : null,
        latePenalty: latePenalty,
        isFeedbackPublished: isFeedbackPublished,
      })
      if (res.success) {
        toast.success('Settings updated')
        setScheduleActivityId(null)
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to update settings')
      }
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while updating settings.')
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleConfirmRemoveStudent() {
    if (!removingStudent) return
    setIsProcessing(true)
    try {
      const res = await removeStudentFromSectionAction({ sectionId: section.id, studentId: removingStudent.studentId })
      if (res.success) {
        toast.success(`Removed ${removingStudent.name} from section.`)
        setRemovingStudent(null)
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to remove student')
      }
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while removing the student.')
    } finally {
      setIsProcessing(false)
    }
  }

  const [pendingList, setPendingList] = React.useState<any[]>(pendingRegistrations)

  async function handleApprove(pendingId: string) {
    setIsProcessing(true)
    try {
      const res = await approveStudentAction({ pendingId, sectionId: section.id })
      if (res.success) {
        toast.success('Student approved and registered.')
        setPendingList(prev => prev.filter(p => p.id !== pendingId))
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to approve')
      }
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while approving the registration.')
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleReject(pendingId: string) {
    if (!window.confirm('Reject this registration?')) return
    setIsProcessing(true)
    try {
      const res = await rejectStudentAction({ pendingId })
      if (res.success) {
        toast.success('Registration rejected.')
        setPendingList(prev => prev.filter(p => p.id !== pendingId))
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to reject')
      }
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while rejecting the registration.')
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleRemoveActivity(activityId: string) {
    setIsProcessing(true)
    try {
      const res = await removeDeployedTemplateAction({ activityId })
      if (res.success) {
        toast.success('Deployment removed.')
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to remove')
      }
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while removing the activity.')
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleAddResource(e: React.FormEvent) {
    e.preventDefault()
    setIsProcessing(true)
    try {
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
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while adding the resource.')
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleDeleteResource(resourceId: string) {
    if (!window.confirm('Delete this resource?')) return
    setIsProcessing(true)
    try {
      const res = await deleteResourceAction({ resourceId })
      if (res.success) {
        toast.success('Resource deleted')
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to delete')
      }
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while deleting the resource.')
    } finally {
      setIsProcessing(false)
    }
  }

  // Copy scores for pasting into external class record spreadsheets or docs
  async function handleCopyScores() {
    if (!viewSubmissionsActivityId) return
    setIsCopyingScores(true)
    setCopiedScores(false)
    try {
      const res = await getActivityScoresForCopyAction({
        activityId: viewSubmissionsActivityId,
        sectionId: section.id,
      })

      if (res.success && res.data) {
        const data = res.data as any
        
        // Plain text with CRLF for Google Sheets / Excel (ensures destination font size & cell styles are preserved)
        const scoresText = data.students.map((s: any) => s.earnedPoints).join('\r\n')

        await navigator.clipboard.writeText(scoresText)
        
        setCopiedScores(true)
        toast.success(`Copied ${data.totalStudents} scores to clipboard (${data.submittedCount} submitted, ${data.totalStudents - data.submittedCount} = 0)`)
        setTimeout(() => setCopiedScores(false), 3000)
      } else {
        toast.error((res as any).error || 'Failed to load scores')
      }
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while copying scores.')
    } finally {
      setIsCopyingScores(false)
    }
  }

  const [isCopyingAttendance, setIsCopyingAttendance] = React.useState(false)
  const [copiedAttendance, setCopiedAttendance] = React.useState(false)

  // Copy attendance (checks/crosses) specifically formatted for Google Docs tables
  async function handleCopyAttendance() {
    if (!viewSubmissionsActivityId) return
    setIsCopyingAttendance(true)
    setCopiedAttendance(false)
    try {
      const res = await getActivityScoresForCopyAction({
        activityId: viewSubmissionsActivityId,
        sectionId: section.id,
      })

      if (res.success && res.data) {
        const data = res.data as any
        
        // Plain text fallback
        const attendanceText = data.students.map((s: any) => s.hasSubmitted ? '✔' : 'X').join('\n')
        
        // HTML table format required by Google Docs table pasting to populate each row cell-by-cell with solid borders
        const attendanceHtml = `<table style="border-collapse: collapse;">${data.students.map((s: any) => `<tr><td style="border: 1px solid #000000; padding: 2px 4px; font-family: Arial, sans-serif; font-size: 10pt; text-align: center;">${s.hasSubmitted ? '✔' : 'X'}</td></tr>`).join('')}</table>`

        // Write both formats to the clipboard for Google Docs table compatibility
        try {
          const clipboardItem = new ClipboardItem({
            'text/plain': new Blob([attendanceText], { type: 'text/plain' }),
            'text/html': new Blob([attendanceHtml], { type: 'text/html' })
          })
          await navigator.clipboard.write([clipboardItem])
        } catch {
          await navigator.clipboard.writeText(attendanceText)
        }
        
        setCopiedAttendance(true)
        toast.success(`Copied ${data.totalStudents} attendance checks to clipboard (Ready for Google Docs table)`)
        setTimeout(() => setCopiedAttendance(false), 3000)
      } else {
        toast.error((res as any).error || 'Failed to load attendance')
      }
    } catch (err: any) {
      toast.error(err.message || 'An unexpected error occurred while copying attendance.')
    } finally {
      setIsCopyingAttendance(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 -mx-4 sm:-mx-6 -mt-6">
      {/* Bleeding Header Banner */}
      <div className="relative overflow-hidden border-b border-border/50 bg-gradient-to-r from-green-50/50 via-white to-transparent px-4 py-4 sm:px-6 sm:py-6 dark:from-green-950/10 dark:via-zinc-900/50 dark:to-transparent">
        <div className="relative z-10 flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-green-700 dark:text-green-400">Class Section</span>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">{section.name}</h1>
          <p className="text-sm text-muted-foreground">{section.course.title}</p>
        </div>
        {/* Subtle decorative background light/blur */}
        <div className="absolute top-0 right-0 -mr-6 -mt-6 size-32 rounded-full bg-green-200/20 blur-2xl dark:bg-green-800/10" />
      </div>

      <div className="px-4 sm:px-6 flex flex-col gap-6">
        <Tabs defaultValue="resources" className="w-full min-w-0">
          {/* Segmented Tabs List with Semantic Divider */}
          <div className="w-full max-w-full overflow-x-auto pb-2 scrollbar-none mb-6">
            <TabsList className="inline-flex w-max min-w-full items-center justify-start sm:justify-center rounded-xl p-[4px] bg-muted/60 border border-border/40 gap-1">
              <TabsTrigger 
                value="resources" 
                className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-3 sm:px-4 py-2 text-sm font-medium transition-all shrink-0 min-h-[44px]"
              >
                Resources
              </TabsTrigger>
              <TabsTrigger 
                value="overview" 
                className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-3 sm:px-4 py-2 text-sm font-medium transition-all shrink-0 min-h-[44px]"
              >
                Roster
              </TabsTrigger>
              <TabsTrigger 
                value="pending" 
                className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-3 sm:px-4 py-2 text-sm font-medium transition-all shrink-0 min-h-[44px]"
              >
                Pending 
                {pendingList.length > 0 && (
                  <Badge variant="secondary" className="ml-2 bg-red-100 text-red-800 hover:bg-red-100/80">{pendingList.length}</Badge>
                )}
              </TabsTrigger>
              
              <div className="h-4 w-px bg-border/80 mx-1.5 self-center shrink-0" />
              
              <TabsTrigger 
                value="classwork" 
                className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-3 sm:px-4 py-2 text-sm font-medium transition-all shrink-0 min-h-[44px]"
              >
                Classwork
              </TabsTrigger>
              <TabsTrigger 
                value="attendance" 
                className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-3 sm:px-4 py-2 text-sm font-medium transition-all shrink-0 min-h-[44px]"
              >
                <span className="sm:hidden">Live Session</span>
                <span className="hidden sm:inline">Attendance / Live Session</span>
              </TabsTrigger>
              <TabsTrigger 
                value="gradebook" 
                className="data-active:bg-background data-active:text-foreground data-active:shadow-xs rounded-lg px-3 sm:px-4 py-2 text-sm font-medium transition-all shrink-0 min-h-[44px]"
              >
                Gradebook
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="resources" className="mt-0 outline-none">
            <div className="flex flex-col-reverse lg:grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-base font-semibold tracking-tight">Class Resources</h3>
                </div>
                {resources.length === 0 ? (
                  <div className="rounded-xl p-8 text-center text-sm text-muted-foreground bg-muted/20">
                    No resources or announcements posted yet.
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {resources.map(resource => (
                      <div key={resource.id} className="py-3.5 flex items-start gap-3.5 group">
                        <FileTextIcon className="size-5 text-indigo-500 mt-0.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start gap-4">
                            <div className="min-w-0">
                              <div className="text-xs text-muted-foreground mb-0.5">
                                Posted on {new Date(resource.createdAt).toLocaleDateString()}
                              </div>
                              <h4 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors break-words">
                                <a href={resource.url} target="_blank" rel="noreferrer" className="hover:underline">{resource.title}</a>
                              </h4>
                              {resource.description && (
                                <p className="text-xs text-muted-foreground mt-0.5 whitespace-pre-wrap line-clamp-2">{resource.description}</p>
                              )}
                              <a href={resource.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1 inline-block truncate max-w-full sm:max-w-[400px]">
                                {resource.url}
                              </a>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-muted-foreground hover:text-red-600 sm:opacity-0 group-hover:opacity-100 transition-opacity shrink-0 size-8"
                              onClick={() => handleDeleteResource(resource.id)}
                              aria-label={`Delete resource ${resource.title}`}
                              title="Delete resource"
                            >
                              <TrashIcon className="size-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="lg:col-span-1">
                <div className="bg-muted/20 rounded-xl p-5 border border-border/40 lg:sticky lg:top-24">
                  <h4 className="font-semibold text-sm mb-3">Post New Resource</h4>
                  <form onSubmit={handleAddResource} className="space-y-3">
                    <div>
                      <label className="text-xs font-medium mb-1 block text-muted-foreground">Title</label>
                      <Input 
                        placeholder="e.g. Syllabus, Reading Material..." 
                        value={resourceTitle} 
                        onChange={e => setResourceTitle(e.target.value)} 
                        className="h-8 text-xs"
                        required 
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block text-muted-foreground">Link URL</label>
                      <Input 
                        type="url"
                        placeholder="https://docs.google.com/..." 
                        value={resourceUrl} 
                        onChange={e => setResourceUrl(e.target.value)} 
                        className="h-8 text-xs"
                        required 
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block text-muted-foreground">Description (Optional)</label>
                      <textarea 
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 min-h-[70px]"
                        placeholder="Add some context..."
                        value={resourceDesc}
                        onChange={e => setResourceDesc(e.target.value)}
                      />
                    </div>
                    <Button type="submit" size="sm" className="w-full text-xs" disabled={isProcessing}>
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
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Upload Student Roster</DialogTitle>
                  <DialogDescription>
                    Upload your official university CSV class list. Student accounts will be auto-provisioned so students can log in immediately.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-4 py-2">
                  <div className="bg-green-50/70 dark:bg-green-950/30 border border-green-200/60 dark:border-green-900/40 rounded-lg p-3 text-xs text-green-900 dark:text-green-300">
                    <span className="font-semibold block mb-0.5">Instant Student Access</span>
                    <span>
                      Enrolled students can immediately sign in with their <strong>Student ID</strong> and an initial PIN equal to the <strong>first 6 digits</strong> of their ID.
                    </span>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Class List CSV File</label>
                    <Input type="file" accept=".csv" onChange={handleFileChange} />
                    {parsedStudents.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {parsedStudents.length} Students detected
                          </span>
                          <span>Ready to enroll</span>
                        </div>
                        <div className="max-h-36 overflow-y-auto border rounded-md p-2 bg-muted/20 text-xs space-y-1">
                          {parsedStudents.slice(0, 10).map((s) => (
                            <div key={s.studentId} className="flex justify-between items-center py-0.5">
                              <span className="font-mono text-[11px]">{s.studentId}</span>
                              <span className="font-medium truncate max-w-[180px]">{s.name || 'Unnamed'}</span>
                              <span className="text-muted-foreground text-[10px]">{s.program || ''}</span>
                            </div>
                          ))}
                          {parsedStudents.length > 10 && (
                            <div className="text-center text-muted-foreground text-[10px] pt-1">
                              + {parsedStudents.length - 10} more students
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
                  <Button disabled={parsedStudents.length === 0 || isUploading} onClick={handleUploadRoster}>
                    {isUploading ? 'Uploading & Provisioning...' : `Enroll ${parsedStudents.length > 0 ? `${parsedStudents.length} Students` : 'Roster'}`}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
            <div className="p-0 overflow-x-auto">
              {(!section.rosters || section.rosters.length === 0) && (!section.rosteredIds || section.rosteredIds.length === 0) ? (
                <div className="text-center py-12 text-muted-foreground text-sm">
                  No students in roster yet. Click &quot;Upload Roster&quot; above to import your class list.
                </div>
              ) : (
                <table className="w-full text-sm min-w-[650px]">
                  <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="text-left px-3 py-2.5 sm:px-4 sm:py-3 font-semibold">#</th>
                      <th className="text-left px-3 py-2.5 sm:px-4 sm:py-3 font-semibold">Student ID</th>
                      <th className="text-left px-3 py-2.5 sm:px-4 sm:py-3 font-semibold">Full Name</th>
                      <th className="text-left px-3 py-2.5 sm:px-4 sm:py-3 font-semibold hidden md:table-cell">Program & Level</th>
                      <th className="text-left px-3 py-2.5 sm:px-4 sm:py-3 font-semibold hidden lg:table-cell">Email / Contact</th>
                      <th className="text-left px-3 py-2.5 sm:px-4 sm:py-3 font-semibold hidden sm:table-cell">Status</th>
                      <th className="text-right px-3 py-2.5 sm:px-4 sm:py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const rosterItems = (section.rosters && section.rosters.length > 0)
                        ? section.rosters
                        : (section.rosteredIds || []).map((uid: string) => {
                            const reg = section.registeredStudents?.find((s: any) => s.universityId === uid)
                            return {
                              id: uid,
                              studentId: uid,
                              name: reg?.name || null,
                              email: reg?.email || null,
                              program: null,
                              level: null,
                              contact: null,
                            }
                          })

                      const sortedList = [...rosterItems].sort((a: any, b: any) => {
                        const nameA = a.name || 'zzzzz'
                        const nameB = b.name || 'zzzzz'
                        return nameA.localeCompare(nameB)
                      })

                      return sortedList.map((r: any, idx: number) => {
                        const reg = section.registeredStudents?.find((s: any) => s.universityId === r.studentId)
                        const displayName = r.name || reg?.name || 'N/A'
                        const displayEmail = r.email || reg?.email

                        return (
                          <tr key={r.id || r.studentId} className="border-t hover:bg-muted/20 transition-colors">
                            <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs text-muted-foreground">{idx + 1}</td>
                            <td className="px-3 py-2.5 sm:px-4 sm:py-3 font-mono font-medium text-xs sm:text-sm text-foreground">{r.studentId}</td>
                            <td className="px-3 py-2.5 sm:px-4 sm:py-3">
                              <span className="font-medium text-foreground">{displayName}</span>
                            </td>
                            <td className="px-3 py-2.5 sm:px-4 sm:py-3 hidden md:table-cell text-xs text-muted-foreground">
                              {r.program || r.level ? (
                                <span>
                                  {r.program} {r.level ? `• ${r.level}` : ''}
                                </span>
                              ) : (
                                <span className="italic text-muted-foreground/60">—</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 sm:px-4 sm:py-3 hidden lg:table-cell text-xs">
                              {displayEmail || r.contact ? (
                                <div className="space-y-0.5 max-w-[200px]">
                                  {displayEmail && <div className="text-foreground truncate">{displayEmail}</div>}
                                  {r.contact && <div className="text-muted-foreground text-[11px]">{r.contact}</div>}
                                </div>
                              ) : (
                                <span className="italic text-muted-foreground/60">—</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 sm:px-4 sm:py-3 hidden sm:table-cell">
                              <Badge className="bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300 border-green-200 shadow-none text-[11px] font-medium">
                                Ready to Login
                              </Badge>
                            </td>
                            <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-right">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[32px] px-2" 
                                onClick={() => setRemovingStudent({ studentId: r.studentId, name: displayName })} 
                                disabled={isProcessing}
                                aria-label={`Remove student ${displayName} (${r.studentId}) from roster`}
                                title="Remove from Roster"
                              >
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
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
            <div className="flex flex-col space-y-1.5 p-4 sm:p-6 border-b">
              <h3 className="font-semibold leading-none tracking-tight">Pending Approvals</h3>
              <p className="text-sm text-muted-foreground">Review students who registered but were not found in the uploaded roster.</p>
            </div>
            <div className="p-0 overflow-x-auto">
              {pendingList.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No pending registrations.</div>
              ) : (
                <table className="w-full text-sm min-w-[450px]">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="text-left px-3 py-2.5 sm:px-6 sm:py-3 font-medium">University ID</th>
                      <th className="text-left px-3 py-2.5 sm:px-6 sm:py-3 font-medium">Full Name</th>
                      <th className="text-right px-3 py-2.5 sm:px-6 sm:py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingList.map((p) => (
                      <tr key={p.id} className="border-t">
                        <td className="px-3 py-2.5 sm:px-6 sm:py-3 font-mono text-xs sm:text-sm">{p.universityId}</td>
                        <td className="px-3 py-2.5 sm:px-6 sm:py-3">{p.name}</td>
                        <td className="px-3 py-2.5 sm:px-6 sm:py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button variant="outline" size="sm" className="text-green-600 hover:text-green-700 h-9" onClick={() => handleApprove(p.id)} disabled={isProcessing}>
                              <CheckIcon className="size-4 mr-1" /> Approve
                            </Button>
                            <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 h-9" onClick={() => handleReject(p.id)} disabled={isProcessing}>
                              <XIcon className="size-4 mr-1" /> Reject
                            </Button>
                          </div>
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
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
            <h3 className="font-semibold text-lg">Classwork & Quizzes</h3>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <select 
                className="flex h-10 w-full sm:w-auto items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                id="template-select"
              >
                <option value="">Select a template...</option>
                {availableTemplates.map(t => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
              <select 
                id="period-select"
                className="w-full sm:w-32 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="MIDTERM">Midterm</option>
                <option value="FINAL">Final</option>
              </select>
              <select 
                id="column-select"
                className="w-full sm:flex-1 sm:min-w-[200px] h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Map to Gradebook </option>
                {gradebookColumns.map(col => (
                  <option key={col.id} value={col.id}>{col.name} ({col.period})</option>
                ))}
              </select>
              <Button 
                className="w-full sm:w-auto h-10"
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
                <div key={activity.id} className="rounded-lg border bg-card p-4 sm:p-5 flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-base sm:text-lg">{activity.template.title}</h4>
                        {activity.isActive ? (
                          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-semibold px-2.5 py-0.5 shadow-none">Open</Badge>
                        ) : activity.openMode === 'auto' && activity.scheduledOpenAt && new Date(activity.scheduledOpenAt) > new Date() ? (
                          <Badge variant="outline" className="text-blue-600 border-blue-600 font-semibold px-2.5 py-0.5 shadow-none">Scheduled</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-zinc-100 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 font-semibold px-2.5 py-0.5 shadow-none">Closed</Badge>
                        )}
                        <Badge variant="outline">{activity.period === 'FINAL' ? 'Final' : 'Midterm'}</Badge>
                        {activity.isFeedbackPublished && (
                          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 text-[10px] font-medium">
                            Feedback Released
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1">Deployed: {new Date(activity.createdAt).toLocaleDateString()}</p>
                    </div>

                    <div className="flex items-center gap-2 bg-muted/40 px-3 py-1.5 rounded-lg w-fit">
                      <span className="text-xl sm:text-2xl font-bold">{activity._count.submissions}</span>
                      <span className="text-[10px] sm:text-xs text-muted-foreground font-semibold uppercase tracking-wider">Submissions</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t sm:flex sm:items-center sm:border-t-0 sm:pt-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto h-9 text-xs sm:text-sm"
                      onClick={() => openActivityPeriodDialog(activity)}
                      disabled={isProcessing}
                    >
                      Change Period
                    </Button>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto h-9 text-xs sm:text-sm" onClick={() => openScheduleDialog(activity)}>
                      Schedule
                    </Button>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto h-9 text-xs sm:text-sm" onClick={() => setViewSubmissionsActivityId(activity.id)}>
                      View Submissions
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="icon"
                      className="h-9 w-9 shrink-0 justify-self-end sm:justify-self-auto"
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
          />
        </TabsContent>

      </Tabs>

      <Dialog
        open={periodActivityId !== null}
        onOpenChange={(open) => {
          if (!open && !isProcessing) setPeriodActivityId(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change Activity Period</DialogTitle>
            <DialogDescription>
              Move {currentPeriodActivity?.template?.title || 'this activity'} between Midterm and Final. This also updates how it is grouped in the student activity summary.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="activity-period-select" className="text-sm font-medium">Period</label>
              <select
                id="activity-period-select"
                value={selectedActivityPeriod}
                disabled={isProcessing}
                onChange={(event) => handleActivityPeriodChange(event.target.value as 'MIDTERM' | 'FINAL')}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="MIDTERM">Midterm</option>
                <option value="FINAL">Final</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="activity-gradebook-column" className="text-sm font-medium">
                Gradebook column
              </label>
              <select
                id="activity-gradebook-column"
                value={selectedActivityColumnId}
                disabled={isProcessing}
                onChange={(event) => setSelectedActivityColumnId(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">No mapped column</option>
                {gradebookColumns
                  .filter((column) => column.period.toUpperCase() === selectedActivityPeriod)
                  .map((column) => (
                    <option key={column.id} value={column.id}>{column.name}</option>
                  ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Only columns for the selected period are available. Without a mapped column, the activity is included in that period’s quiz grade calculation.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPeriodActivityId(null)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveActivityPeriod} disabled={isProcessing}>
              {isProcessing ? 'Saving...' : 'Save Period'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Activity Dialog */}
      <Dialog 
        open={scheduleActivityId !== null} 
        onOpenChange={(open) => {
          if (!open) setScheduleActivityId(null)
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Quiz Scheduling & Settings</DialogTitle>
            <DialogDescription>
              Configure availability schedule and late penalties for this quiz.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Status</label>
              <div className="flex items-center gap-2">
                <Button 
                  variant={scheduleIsActive ? "default" : "outline"} 
                  size="sm" 
                  type="button"
                  onClick={() => setScheduleIsActive(true)}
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

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Late Penalty (%)</label>
                {scheduleActivityStats.totalMaxScore > 0 && (
                  <span className="text-[11px] text-muted-foreground font-medium">
                    Quiz Total: {scheduleActivityStats.totalMaxScore} pts ({scheduleActivityStats.questionCount} item{scheduleActivityStats.questionCount > 1 ? 's' : ''})
                  </span>
                )}
              </div>

              {/* Quick preset buttons */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { label: 'None (0%)', value: 0 },
                  { label: '-10%', value: 10 },
                  { label: '-20%', value: 20 },
                  { label: '-30%', value: 30 },
                ].map((preset) => (
                  <Button
                    key={preset.value}
                    type="button"
                    size="sm"
                    variant={latePenalty === preset.value ? "default" : "outline"}
                    className="h-7 text-xs px-2.5 rounded-lg"
                    onClick={() => setLatePenalty(preset.value)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <Input 
                  type="number" 
                  className="w-24 h-8 text-sm"
                  value={latePenalty}
                  onChange={e => setLatePenalty(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                  min={0} max={100}
                />
                <span className="text-xs text-muted-foreground">% proportional deduction</span>
              </div>

              {/* Auto calculation helper */}
              {latePenalty > 0 && scheduleActivityStats.totalMaxScore > 0 ? (
                <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 p-2.5 text-xs text-amber-900 dark:text-amber-300 space-y-1">
                  <div className="font-semibold text-[11px] uppercase tracking-wider text-amber-800 dark:text-amber-400">
                    Proportional Deduction Preview
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-800/90 dark:text-amber-300/90">
                    Students lose <strong>{latePenalty}%</strong> of their earned score (e.g. perfect score of {scheduleActivityStats.totalMaxScore} pts loses <strong>{Math.round(scheduleActivityStats.totalMaxScore * (latePenalty / 100))} pts</strong>, score of {Math.round(scheduleActivityStats.totalMaxScore * 0.8)} pts loses <strong>{Math.round(Math.round(scheduleActivityStats.totalMaxScore * 0.8) * (latePenalty / 100))} pts</strong>).
                  </p>
                </div>
              ) : (
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  Students taking this quiz after reopening will have their earned points reduced proportionally by this percentage.
                </p>
              )}
            </div>

            <div className="space-y-2 pt-3 border-t">
              <div className="space-y-0.5">
                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <span>Detailed Answer Feedback</span>
                  {isFeedbackPublished && (
                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold">
                      Override Active
                    </Badge>
                  )}
                </label>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Controls when students can see question-by-question review and correct solutions.
                </p>
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <Button 
                  variant={isFeedbackPublished ? "default" : "outline"} 
                  size="sm" 
                  type="button"
                  className={isFeedbackPublished ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}
                  onClick={() => setIsFeedbackPublished(true)}
                >
                  Publish Now (Override)
                </Button>
                <Button 
                  variant={!isFeedbackPublished ? "default" : "outline"} 
                  size="sm"
                  type="button"
                  onClick={() => setIsFeedbackPublished(false)}
                >
                  Auto / Lock to Deadline
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                {isFeedbackPublished 
                  ? "Students can currently view full feedback and correct answers immediately upon submitting."
                  : scheduledCloseAt 
                  ? "Feedback will automatically unlock for students after the Scheduled Close time passes." 
                  : "Feedback will remain locked until a Close time passes or you click 'Publish Now'."}
              </p>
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

      {/* Remove Student Confirmation Dialog */}
      <Dialog 
        open={removingStudent !== null} 
        onOpenChange={(open) => {
          if (!open) setRemovingStudent(null)
        }}
      >
        <DialogContent className="sm:max-w-md rounded-lg shadow-none border bg-card p-6">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-lg font-semibold text-foreground">Remove Student from Roster?</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
              Are you sure you want to remove this student from <strong>{section.name}</strong>?
            </DialogDescription>
          </DialogHeader>

          {removingStudent && (
            <div className="my-2 p-3.5 rounded-md border border-border/70 bg-muted/40 flex flex-col gap-1">
              <span className="text-[11px] uppercase font-semibold text-muted-foreground tracking-wider">Student to Remove</span>
              <p className="text-sm sm:text-base font-bold text-foreground">{removingStudent.name}</p>
              <p className="text-xs font-mono text-muted-foreground">ID: {removingStudent.studentId}</p>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 mt-3">
            <Button 
              variant="outline" 
              className="rounded-md shadow-none"
              onClick={() => setRemovingStudent(null)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              className="rounded-md shadow-none bg-red-600 hover:bg-red-700 text-white"
              onClick={handleConfirmRemoveStudent}
              disabled={isProcessing}
            >
              {isProcessing ? 'Removing...' : 'Yes, Remove Student'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Submissions Dialog */}
      <Dialog 
        open={viewSubmissionsActivityId !== null} 
        onOpenChange={(open) => {
          if (!open) {
            setViewSubmissionsActivityId(null)
            setViewingSubmissionId(null)
          }
        }}
      >
        <DialogContent className="w-[96vw] sm:max-w-4xl md:max-w-5xl lg:max-w-5xl xl:max-w-6xl max-h-[88vh] flex flex-col p-4 sm:p-6 overflow-hidden">
          <DialogHeader>
            {viewingSubmissionId ? (
              <div className="flex items-center justify-between gap-4 border-b border-border/50 pb-3">
                <div className="min-w-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2 -ml-2 text-muted-foreground hover:text-foreground font-semibold"
                    onClick={() => setViewingSubmissionId(null)}
                  >
                    <ArrowLeftIcon className="size-4" /> Back to Submissions List
                  </Button>
                  <DialogTitle className="mt-1 truncate text-base">Review Submission</DialogTitle>
                  <DialogDescription className="truncate">
                    Activity: <strong>{viewedSubmissionsActivityTitle}</strong>
                  </DialogDescription>
                </div>
                <Badge variant="outline" className="text-xs font-mono bg-muted/40">
                  Student Review
                </Badge>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <DialogTitle>Student Submissions</DialogTitle>
                  <DialogDescription>
                    Activity: <strong>{viewedSubmissionsActivityTitle}</strong>. Review student scores and warnings.
                  </DialogDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={copiedAttendance ? "default" : "outline"}
                    size="sm"
                    className={`shrink-0 gap-2 h-9 text-xs sm:text-sm transition-all ${
                      copiedAttendance 
                        ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                        : ''
                    }`}
                    onClick={handleCopyAttendance}
                    disabled={isCopyingAttendance}
                  >
                    {isCopyingAttendance ? (
                      <>Copying...</>
                    ) : copiedAttendance ? (
                      <><CopyCheckIcon className="size-4" /> Copied!</>
                    ) : (
                      <><ClipboardCopyIcon className="size-4" /> Copy Attendance</>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-2 h-9 text-xs sm:text-sm"
                    onClick={handleManualRefreshSubmissions}
                    disabled={isLoadingSubmissions || isRefreshingSubmissions}
                    title="Refresh Submissions"
                  >
                    <RefreshCwIcon className={`size-3.5 ${isRefreshingSubmissions || isLoadingSubmissions ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                  <Button
                    variant={copiedScores ? "default" : "outline"}
                    size="sm"
                    className={`shrink-0 gap-2 h-9 text-xs sm:text-sm transition-all ${
                      copiedScores 
                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                        : ''
                    }`}
                    onClick={handleCopyScores}
                    disabled={isCopyingScores}
                  >
                    {isCopyingScores ? (
                      <>Copying...</>
                    ) : copiedScores ? (
                      <><CopyCheckIcon className="size-4" /> Copied!</>
                    ) : (
                      <><ClipboardCopyIcon className="size-4" /> Copy Scores</>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </DialogHeader>
          <div className="flex-1 overflow-auto py-4">
            {viewingSubmissionId ? (
              <SubmissionDetailModal
                submissionId={viewingSubmissionId}
                onClose={() => setViewingSubmissionId(null)}
                onReset={fetchSubmissions}
                onScoreUpdated={handleScoreUpdated}
              />
            ) : isLoadingSubmissions && submissionsData.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">Loading submissions...</p>
            ) : (
              <>
                <SubmissionsTable 
                  submissions={submissionsData} 
                  onSelectSubmission={(id) => setViewingSubmissionId(id)}
                  onScoreUpdated={handleScoreUpdated}
                />
                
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
