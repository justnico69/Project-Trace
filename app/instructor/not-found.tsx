import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function InstructorNotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-4">
      <h2 className="text-4xl font-extrabold tracking-tight">404</h2>
      <p className="text-lg font-medium text-muted-foreground">Class section or template not found.</p>
      <p className="text-sm text-muted-foreground max-w-md">
        The requested resource does not exist or has been removed.
      </p>
      <Button render={<Link href="/instructor" />} className="mt-4">
        Return to Overview
      </Button>
    </div>
  )
}
