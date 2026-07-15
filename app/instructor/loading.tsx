import { Spinner } from "../../components/ui/spinner"

export default function InstructorLoading() {
  return (
    <div className="flex h-screen w-full items-center justify-center">
      <div className="flex flex-col items-center gap-2">
        <Spinner size="icon" className="text-primary" />
        <p className="text-sm text-muted-foreground animate-pulse">Loading data...</p>
      </div>
    </div>
  )
}
