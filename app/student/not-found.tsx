import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function StudentNotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-4">
      <h2 className="text-4xl font-extrabold tracking-tight">404</h2>
      <p className="text-lg font-medium text-muted-foreground">Resource or assignment not found.</p>
      <p className="text-sm text-muted-foreground max-w-md">
        The item you are looking for does not exist or you may not have permission to view it.
      </p>
      <Button render={<Link href="/student" />} className="mt-4">
        Return to Dashboard
      </Button>
    </div>
  )
}
