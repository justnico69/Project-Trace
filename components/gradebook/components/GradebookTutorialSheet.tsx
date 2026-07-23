import { BookOpenIcon, ChevronRight, ChevronLeft, CheckCircleIcon } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'

interface GradebookTutorialSheetProps {
  showTutorial: boolean
  tutorialStep: number
  onOpenChange: (open: boolean) => void
  onNext: () => void
  onPrev: () => void
  onFinish: () => void
  onLoadComprehensive: () => void
  onLoadNonComprehensive: () => void
}

export function GradebookTutorialSheet({
  showTutorial,
  tutorialStep,
  onOpenChange,
  onNext,
  onPrev,
  onFinish,
  onLoadComprehensive,
  onLoadNonComprehensive
}: GradebookTutorialSheetProps) {
  return (
    <Sheet open={showTutorial} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:!max-w-2xl md:!max-w-3xl overflow-y-auto flex flex-col">
        <SheetHeader className="mb-2 shrink-0 px-4 sm:px-6 pt-4 sm:pt-6">
          <SheetTitle className="text-2xl font-bold flex items-center gap-2">
            <BookOpenIcon className="size-6 text-primary" />
            USTP Grading Policies
          </SheetTitle>
          <SheetDescription>
            Step {tutorialStep} of 4 &bull; A beginner&apos;s guide to the university grading system and gradebook setup.
          </SheetDescription>
        </SheetHeader>

        {/* Progress Bar */}
        <div className="bg-muted rounded-full h-1.5 mb-6 shrink-0 overflow-hidden flex mx-4 sm:mx-6">
           <div className="bg-primary h-1.5 transition-all duration-300" style={{ width: `${(tutorialStep / 4) * 100}%` }} />
        </div>

        <div className="flex-1 flex flex-col relative py-2 px-4 sm:px-6">
          {tutorialStep === 1 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="h-40 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50 mb-6">
                <div className="text-center">
                  <div className="text-5xl font-black text-emerald-600 dark:text-emerald-400 mb-2">3.00</div>
                  <div className="text-sm font-medium text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">Passing Grade</div>
                </div>
              </div>
              <h3 className="text-xl font-bold text-foreground">Understanding the Threshold</h3>
              <p className="text-muted-foreground leading-relaxed text-base">
                In the university grading system, a grade of <strong>3.00</strong> requires a final percentage of exactly <strong>75%</strong>.
              </p>
              <p className="text-muted-foreground leading-relaxed text-base">
                The gradebook automatically highlights individual student scores in <span className="text-emerald-600 font-semibold">green</span> if they meet this threshold, or <span className="text-rose-500 font-semibold">red</span> if they fall below it, giving you a quick visual indicator of class performance.
              </p>
            </div>
          )}

          {tutorialStep === 2 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="h-40 bg-blue-50 dark:bg-blue-950/20 rounded-xl p-6 flex flex-col justify-center border border-blue-100 dark:border-blue-900/50 mb-6">
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-3xl font-bold text-blue-700 dark:text-blue-300">Class Standing</div>
                    <div className="text-blue-600 dark:text-blue-400 font-medium">Quizzes, Activities, Attendance</div>
                  </div>
                  <div className="text-4xl font-black text-blue-600 dark:text-blue-400">60%</div>
                </div>
                <div className="w-full bg-blue-200 dark:bg-blue-900/50 h-px my-4" />
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-xl font-bold text-blue-800 dark:text-blue-200">Major Exam</div>
                  </div>
                  <div className="text-2xl font-black text-blue-700 dark:text-blue-300">40%</div>
                </div>
              </div>
              <h3 className="text-xl font-bold text-foreground">Term Requirements</h3>
              <p className="text-muted-foreground leading-relaxed text-base">
                Instructors are required to administer a <strong>minimum of two (2) quizzes</strong> before the Midterm Examination.
              </p>
              <p className="text-muted-foreground leading-relaxed text-base">
                When setting up your gradebook columns, ensure your <strong>Class Standing</strong> (Quizzes, Attendance, Performance Tasks) totals 60%, and your custom <strong>Major Exam</strong> column is set to 40%.
              </p>
            </div>
          )}

          {tutorialStep === 3 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
               <div className="grid grid-cols-2 gap-3 mb-6">
                 <div className="bg-indigo-50 dark:bg-indigo-950/20 rounded-xl p-5 border border-indigo-100 dark:border-indigo-900/50">
                    <div className="font-bold text-indigo-700 dark:text-indigo-400 mb-2">Comprehensive</div>
                    <div className="text-sm text-indigo-600/80 dark:text-indigo-300/80 mb-3">Tests all topics from day one.</div>
                    <div className="bg-white dark:bg-black/20 rounded-md p-2 text-center text-xs font-mono font-bold text-indigo-800 dark:text-indigo-200">
                      1/3 Midterm + 2/3 Final
                    </div>
                 </div>
                 <div className="bg-purple-50 dark:bg-purple-950/20 rounded-xl p-5 border border-purple-100 dark:border-purple-900/50">
                    <div className="font-bold text-purple-700 dark:text-purple-400 mb-2">Non-Comprehensive</div>
                    <div className="text-sm text-purple-600/80 dark:text-purple-300/80 mb-3">Tests only new topics.</div>
                    <div className="bg-white dark:bg-black/20 rounded-md p-2 text-center text-xs font-mono font-bold text-purple-800 dark:text-purple-200">
                      50% Midterm + 50% Final
                    </div>
                 </div>
               </div>
              <h3 className="text-xl font-bold text-foreground">Final Grade Formula</h3>
              <p className="text-muted-foreground leading-relaxed text-base">
                At the start of the semester, you must agree with your class on the final exam coverage.
              </p>
              <p className="text-muted-foreground leading-relaxed text-base">
                If the final exam is <strong>Comprehensive</strong>, the system gives less weight to the final period alone because students are re-tested on midterm material. Otherwise, it is a straight <strong>50/50</strong> split.
              </p>
            </div>
          )}

          {tutorialStep === 4 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="h-40 bg-primary/5 rounded-xl flex items-center justify-center border border-primary/20 mb-6">
                <CheckCircleIcon className="size-16 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground">Quick Setup Templates</h3>
              <p className="text-muted-foreground leading-relaxed text-base">
                Ready to set up your gradebook? Choose a template below to automatically configure your weight percentages according to university policy.
              </p>
              <div className="grid gap-3 mt-6">
                <Button onClick={onLoadComprehensive} className="w-full justify-between" variant="outline">
                  Load Comprehensive Defaults
                  <ChevronRight className="size-4 opacity-50" />
                </Button>
                <Button onClick={onLoadNonComprehensive} className="w-full justify-between" variant="outline">
                  Load Non-Comprehensive Defaults
                  <ChevronRight className="size-4 opacity-50" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Footer */}
        <div className="flex justify-between items-center pt-4 pb-4 sm:pb-6 px-4 sm:px-6 mt-auto border-t shrink-0">
           <Button
              variant="ghost"
              disabled={tutorialStep === 1}
              onClick={onPrev}
              className="gap-1"
            >
              <ChevronLeft className="size-4" /> Previous
            </Button>
            
            {tutorialStep < 4 ? (
              <Button onClick={onNext} className="gap-1">
                Next <ChevronRight className="size-4" />
              </Button>
            ) : (
              <Button onClick={onFinish} variant="default">
                Finish
              </Button>
            )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
