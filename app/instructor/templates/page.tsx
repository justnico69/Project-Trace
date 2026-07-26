import { getQuizTemplatesAction } from '@/app/actions/templates'
import { TemplateManager } from '@/components/template-manager'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const resolvedSearchParams = await searchParams
  const page = Number(resolvedSearchParams.page) || 1
  const res = await getQuizTemplatesAction({ page, pageSize: 20 })
  
  if (!res.success) {
    redirect('/login')
  }

  return (
    <div className="pb-6">
      <TemplateManager 
        templates={(res.data as any).data as any[]} 
        currentPage={page}
        totalPages={(res.data as any).totalPages}
      />
    </div>
  )
}
