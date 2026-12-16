import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildStudentActivityRows,
  getVisiblePeriodFeedback,
  summarizeGradeFeedbackActivities,
  type GradeFeedbackActivity,
} from '../lib/grade-feedback'

const activities: GradeFeedbackActivity[] = [
  {
    id: 'missing-midterm',
    sectionId: 'section-1',
    period: 'MIDTERM',
    title: 'Midterm Quiz',
    submissions: [],
  },
  {
    id: 'zero-midterm',
    sectionId: 'section-1',
    period: 'MIDTERM',
    title: 'Logic Quiz',
    submissions: [{ score: 0 }],
  },
  {
    id: 'passed-midterm',
    sectionId: 'section-1',
    period: 'MIDTERM',
    title: 'Practice Quiz',
    submissions: [{ score: 82 }],
  },
  {
    id: 'missing-final',
    sectionId: 'section-1',
    period: 'FINAL',
    title: 'Final Project',
    submissions: [],
  },
  {
    id: 'other-section',
    sectionId: 'section-2',
    period: 'MIDTERM',
    title: 'Other Section Quiz',
    submissions: [],
  },
]

test('buildStudentActivityRows includes missing activities and submitted scores', () => {
  assert.deepEqual(
    buildStudentActivityRows(
      [
        { id: 'quiz-1', title: 'Quiz 1', period: 'MIDTERM' },
        { id: 'quiz-2', title: 'Quiz 2', period: 'FINAL' },
      ],
      [{ activityId: 'quiz-1', score: 0 }]
    ),
    [
      {
        id: 'quiz-1',
        title: 'Quiz 1',
        period: 'MIDTERM',
        submitted: true,
        score: 0,
      },
      {
        id: 'quiz-2',
        title: 'Quiz 2',
        period: 'FINAL',
        submitted: false,
        score: null,
      },
    ]
  )
})

test('summarizeGradeFeedbackActivities groups missing and zero-score activities by section and period', () => {
  assert.deepEqual(
    summarizeGradeFeedbackActivities(activities, 'section-1', 'MIDTERM'),
    {
      missingActivities: [{ id: 'missing-midterm', title: 'Midterm Quiz' }],
      zeroScoreActivities: [{ id: 'zero-midterm', title: 'Logic Quiz' }],
    }
  )
})

test('getVisiblePeriodFeedback hides draft feedback until the period is posted', () => {
  assert.equal(getVisiblePeriodFeedback('Review loops before the final.', false), null)
  assert.equal(getVisiblePeriodFeedback('Review loops before the final.', true), 'Review loops before the final.')
  assert.equal(getVisiblePeriodFeedback(null, true), null)
})
