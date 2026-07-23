import React from 'react'
import { Button } from '@/components/ui/button'
import { ShieldAlertIcon, ShieldCheckIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

interface StartConfirmationModalProps {
  onStart: () => void
}

export function StartConfirmationModal({ onStart }: StartConfirmationModalProps) {
  const router = useRouter()

  return (
    <div className="max-w-xl mx-auto my-12 border rounded-2xl bg-card shadow-lg overflow-hidden select-none">
      <div className="bg-indigo-600 p-8 text-center text-white space-y-3">
        <ShieldAlertIcon className="size-16 mx-auto animate-pulse" />
        <h2 className="text-2xl font-bold tracking-tight">Secure Exam Protocol</h2>
        <p className="text-indigo-100 text-sm">
          This quiz is monitored under automated security settings.
        </p>
      </div>
      
      <div className="p-8 space-y-6">
        <div className="space-y-4">
          <h3 className="font-semibold text-lg border-b pb-2">Active Controls:</h3>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2.5">
              <span className="text-indigo-600 font-bold shrink-0 mt-0.5">•</span>
              <span><strong>Fullscreen Mode</strong>: The browser will lock to fullscreen. Exiting locks the quiz and logs a violation.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-indigo-600 font-bold shrink-0 mt-0.5">•</span>
              <span><strong>Tab & Focus Lock</strong>: Navigating away, opening new tabs, or swapping applications is prohibited.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-indigo-600 font-bold shrink-0 mt-0.5">•</span>
              <span><strong>Clipboard Protections</strong>: Text copy, cut, paste, and right-click menu options are disabled.</span>
            </li>
          </ul>
        </div>

        <div className="pt-2 border-t flex justify-end gap-3">
          <Button 
            variant="outline"
            onClick={() => router.push('/student')}
          >
            Cancel
          </Button>
          <Button 
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center gap-1.5"
            onClick={() => {
              document.documentElement.requestFullscreen().then(() => {
                onStart()
              }).catch(() => {
                toast.error("Could not enter fullscreen mode. Please enable fullscreen permission in your browser.")
              })
            }}
          >
            <ShieldCheckIcon className="size-4" /> Enter Secure Fullscreen & Begin
          </Button>
        </div>
      </div>
    </div>
  )
}
