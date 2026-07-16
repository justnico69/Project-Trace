'use client'

import * as React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TrashIcon, CheckIcon, XIcon, FileTextIcon, ClockIcon } from 'lucide-react'
import { removeStudentFromSectionAction, approveStudentAction, rejectStudentAction } from '@/app/actions/instructor'
import { deployTemplateAction, removeDeployedTemplateAction } from '@/app/actions/templates'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { AttendanceManager } from '@/components/attendance-manager'

interface SectionDashboardProps {
  section: any
  pendingRegistrations: any[]
  availableTemplates: any[]
  deployedActivities: any[]
}

export function SectionDashboard({ section, pendingRegistrations, availableTemplates, deployedActivities }: SectionDashboardProps) {
  const router = useRouter()
  const [isProcessing, setIsProcessing] = React.useState(false)
  const [deletingActivityId, setDeletingActivityId] = React.useState<string | null>(null)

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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">{section.name}</h1>
        <p className="text-muted-foreground">{section.course.title}</p>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">Roster & Overview</TabsTrigger>
          <TabsTrigger value="pending">
            Pending 
            {pendingRegistrations.length > 0 && (
              <Badge variant="secondary" className="ml-2 bg-red-100 text-red-800 hover:bg-red-100">{pendingRegistrations.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="classwork">Classwork</TabsTrigger>
          <TabsTrigger value="attendance">Attendance / Live Session</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6 border-b">
              <h3 className="font-semibold leading-none tracking-tight">Registered Students</h3>
              <p className="text-sm text-muted-foreground">Manage the active roster for this section.</p>
            </div>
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
                              {reg ? <Badge className="bg-green-600">Registered</Badge> : <Badge variant="outline">Pending / Not Registered</Badge>}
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
              <Button 
                onClick={async () => {
                  const select = document.getElementById('template-select') as HTMLSelectElement;
                  if (!select.value) return;
                  setIsProcessing(true);
                  const res = await deployTemplateAction({ sectionId: section.id, templateId: select.value });
                  if (res.success) {
                    toast.success('Template deployed!');
                    select.value = '';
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
                    <h4 className="font-semibold text-lg">{activity.template.title}</h4>
                    <p className="text-sm text-muted-foreground">Deployed: {new Date(activity.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-center pr-2">
                      <span className="block text-2xl font-bold">{activity.submissions.length}</span>
                      <span className="text-xs text-muted-foreground uppercase">Submissions</span>
                    </div>
                    <Button variant="outline">View Submissions</Button>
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

      </Tabs>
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
    </div>
  )
}
