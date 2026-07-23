import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { format } from 'date-fns'

interface GradeDetailsSheetProps {
  selectedDetails: { studentId: string; type: 'attendance' | 'quizzes'; period: 'MIDTERM' | 'FINAL' } | null
  onClose: () => void
  student: any
  deployedActivities: any[]
  sessions: any[]
  submissions: any[]
  getPassingThreshold: (max: number) => number
}

export function GradeDetailsSheet({
  selectedDetails,
  onClose,
  student,
  deployedActivities,
  sessions,
  submissions,
  getPassingThreshold
}: GradeDetailsSheetProps) {
  return (
    <Sheet open={selectedDetails !== null} onOpenChange={(open) => {
      if (!open) onClose()
    }}>
      <SheetContent side="right" className="w-full sm:!max-w-2xl md:!max-w-3xl overflow-y-auto">
        <SheetHeader className="mb-6 px-4 sm:px-6 pt-4 sm:pt-6">
          <SheetTitle>
            {selectedDetails?.type === 'quizzes' ? 'History of Quizzes' : 'History of Attendance'}
          </SheetTitle>
          <SheetDescription>
            {student ? `Student: ${student.name} (${student.universityId})` : ''}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-4 sm:px-6 pb-6">
          {selectedDetails?.type === 'quizzes' && (
            <>
              {!deployedActivities || deployedActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No quizzes have been deployed yet.</p>
              ) : (
                <div className="space-y-3">
                  {deployedActivities
                    .filter(activity => activity.period === selectedDetails.period)
                    .map(activity => {
                    const submission = submissions.find(s => s.activityId === activity.id && s.userId === selectedDetails.studentId)
                    
                    let totalQ = 10
                    if (activity.template?.questions) {
                      try {
                        const q = typeof activity.template.questions === 'string' 
                          ? JSON.parse(activity.template.questions) 
                          : activity.template.questions
                        if (Array.isArray(q)) {
                          totalQ = q.length
                        }
                      } catch (e) {
                        console.error(e)
                      }
                    }

                    const rawScore = submission ? Math.round((submission.score / 100) * totalQ) : 0
                    const passingThresh = getPassingThreshold(totalQ)
                    const isReallyPassing = submission ? (rawScore >= passingThresh) : false

                    return (
                      <div key={activity.id} className="flex justify-between items-center p-3 border rounded-lg bg-card">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm">{activity.template?.title || 'Unknown Quiz'}</p>
                            {activity.gradebookColumnId && (
                              <Badge variant="outline" className="text-[9px] uppercase font-mono px-1 py-0 scale-90">Mapped</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Deployed: {format(new Date(activity.createdAt || new Date()), 'MMM d, yyyy')}
                          </p>
                        </div>
                        <div>
                          {submission ? (
                            <Badge className={`${isReallyPassing ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-rose-500 hover:bg-rose-600'} text-white font-mono`}>
                              {rawScore} / {totalQ}
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="font-mono">
                              Missing (0 / {totalQ})
                            </Badge>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}

          {selectedDetails?.type === 'attendance' && (
            <>
              {!sessions || sessions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No class sessions recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {sessions
                    .filter(session => session.period === selectedDetails.period)
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .map(session => {
                    const attendance = session.attendances?.find((a: any) => a.userId === selectedDetails.studentId)
                    const status = attendance?.status || 'ABSENT'
                    return (
                      <div key={session.id} className="flex justify-between items-center p-3 border rounded-lg bg-card">
                        <div>
                          <p className="font-medium text-sm">Class Session</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(session.createdAt), 'MMM d, yyyy - h:mm a')}
                          </p>
                        </div>
                        <div>
                          <Badge 
                            variant="outline"
                            className={`font-semibold ${
                              status === 'PRESENT' ? 'border-green-500 text-green-600 dark:text-green-400' :
                              status === 'LATE' ? 'border-yellow-500 text-yellow-600 dark:text-yellow-400' :
                              'border-red-500 text-red-600 dark:text-red-400'
                            }`}
                          >
                            {status}
                          </Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
