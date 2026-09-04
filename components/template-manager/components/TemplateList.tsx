import React from 'react'
import { Button } from '@/components/ui/button'
import { FileCodeIcon, Edit2Icon, TrashIcon, UsersIcon, ClockIcon } from 'lucide-react'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Template } from '../../template-manager'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

interface TemplateListProps {
  templates: Template[]
  groupedTemplates: {
    groups: Record<string, Template[]>
    sortedKeys: string[]
    others: Template[]
  }
  currentPage: number
  totalPages: number
  onOpenEdit: (t: Template) => void
  onDelete: (id: string) => void
}

export function TemplateList({
  templates,
  groupedTemplates,
  currentPage,
  totalPages,
  onOpenEdit,
  onDelete
}: TemplateListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  function renderTemplateCard(t: Template) {
    return (
      <div key={t.id} className="group rounded-xl border border-border/40 bg-card text-card-foreground shadow-2xs flex flex-col hover:border-border/80 hover:shadow-xs transition-all">
        <div className="p-4 flex-1">
          <h3 className="font-semibold text-base mb-1 tracking-tight">{t.title}</h3>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{t.description || 'No description provided.'}</p>
          <div className="mt-3 flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium text-muted-foreground bg-muted/40">
              {t.questions?.length ?? 0} Questions
            </div>
            {t.timingMode === 'entire_quiz' && (() => {
              const sec = t.typeTimers?.['entire_quiz'] || 5400
              const h = Math.floor(sec / 3600)
              const m = Math.floor((sec % 3600) / 60)
              const label = h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''} Exam` : `${m}m Exam`
              return (
                <div className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium text-amber-700 bg-amber-500/10 border border-amber-500/20 dark:text-amber-400">
                  <ClockIcon className="size-3" /> {label}
                </div>
              )
            })()}
            {t.allowGroupSubmission && (
              <div className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium text-primary bg-primary/10 border border-primary/20">
                <UsersIcon className="size-3" /> Group (Max {t.maxGroupSize || 4})
              </div>
            )}
          </div>
        </div>
        <div className="p-3 pt-0 flex justify-end gap-1.5 mt-auto">
          <Button variant="ghost" size="sm" className="h-8 text-xs px-2.5" onClick={() => onOpenEdit(t)}>
            <Edit2Icon className="size-3.5 mr-1.5" /> Edit
          </Button>
          <Button variant="ghost" size="sm" className="h-8 text-xs px-2.5 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" onClick={() => onDelete(t.id)}>
            <TrashIcon className="size-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>
    )
  }

  if (templates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center rounded-xl bg-muted/20">
        <FileCodeIcon className="size-10 text-muted-foreground mb-3 opacity-40" />
        <p className="font-medium text-base">No templates yet</p>
        <p className="text-xs text-muted-foreground mt-1">Create your first classwork template to deploy to your sections.</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {groupedTemplates.sortedKeys.map(weekKey => (
        <div key={weekKey} className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div>
            {weekKey}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {groupedTemplates.groups[weekKey].map(renderTemplateCard)}
          </div>
        </div>
      ))}

      {groupedTemplates.others.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <div className="w-1.5 h-4 bg-muted-foreground/60 rounded-full"></div>
            Other Templates
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {groupedTemplates.others.map(renderTemplateCard)}
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="pt-8 pb-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => {
                    if (currentPage > 1) {
                      const params = new URLSearchParams(searchParams.toString())
                      params.set('page', (currentPage - 1).toString())
                      router.push(pathname + '?' + params.toString())
                    }
                  }}
                  className={currentPage <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
              <PaginationItem>
                <span className="text-sm font-medium px-4">Page {currentPage} of {totalPages}</span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext 
                  onClick={() => {
                    if (currentPage < totalPages) {
                      const params = new URLSearchParams(searchParams.toString())
                      params.set('page', (currentPage + 1).toString())
                      router.push(pathname + '?' + params.toString())
                    }
                  }}
                  className={currentPage >= totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  )
}
