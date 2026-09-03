import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ShieldAlertIcon, ShieldCheckIcon, SmartphoneIcon, AlertTriangleIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useIsMobile } from '@/hooks/use-mobile'
import { GroupPartnerSelector } from './GroupPartnerSelector'

interface StartConfirmationModalProps {
  onStart: () => void
  isSecure?: boolean
  latePenalty?: number
  activity?: any
  onPartnersSelected?: (partnerIds: string[]) => void
}

export function StartConfirmationModal({ onStart, isSecure = true, latePenalty = 0, activity, onPartnersSelected }: StartConfirmationModalProps) {
  const router = useRouter()
  const isMobile = useIsMobile()
  const [showGroupSelector, setShowGroupSelector] = useState(false)

  const isGroupAllowed = activity?.allowGroupSubmission === true

  const renderGroupSelector = () => {
    if (!isGroupAllowed) return null
    return (
      <div className="border-t pt-4">
        <button 
          onClick={() => setShowGroupSelector(!showGroupSelector)}
          className="flex items-center justify-between w-full p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors text-left"
        >
          <div>
            <div className="font-semibold text-sm">Submitting as a Group?</div>
            <div className="text-xs text-muted-foreground mt-0.5">Select partners who will share this submission and score.</div>
          </div>
          {showGroupSelector ? <ChevronUpIcon className="size-4 text-muted-foreground" /> : <ChevronDownIcon className="size-4 text-muted-foreground" />}
        </button>
        {showGroupSelector && (
          <div className="mt-3 p-1">
            <GroupPartnerSelector 
              activityId={activity.id} 
              maxGroupSize={activity.maxGroupSize || 4} 
              onSelectionChange={(ids) => onPartnersSelected?.(ids)} 
            />
          </div>
        )}
      </div>
    )
  }

  if (!isSecure) {
    return (
      <div className="max-w-xl mx-auto my-4 sm:my-8 md:my-12 border rounded-xl bg-card shadow-lg overflow-hidden select-none">
        <div className="bg-primary/10 border-b border-primary/20 p-5 sm:p-8 text-center text-foreground space-y-2 sm:space-y-3">
          <ShieldCheckIcon className="size-12 sm:size-16 mx-auto text-primary" />
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Open Assignment Protocol</h2>
          <p className="text-muted-foreground text-xs sm:text-sm">
            This activity is open-ended. You may use external IDEs, Google Docs, and web resources.
          </p>
        </div>
        
        <div className="p-4 sm:p-8 space-y-4 sm:space-y-6">
          <div className="space-y-3 sm:space-y-4">
            <h3 className="font-semibold text-base sm:text-lg border-b pb-2">Activity Guidelines:</h3>
            <ul className="space-y-2.5 sm:space-y-3 text-xs sm:text-sm text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✓</span>
                <span><strong>Tab & App Switching Allowed</strong>: You can switch windows to write code, create documents, or take screenshots.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✓</span>
                <span><strong>Clipboard Enabled</strong>: Pasting links and text into answers is fully allowed.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✓</span>
                <span><strong>No Fullscreen Lock</strong>: Browser remains in normal windowed mode.</span>
              </li>
            </ul>
          </div>

          {latePenalty > 0 && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangleIcon className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Late Submission Policy (-{latePenalty}%):</span> A {latePenalty}% proportional penalty will be deducted from your final earned score upon submission.
              </div>
            </div>
          )}

          {renderGroupSelector()}

          <div className="pt-3 border-t flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3">
            <Button 
              variant="outline"
              onClick={() => router.push('/student')}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button 
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-1.5 w-full sm:w-auto"
              onClick={onStart}
            >
              <ShieldCheckIcon className="size-4" /> Begin Assignment
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto my-4 sm:my-8 md:my-12 border rounded-xl bg-card shadow-lg overflow-hidden select-none">
      <div className="bg-primary/10 border-b border-primary/20 p-5 sm:p-8 text-center text-foreground space-y-2 sm:space-y-3">
        <ShieldAlertIcon className="size-12 sm:size-16 mx-auto text-primary animate-pulse" />
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Secure Exam Protocol</h2>
        <p className="text-muted-foreground text-xs sm:text-sm">
          This quiz is monitored under automated security settings.
        </p>
      </div>
      
      <div className="p-4 sm:p-8 space-y-4 sm:space-y-6">
        <div className="space-y-3 sm:space-y-4">
          <h3 className="font-semibold text-base sm:text-lg border-b pb-2">Active Security Controls:</h3>
          <ul className="space-y-2.5 sm:space-y-3 text-xs sm:text-sm text-muted-foreground">
            {isMobile ? (
              <li className="flex items-start gap-2.5">
                <SmartphoneIcon className="size-4 text-primary shrink-0 mt-0.5" />
                <span><strong>Mobile Focus Lock</strong>: Navigating away, switching apps, opening notifications, or locking your screen is logged as a violation.</span>
              </li>
            ) : (
              <li className="flex items-start gap-2.5">
                <span className="text-primary font-bold shrink-0 mt-0.5">•</span>
                <span><strong>Fullscreen Mode</strong>: The browser will lock to fullscreen. Exiting locks the quiz and logs a violation.</span>
              </li>
            )}
            <li className="flex items-start gap-2.5">
              <span className="text-primary font-bold shrink-0 mt-0.5">•</span>
              <span><strong>Tab & App Lock</strong>: Navigating away, opening new tabs, or swapping applications is prohibited.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-primary font-bold shrink-0 mt-0.5">•</span>
              <span><strong>Clipboard Protections</strong>: Text copy, cut, paste, and right-click menu options are disabled.</span>
            </li>
          </ul>
        </div>

        {latePenalty > 0 && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangleIcon className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Late Submission Policy (-{latePenalty}%):</span> A {latePenalty}% proportional penalty will be deducted from your final earned score upon submission.
            </div>
          </div>
        )}

        {renderGroupSelector()}

        <div className="pt-3 border-t flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3">
          <Button 
            variant="outline"
            onClick={() => router.push('/student')}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button 
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-1.5 w-full sm:w-auto"
            onClick={() => {
              if (isMobile) {
                if (document.documentElement.requestFullscreen) {
                  document.documentElement.requestFullscreen().catch(() => {}).finally(() => onStart())
                } else {
                  onStart()
                }
              } else {
                document.documentElement.requestFullscreen().then(() => {
                  onStart()
                }).catch(() => {
                  toast.error("Could not enter fullscreen mode. Please enable fullscreen permission in your browser.")
                })
              }
            }}
          >
            <ShieldCheckIcon className="size-4" /> {isMobile ? "Begin Secure Exam" : "Enter Secure Fullscreen & Begin"}
          </Button>
        </div>
      </div>
    </div>
  )
}
