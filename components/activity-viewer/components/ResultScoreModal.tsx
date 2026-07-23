import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { CheckIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface ResultScoreModalProps {
  open: boolean
  resultScore: number | null
}

export function ResultScoreModal({ open, resultScore }: ResultScoreModalProps) {
  const router = useRouter()

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md text-center" showCloseButton={false}>
        <div className="flex justify-center mb-4 mt-6">
          <div className="size-20 bg-green-100 rounded-full flex items-center justify-center">
            <CheckIcon className="size-10 text-green-600" />
          </div>
        </div>
        <DialogTitle className="text-2xl font-bold">Quiz Submitted!</DialogTitle>
        <DialogDescription className="text-base text-muted-foreground">
          You have successfully completed this quiz.
        </DialogDescription>
        
        <div className="my-8">
          {resultScore !== null ? (
            <div className="space-y-2">
              <div className="text-6xl font-black text-primary">{Math.round(resultScore)}%</div>
              <p className="text-sm text-muted-foreground font-medium">Auto-Graded Score</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-lg font-medium">Pending Manual Grading</div>
              <p className="text-sm text-muted-foreground">This quiz contains questions that require your instructor&apos;s review.</p>
            </div>
          )}
        </div>
        
        <DialogFooter className="sm:justify-center pt-4 border-t">
          <Button size="lg" className="w-full" onClick={() => {
            router.push('/student')
            router.refresh()
          }}>
            Return to Dashboard
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
