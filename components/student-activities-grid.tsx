'use client';

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { CheckCircleIcon, ClockIcon, AlertTriangleIcon, BookOpenIcon, ArrowRightIcon, CalendarIcon } from 'lucide-react'
import { format, isBefore, isAfter, startOfWeek } from 'date-fns'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface StudentActivitiesGridProps {
  activities: any[]
}

export function StudentActivitiesGrid({ activities }: StudentActivitiesGridProps) {
  const router = useRouter()
  const [selectedActivity, setSelectedActivity] = React.useState<any | null>(null)

  const groupedActivities = activities.reduce((acc, activity) => {
    const weekNum = activity.template?.week;
    const weekKey = weekNum !== null && weekNum !== undefined ? `WEEK ${weekNum}` : 'OTHER ASSIGNMENTS';
    const sortValue = weekNum !== null && weekNum !== undefined ? weekNum : -1;
    
    if (!acc[weekKey]) {
      acc[weekKey] = {
        label: weekKey,
        sortValue: sortValue,
        activities: []
      };
    }
    acc[weekKey].activities.push(activity);
    return acc;
  }, {} as Record<string, { label: string, sortValue: number, activities: any[] }>);

  const sortedGroups = (Object.values(groupedActivities) as { label: string, sortValue: number, activities: any[] }[]).sort((a, b) => b.sortValue - a.sortValue);

  // Sort activities within each group newest to oldest
  sortedGroups.forEach(group => {
    group.activities.sort((a, b) => {
      const dateA = a.scheduledOpenAt ? new Date(a.scheduledOpenAt).getTime() : new Date(a.createdAt).getTime();
      const dateB = b.scheduledOpenAt ? new Date(b.scheduledOpenAt).getTime() : b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
  });

  return (
    <>
      <div className="space-y-10">
        {sortedGroups.map(group => (
          <div key={group.label} className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground border-b pb-2">
              {group.label}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {group.activities.map(activity => {
                const hasSubmitted = activity.submissions && activity.submissions.length > 0;
                const score = hasSubmitted ? activity.submissions[0].score : null;

                let totalQ = 10;
                if (activity.template?.questions) {
                  try {
                    const q = typeof activity.template.questions === 'string' 
                      ? JSON.parse(activity.template.questions) 
                      : activity.template.questions;
                    if (Array.isArray(q)) {
                      totalQ = q.length;
                    }
                  } catch (e) {}
                }
                const rawScore = hasSubmitted ? Math.round((score / 100) * totalQ) : 0;

                const now = new Date();
                const openAt = activity.scheduledOpenAt ? new Date(activity.scheduledOpenAt) : null;
                const closeAt = activity.scheduledCloseAt ? new Date(activity.scheduledCloseAt) : null;
                
                let isLocked = false;
                let statusText = '';
                
                if (activity.openMode === 'auto' || openAt || closeAt) {
                  if (openAt && isBefore(now, openAt)) {
                    isLocked = true;
                    statusText = 'Opens ' + format(openAt, 'MMM d, yyyy h:mm a');
                  } else if (closeAt && isAfter(now, closeAt)) {
                    isLocked = true;
                    statusText = 'Closed ' + format(closeAt, 'MMM d, yyyy h:mm a');
                  } else if (closeAt && openAt) {
                    statusText = 'Closes ' + format(closeAt, 'MMM d, yyyy h:mm a');
                  } else if (closeAt) {
                    statusText = 'Closes ' + format(closeAt, 'MMM d, yyyy h:mm a');
                  } else if (openAt) {
                    statusText = 'Opened ' + format(openAt, 'MMM d, yyyy h:mm a');
                  } else {
                    statusText = 'Available Now';
                  }
                } else {
                  // No schedule defined at all
                  statusText = 'Available Now';
                }
                
                // Also enforce strict manual "Closed" status if the instructor manually closed it
                if (!activity.isActive) {
                  isLocked = true;
                  statusText = 'Currently Closed by Instructor';
                }

                return (
                  <div key={activity.id} className="border rounded-xl p-5 shadow-sm bg-card flex flex-col hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-lg">{activity.template.title}</h3>
                      {hasSubmitted && <CheckCircleIcon className="size-5 text-green-500" />}
                    </div>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {activity.template.description || 'No description.'}
                    </p>
                    <div className="text-xs text-muted-foreground mb-6 bg-muted/30 p-2 rounded-md inline-block self-start">
                      {activity.section.name}
                    </div>
                    
                    <div className="mt-auto pt-4 border-t flex justify-between items-center">
                      {hasSubmitted ? (
                        <div className="font-medium text-green-600">
                          Score: {rawScore} / {totalQ}
                        </div>
                      ) : (
                        <div className={`flex items-center text-sm font-medium ${isLocked ? 'text-muted-foreground' : 'text-blue-600 dark:text-blue-400'}`}>
                          <CalendarIcon className="size-4 mr-1.5" /> 
                          {statusText}
                        </div>
                      )}
                      
                      {!hasSubmitted && (
                        <Button 
                          size="sm"
                          disabled={isLocked}
                          onClick={() => setSelectedActivity(activity)}
                        >
                          {isLocked ? 'Locked' : 'Start'}
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={selectedActivity !== null} onOpenChange={(open) => !open && setSelectedActivity(null)}>
        {selectedActivity && (
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                <BookOpenIcon className="size-5 text-indigo-500" />
                Preparation Flashcard
              </DialogTitle>
              <DialogDescription>
                Review study details and guidelines before launching the session.
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-4">
              <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 rounded-lg p-4 space-y-2">
                <h4 className="font-semibold text-indigo-900 dark:text-indigo-300 text-sm uppercase tracking-wider">
                  Instructor Instructions & Notes
                </h4>
                <div className="text-sm text-indigo-950/80 dark:text-indigo-200/90 whitespace-pre-wrap leading-relaxed max-h-[220px] overflow-y-auto pr-1">
                  {selectedActivity.template.flashcard || 
                    "No specific preparation notes have been provided by the instructor for this quiz. Prepare yourself and click start below when ready!"}
                </div>
              </div>

              <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 rounded-lg p-4 flex gap-3 items-start">
                <AlertTriangleIcon className="size-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h5 className="font-semibold text-amber-900 dark:text-amber-300 text-sm">
                    Secure Session Warning
                  </h5>
                  <p className="text-xs text-amber-800 dark:text-amber-400 leading-normal">
                    This quiz runs in a secure environment. Clicking start will lock your screen into **Fullscreen Mode**. Exiting fullscreen or swapping tabs will lock your exam and flag your submission for review.
                  </p>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button 
                variant="outline" 
                onClick={() => setSelectedActivity(null)}
              >
                Cancel
              </Button>
              <Button 
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
                onClick={() => {
                  const id = selectedActivity.id
                  setSelectedActivity(null)
                  router.push(`/student/activity/${id}`)
                }}
              >
                I am Ready, Start <ArrowRightIcon className="size-4 ml-1.5" />
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
