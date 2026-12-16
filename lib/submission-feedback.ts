export function hasExactlyOneFeedbackTarget(
  submissionId?: string | null,
  submissionGroupId?: string | null
): boolean {
  return Boolean(submissionId) !== Boolean(submissionGroupId)
}

export function normalizeSubmissionFeedback(comment: string | null | undefined): string | null {
  const normalized = comment?.trim()
  return normalized || null
}

export function hasStudentSubmissionFeedback(input: {
  submissionActivityId: string
  hasIndividualFeedback: boolean
  groupActivityId?: string | null
  hasGroupFeedback: boolean
}): boolean {
  return input.hasIndividualFeedback
    || (input.groupActivityId === input.submissionActivityId && input.hasGroupFeedback)
}

export function getStudentSubmissionFeedback(input: {
  submissionActivityId: string
  groupActivityId?: string | null
  individualFeedback?: string | null
  groupFeedback?: string | null
}) {
  return {
    submissionFeedback: normalizeSubmissionFeedback(input.individualFeedback),
    groupFeedback: input.groupActivityId === input.submissionActivityId
      ? normalizeSubmissionFeedback(input.groupFeedback)
      : null,
  }
}
