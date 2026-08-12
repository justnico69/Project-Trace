import { SignupForm } from "@/components/signup-form"
import { GalleryVerticalEndIcon } from "lucide-react"
import { SectionService } from "@/lib/services/section.service"

export default async function SignupPage() {
  const sections = await SectionService.getSignupSections()

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-slate-50 p-6 md:p-10">
      <div className="flex w-full max-w-md flex-col gap-6">
        <SignupForm sections={sections} />
      </div>
    </div>
  )
}
