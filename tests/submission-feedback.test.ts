import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  hasStudentSubmissionFeedback,
  getStudentSubmissionFeedback,
  hasExactlyOneFeedbackTarget,
  normalizeSubmissionFeedback,
} from '../lib/submission-feedback'

test('feedback target validation requires exactly one individual or group target', () => {
  assert.equal(hasExactlyOneFeedbackTarget('submission-1', null), true)
  assert.equal(hasExactlyOneFeedbackTarget(null, 'group-1'), true)
  assert.equal(hasExactlyOneFeedbackTarget(null, null), false)
  assert.equal(hasExactlyOneFeedbackTarget('submission-1', 'group-1'), false)
})

test('feedback normalization trims comments and treats blank text as cleared', () => {
  assert.equal(normalizeSubmissionFeedback('  Review the final step.  '), 'Review the final step.')
  assert.equal(normalizeSubmissionFeedback('  '), null)
  assert.equal(normalizeSubmissionFeedback(null), null)
})

test('student feedback includes only their own comment and same-activity group feedback', () => {
  assert.deepEqual(
    getStudentSubmissionFeedback({
      submissionActivityId: 'activity-1',
      groupActivityId: 'activity-1',
      individualFeedback: 'Check the explanation.',
      groupFeedback: 'Review the shared calculation.',
    }),
    {
      submissionFeedback: 'Check the explanation.',
      groupFeedback: 'Review the shared calculation.',
    }
  )

  assert.deepEqual(
    getStudentSubmissionFeedback({
      submissionActivityId: 'activity-1',
      groupActivityId: 'activity-2',
      individualFeedback: 'Private note.',
      groupFeedback: 'Other activity note.',
    }),
    {
      submissionFeedback: 'Private note.',
      groupFeedback: null,
    }
  )
})

test('feedback indicator requires a private comment or a same-activity group comment', () => {
  assert.equal(hasStudentSubmissionFeedback({
    submissionActivityId: 'activity-1',
    hasIndividualFeedback: true,
    hasGroupFeedback: false,
  }), true)
  assert.equal(hasStudentSubmissionFeedback({
    submissionActivityId: 'activity-1',
    hasIndividualFeedback: false,
    groupActivityId: 'activity-1',
    hasGroupFeedback: true,
  }), true)
  assert.equal(hasStudentSubmissionFeedback({
    submissionActivityId: 'activity-1',
    hasIndividualFeedback: false,
    groupActivityId: 'activity-2',
    hasGroupFeedback: true,
  }), false)
})
