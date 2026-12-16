import React, { useEffect, useMemo, useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { overrideSubmissionScoreAction } from '@/app/actions/gradebook'
import { toast } from 'sonner'
import type { SubmittedLink } from '@/lib/submission-links'
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CopyIcon,
  EyeIcon,
  ExternalLinkIcon,
  UsersIcon,
  UserIcon,
  ListIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react'

interface Submission {
  id: string
  score: number
  focusLost: boolean
  violationCount?: number
  totalMaxScore?: number
  pointsEarned?: number
  templateError?: boolean
  hasExternalLinkQuestion?: boolean
  createdAt: Date | string
  user: { universityId: string; name: string }
  quizTitle: string
  submittedLinks: SubmittedLink[]
  groupId?: string | null
  submissionGroup?: {
    submissions: {
      user: { universityId: string; name: string }
    }[]
  } | null
}

interface SubmissionsTableProps {
  submissions: Submission[]
  onSelectSubmission: (submissionId: string) => void
  onScoreUpdated: (submissionId: string, earnedPoints: number, scorePercent: number) => void
}

interface GroupItem {
  groupId: string
  primarySubmission: Submission
  members: { universityId: string; name: string }[]
  quizTitle: string
  submittedLinks: SubmittedLink[]
  hasExternalLinkQuestion?: boolean
  score: number
  pointsEarned: number
  totalMaxScore: number
  templateError?: boolean
  createdAt: Date | string
  violationCount: number
  focusLost: boolean
}

interface InlineScoreEditorProps {
  submissionId: string
  studentName: string
  score: number
  pointsEarned: number
  maxPoints: number
  groupId?: string | null
  onScoreUpdated: (submissionId: string, earnedPoints: number, scorePercent: number) => void
}

function InlineScoreEditor({
  submissionId,
  studentName,
  score,
  pointsEarned,
  maxPoints,
  groupId,
  onScoreUpdated,
}: InlineScoreEditorProps) {
  const [rawPoints, setRawPoints] = useState(String(pointsEarned))
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setRawPoints(String(pointsEarned))
  }, [pointsEarned])

  async function handleSave() {
    const points = Number(rawPoints)
    if (!rawPoints.trim() || !Number.isFinite(points) || points < 0 || points > maxPoints) {
      toast.error(`Enter a score between 0 and ${maxPoints}`)
      return
    }

    const scorePercent = (points / maxPoints) * 100
    setIsSaving(true)
    try {
      const result = await overrideSubmissionScoreAction({ submissionId, score: scorePercent })
      if (!result.success) {
        toast.error(result.error)
        return
      }

      toast.success(groupId ? 'Group score updated' : 'Score updated')
      onScoreUpdated(submissionId, points, scorePercent)
    } catch {
      toast.error('Failed to save the score. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex items-center gap-1.5 min-w-[145px]">
      <Input
        type="number"
        min={0}
        max={maxPoints}
        step={0.5}
        value={rawPoints}
        onChange={(event) => setRawPoints(event.target.value)}
        onClick={(event) => event.stopPropagation()}
        aria-label={`Score for ${studentName}`}
        className="h-8 w-20 text-xs font-semibold"
      />
      <span className="text-xs text-muted-foreground whitespace-nowrap">/ {maxPoints}</span>
      <Button
        type="button"
        size="sm"
        className="h-8 px-2.5 text-xs"
        onClick={handleSave}
        disabled={isSaving}
      >
        {isSaving ? 'Saving' : 'Save'}
      </Button>
      <span className="sr-only">Current percentage: {Math.round(score)}%</span>
    </div>
  )
}

function SubmissionStudentName({
  submission,
  onReview,
}: {
  submission: Submission
  onReview: (submissionId: string) => void
}) {
  const link = submission.submittedLinks[0]
  if (link) {
    return (
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        title={`Open ${submission.user.name}'s submission: ${link.prompt}`}
        className="font-medium text-foreground hover:text-primary hover:underline"
        onClick={(event) => event.stopPropagation()}
      >
        {submission.user.name}
      </a>
    )
  }

  return (
    <button
      type="button"
      className="font-medium text-left text-foreground hover:text-primary hover:underline"
      onClick={() => onReview(submission.id)}
    >
      {submission.user.name}
    </button>
  )
}

function SubmittedLinksCell({
  links,
  hasExternalLinkQuestion = false,
}: {
  links: SubmittedLink[]
  hasExternalLinkQuestion?: boolean
}) {
  if (links.length === 0) {
    return (
      <span className="text-xs text-muted-foreground">
        {hasExternalLinkQuestion ? 'No link submitted' : '—'}
      </span>
    )
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Submission link copied')
    } catch {
      toast.error('Could not copy the submission link')
    }
  }

  return (
    <div className="space-y-1.5 min-w-[180px] max-w-[260px]">
      {links.map((link) => (
        <div key={`${link.prompt}-${link.url}`} className="flex items-center gap-1.5">
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`${link.prompt}: ${link.url}`}
            className="min-w-0 flex-1 truncate text-xs text-primary underline-offset-2 hover:underline"
          >
            <ExternalLinkIcon className="inline size-3 mr-1" />
            {link.url}
          </a>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 shrink-0"
            aria-label={`Copy link for ${link.prompt}`}
            title="Copy link"
            onClick={() => copyLink(link.url)}
          >
            <CopyIcon className="size-3.5" />
          </Button>
        </div>
      ))}
    </div>
  )
}

export function SubmissionsTable({ submissions, onSelectSubmission, onScoreUpdated }: SubmissionsTableProps) {
  const [searchQuery, setSearchQuery] = useState('')

  // Determine if this activity contains any group submissions
  const hasGroups = useMemo(() => {
    return submissions.some((s) => Boolean(s.groupId))
  }, [submissions])

  // Default to 'group' view if groups exist, otherwise 'list'
  const [viewMode, setViewMode] = useState<'list' | 'group'>(() => (hasGroups ? 'group' : 'list'))

  // Sort all submissions alphabetically by student name (A-Z)
  const sortedSubmissions = useMemo(() => {
    return [...submissions].sort((a, b) => {
      const nameA = a.user?.name || ''
      const nameB = b.user?.name || ''
      return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' })
    })
  }, [submissions])

  // Aggregate into Group items and Solo items
  const { groupItems, soloItems } = useMemo(() => {
    const groupsMap = new Map<string, GroupItem>()
    const solos: Submission[] = []

    for (const sub of sortedSubmissions) {
      if (sub.groupId) {
        if (!groupsMap.has(sub.groupId)) {
          // Initialize group with member list from submissionGroup or current user
          const rawMembers = sub.submissionGroup?.submissions?.map((s) => ({
            universityId: s.user.universityId,
            name: s.user.name,
          })) || [{ universityId: sub.user.universityId, name: sub.user.name }]

          const uniqueMembersMap = new Map<string, { universityId: string; name: string }>()
          rawMembers.forEach((m) => uniqueMembersMap.set(m.universityId, m))

          const maxPts = sub.totalMaxScore || 10
          const earnedPts = sub.pointsEarned ?? Math.round((sub.score / 100) * maxPts)
          const vCount = sub.violationCount || (sub.focusLost ? 1 : 0)

          groupsMap.set(sub.groupId, {
            groupId: sub.groupId,
            primarySubmission: sub,
            members: Array.from(uniqueMembersMap.values()),
            quizTitle: sub.quizTitle,
            submittedLinks: sub.submittedLinks,
            hasExternalLinkQuestion: sub.hasExternalLinkQuestion,
            score: sub.score,
            pointsEarned: earnedPts,
            totalMaxScore: maxPts,
            templateError: sub.templateError,
            createdAt: sub.createdAt,
            violationCount: vCount,
            focusLost: sub.focusLost,
          })
        } else {
          // Group already registered: ensure this member is included and track highest violation count
          const existing = groupsMap.get(sub.groupId)!
          if (!existing.members.some((m) => m.universityId === sub.user.universityId)) {
            existing.members.push({
              universityId: sub.user.universityId,
              name: sub.user.name,
            })
          }
          const vCount = sub.violationCount || (sub.focusLost ? 1 : 0)
          if (vCount > existing.violationCount) {
            existing.violationCount = vCount
          }
          if (sub.focusLost) {
            existing.focusLost = true
          }
        }
      } else {
        solos.push(sub)
      }
    }

    // Sort groups by earliest creation or primary student name
    const sortedGroups = Array.from(groupsMap.values()).sort((a, b) => {
      const nameA = a.members[0]?.name || ''
      const nameB = b.members[0]?.name || ''
      return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' })
    })

    return {
      groupItems: sortedGroups,
      soloItems: solos,
    }
  }, [sortedSubmissions])

  // Filter for List View based on searchQuery
  const filteredListSubmissions = useMemo(() => {
    if (!searchQuery.trim()) return sortedSubmissions
    const q = searchQuery.toLowerCase().trim()
    return sortedSubmissions.filter(
      (s) =>
        s.user.name.toLowerCase().includes(q) ||
        s.user.universityId.toLowerCase().includes(q) ||
        s.quizTitle.toLowerCase().includes(q)
    )
  }, [sortedSubmissions, searchQuery])

  // Filter for Group View based on searchQuery
  const filteredGroupItems = useMemo(() => {
    if (!searchQuery.trim()) return groupItems
    const q = searchQuery.toLowerCase().trim()
    return groupItems.filter((g) =>
      g.members.some(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.universityId.toLowerCase().includes(q)
      )
    )
  }, [groupItems, searchQuery])

  const filteredSoloItems = useMemo(() => {
    if (!searchQuery.trim()) return soloItems
    const q = searchQuery.toLowerCase().trim()
    return soloItems.filter(
      (s) =>
        s.user.name.toLowerCase().includes(q) ||
        s.user.universityId.toLowerCase().includes(q)
    )
  }, [soloItems, searchQuery])

  if (submissions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <CheckCircleIcon className="size-10 text-muted-foreground mb-3" />
        <p className="font-medium text-muted-foreground">No submissions yet</p>
        <p className="text-sm text-muted-foreground">Student submissions will appear here.</p>
      </div>
    )
  }

  const totalGroupedStudents = groupItems.reduce((acc, g) => acc + g.members.length, 0)

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Search + View Mode Toggle + Counts */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2 border-b border-border/40">
        <div className="flex items-center gap-2 flex-1 max-w-sm">
          <div className="relative w-full">
            <SearchIcon className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by student name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-xs bg-muted/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          {/* Group and Solo Counters */}
          <div className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground mr-1">
            {groupItems.length > 0 && (
              <Badge variant="outline" className="text-[11px] h-6 px-2 gap-1 font-normal bg-blue-50/50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900/40">
                <UsersIcon className="size-3" />
                {groupItems.length} {groupItems.length === 1 ? 'Group' : 'Groups'} ({totalGroupedStudents})
              </Badge>
            )}
            {soloItems.length > 0 && (
              <Badge variant="outline" className="text-[11px] h-6 px-2 gap-1 font-normal text-muted-foreground">
                <UserIcon className="size-3" />
                {soloItems.length} Solo
              </Badge>
            )}
          </div>

          {/* View Mode Switcher */}
          <div className="inline-flex rounded-lg p-0.5 bg-muted/60 border border-border/40">
            <Button
              type="button"
              variant={viewMode === 'group' ? 'default' : 'ghost'}
              size="sm"
              className={`h-7 px-2.5 text-xs gap-1.5 rounded-md transition-all ${
                viewMode === 'group' ? 'shadow-xs font-semibold' : 'text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => setViewMode('group')}
            >
              <UsersIcon className="size-3.5" />
              <span>Group View</span>
              {groupItems.length > 0 && (
                <span className="ml-1 text-[10px] opacity-80">({groupItems.length})</span>
              )}
            </Button>
            <Button
              type="button"
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              className={`h-7 px-2.5 text-xs gap-1.5 rounded-md transition-all ${
                viewMode === 'list' ? 'shadow-xs font-semibold' : 'text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => setViewMode('list')}
            >
              <ListIcon className="size-3.5" />
              <span>List View</span>
              <span className="ml-1 text-[10px] opacity-80">({sortedSubmissions.length})</span>
            </Button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          1. GROUP VIEW: Consolidated rows per group with joint scoring
         ========================================================================= */}
      {viewMode === 'group' ? (
        <div className="space-y-6">
          {groupItems.length === 0 && soloItems.length > 0 && (
            <div className="p-4 rounded-xl border border-blue-200/60 bg-blue-50/40 dark:bg-blue-950/20 dark:border-blue-900/40 text-xs text-blue-800 dark:text-blue-300 flex items-center gap-2">
              <UserIcon className="size-4 shrink-0 text-blue-600" />
              <span>
                All <strong>{soloItems.length}</strong> students submitted individually (Solo). No group submissions were detected.
              </span>
            </div>
          )}

          {/* Group Submissions Table */}
          {groupItems.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UsersIcon className="size-4 text-blue-600 dark:text-blue-400" />
                  <h4 className="text-sm font-semibold text-foreground">
                    Group Submissions ({filteredGroupItems.length})
                  </h4>
                </div>
                <span className="text-xs text-muted-foreground">
                  Clicking a group grades all members simultaneously.
                </span>
              </div>

              {filteredGroupItems.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground border rounded-lg bg-muted/10">
                  No groups match your search query.
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="w-[100px]">Team</TableHead>
                        <TableHead>Group Members</TableHead>
                        <TableHead>Activity</TableHead>
                        <TableHead>Submitted Link</TableHead>
                        <TableHead>Shared Score</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead>Audit Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredGroupItems.map((group, idx) => {
                        const suggestedDeduction = Math.floor(group.violationCount / 3)

                        return (
                          <TableRow
                            key={group.groupId}
                            className="hover:bg-muted/60 transition-colors group"
                          >
                            <TableCell className="font-semibold">
                              <Badge
                                variant="outline"
                                className="font-bold text-xs bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300"
                              >
                                Group {idx + 1}
                              </Badge>
                            </TableCell>

                            <TableCell>
                              <div className="flex flex-col gap-1.5 py-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {group.members.map((m) => (
                                    <span
                                      key={m.universityId}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-muted/60 border border-border/60 font-medium"
                                    >
                                      <UserIcon className="size-3 text-muted-foreground" />
                                      {group.submittedLinks[0] ? (
                                        <a
                                          href={group.submittedLinks[0].url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-foreground hover:text-primary hover:underline"
                                          title={`Open group submission: ${group.submittedLinks[0].prompt}`}
                                        >
                                          {m.name}
                                        </a>
                                      ) : (
                                        <span className="text-foreground">{m.name}</span>
                                      )}
                                      <span className="text-[10px] font-mono text-muted-foreground">
                                        ({m.universityId})
                                      </span>
                                    </span>
                                  ))}
                                </div>
                                <span className="text-[11px] text-muted-foreground">
                                  {group.members.length} member{group.members.length > 1 ? 's' : ''} submitted jointly
                                </span>
                              </div>
                            </TableCell>

                            <TableCell className="text-muted-foreground text-xs font-medium">
                              {group.quizTitle}
                            </TableCell>

                            <TableCell>
                              <SubmittedLinksCell
                                links={group.submittedLinks}
                                hasExternalLinkQuestion={group.hasExternalLinkQuestion}
                              />
                            </TableCell>

                            <TableCell onClick={(e) => e.stopPropagation()}>
                              <InlineScoreEditor
                                submissionId={group.primarySubmission.id}
                                studentName={`Group ${idx + 1}`}
                                score={group.score}
                                pointsEarned={group.pointsEarned}
                                maxPoints={group.totalMaxScore}
                                groupId={group.groupId}
                                onScoreUpdated={onScoreUpdated}
                              />
                              {group.templateError && (
                                <span className="mt-1 block text-[10px] text-destructive">Template error; using 10-point scale</span>
                              )}
                            </TableCell>

                            <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                              {new Date(group.createdAt).toLocaleDateString()},{' '}
                              {new Date(group.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                            </TableCell>

                            <TableCell onClick={(e) => e.stopPropagation()}>
                              {group.violationCount === 0 ? (
                                <Badge variant="secondary" className="gap-1 bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400 border-green-200">
                                  <CheckCircleIcon className="size-3" />
                                  Clean (0 Exits)
                                </Badge>
                              ) : (
                                <Tooltip>
                                  <TooltipTrigger>
                                    <Badge variant="outline" className="gap-1 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200 font-semibold cursor-help">
                                      <AlertTriangleIcon className="size-3 text-amber-500" />
                                      {group.violationCount} Exit{group.violationCount > 1 ? 's' : ''}
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="max-w-xs text-xs space-y-1 bg-card text-card-foreground border p-2.5">
                                    <p className="font-semibold text-amber-600">
                                      {group.violationCount} Exits recorded across team
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                      Suggested deduction: -{suggestedDeduction} pt
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </TableCell>

                            <TableCell className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs gap-1.5"
                                onClick={() => onSelectSubmission(group.primarySubmission.id)}
                              >
                                Review Group
                                <EyeIcon className="size-3" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}

          {/* Solo Submissions Section */}
          {soloItems.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between border-t pt-4">
                <div className="flex items-center gap-2">
                  <UserIcon className="size-4 text-muted-foreground" />
                  <h4 className="text-sm font-semibold text-foreground">
                    Individual / Solo Submissions ({filteredSoloItems.length})
                  </h4>
                </div>
                <span className="text-xs text-muted-foreground">
                  Students who submitted individually without partners
                </span>
              </div>

              {filteredSoloItems.length === 0 ? (
                <div className="text-center py-6 text-sm text-muted-foreground border rounded-lg bg-muted/10">
                  No solo submissions match your search query.
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead>Student ID</TableHead>
                        <TableHead>Student Name</TableHead>
                        <TableHead>Activity</TableHead>
                        <TableHead>Submitted Link</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead>Security Audit</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSoloItems.map((sub) => {
                        const vCount = sub.violationCount || (sub.focusLost ? 1 : 0)
                        const maxPts = sub.totalMaxScore || 10
                        const earnedPts = sub.pointsEarned ?? Math.round((sub.score / 100) * maxPts)

                        return (
                          <TableRow
                            key={sub.id}
                            className="hover:bg-muted/60 transition-colors group"
                          >
                            <TableCell className="font-mono text-xs font-medium">
                              {sub.user.universityId}
                            </TableCell>
                            <TableCell className="text-sm">
                              <SubmissionStudentName submission={sub} onReview={onSelectSubmission} />
                            </TableCell>
                            <TableCell className="text-muted-foreground text-xs">
                              {sub.quizTitle}
                            </TableCell>
                            <TableCell>
                              <SubmittedLinksCell
                                links={sub.submittedLinks}
                                hasExternalLinkQuestion={sub.hasExternalLinkQuestion}
                              />
                            </TableCell>
                            <TableCell onClick={(e) => e.stopPropagation()}>
                              <InlineScoreEditor
                                submissionId={sub.id}
                                studentName={sub.user.name}
                                score={sub.score}
                                pointsEarned={earnedPts}
                                maxPoints={maxPts}
                                groupId={sub.groupId}
                                onScoreUpdated={onScoreUpdated}
                              />
                            </TableCell>
                            <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                              {new Date(sub.createdAt).toLocaleDateString()},{' '}
                              {new Date(sub.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                            </TableCell>
                            <TableCell onClick={(e) => e.stopPropagation()}>
                              {vCount === 0 ? (
                                <Badge variant="secondary" className="gap-1 bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400 border-green-200">
                                  <CheckCircleIcon className="size-3" /> Clean
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="gap-1 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200 font-semibold">
                                  <AlertTriangleIcon className="size-3 text-amber-500" /> {vCount} Exit{vCount > 1 ? 's' : ''}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs gap-1.5"
                                onClick={() => onSelectSubmission(sub.id)}
                              >
                                Review
                                <EyeIcon className="size-3" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* =========================================================================
            2. LIST VIEW: Alphabetical list matching official class roster
           ========================================================================= */
        <div className="rounded-lg border overflow-hidden">
          {filteredListSubmissions.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              No submissions match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Quiz</TableHead>
                  <TableHead>Submitted Link</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>
                    <Tooltip>
                      <TooltipTrigger className="flex items-center gap-1 cursor-help">
                        <AlertTriangleIcon className="size-3.5 text-amber-500" />
                        Security & Focus Audit
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs bg-card text-card-foreground border shadow-md p-3">
                        Tracks exact fulltab exits. Hover over flagged badges to view deduction recommendations.
                      </TooltipContent>
                    </Tooltip>
                  </TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredListSubmissions.map((sub) => {
                  const vCount = sub.violationCount || (sub.focusLost ? 1 : 0)
                  const suggestedDeduction = Math.floor(vCount / 3)
                  const maxPts = sub.totalMaxScore || 10
                  const earnedPts = sub.pointsEarned ?? Math.round((sub.score / 100) * maxPts)

                  return (
                    <TableRow
                      key={sub.id}
                      className="hover:bg-muted/60 transition-colors group"
                    >
                      <TableCell className="font-mono text-sm group-hover:text-primary font-medium transition-colors">
                        {sub.user.universityId}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        <div className="flex items-center gap-2">
                          <SubmissionStudentName submission={sub} onReview={onSelectSubmission} />
                          {sub.groupId && (
                            <Tooltip>
                              <TooltipTrigger>
                                <Badge variant="outline" className="text-[10px] h-5 px-1.5 gap-1 bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900/50">
                                  <UsersIcon className="size-3" /> Group
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="text-xs font-semibold mb-1">Group Members:</div>
                                <ul className="text-xs space-y-0.5">
                                  {sub.submissionGroup?.submissions.map((s: any) => (
                                    <li key={s.user.universityId}>• {s.user.name}</li>
                                  ))}
                                </ul>
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{sub.quizTitle}</TableCell>
                      <TableCell>
                        <SubmittedLinksCell
                          links={sub.submittedLinks}
                          hasExternalLinkQuestion={sub.hasExternalLinkQuestion}
                        />
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <InlineScoreEditor
                          submissionId={sub.id}
                          studentName={sub.user.name}
                          score={sub.score}
                          pointsEarned={earnedPts}
                          maxPoints={maxPts}
                          groupId={sub.groupId}
                          onScoreUpdated={onScoreUpdated}
                        />
                        {sub.templateError && (
                          <span className="mt-1 block text-[10px] text-destructive">Template error; using 10-point scale</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                        {new Date(sub.createdAt).toLocaleDateString()}, {new Date(sub.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        {vCount === 0 ? (
                          <Badge variant="secondary" className="gap-1 bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400 border-green-200">
                            <CheckCircleIcon className="size-3" />
                            Clean (0 Exits)
                          </Badge>
                        ) : (
                          <Tooltip>
                            <TooltipTrigger>
                              <Badge variant="outline" className="gap-1 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200 font-semibold cursor-help">
                                <AlertTriangleIcon className="size-3 text-amber-500" />
                                {vCount} Exit{vCount > 1 ? 's' : ''} (Flagged)
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-xs text-xs space-y-1.5 bg-card text-card-foreground border border-border shadow-xl p-3">
                              <p className="font-semibold text-amber-600 dark:text-amber-400">
                                {vCount} Fulltab Exit{vCount > 1 ? 's' : ''} Recorded
                              </p>
                              <p className="text-card-foreground/80 leading-normal">
                                💡 <strong>Hint:</strong> Standard conduct recommendation is to deduct 1 pt per 3 exits (e.g. -{suggestedDeduction} pt{suggestedDeduction === 1 ? '' : 's'} suggested). Use the edit icon next to the score to finalize.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs gap-1.5"
                          onClick={() => onSelectSubmission(sub.id)}
                        >
                          Review
                          <EyeIcon className="size-3" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>
      )}
    </div>
  )
}

