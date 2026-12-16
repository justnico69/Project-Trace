import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractSubmittedLinks } from '../lib/submission-links'

test('extractSubmittedLinks returns safe external-link answers with their prompts', () => {
  assert.deepEqual(
    extractSubmittedLinks(
      [
        { id: 'document', type: 'EXTERNAL_LINK', prompt: 'Upload your report' },
        { id: 'essay', type: 'ESSAY', prompt: 'Explain your work' },
      ],
      {
        document: 'https://docs.example.com/report',
        essay: 'My response',
      }
    ),
    [{
      prompt: 'Upload your report',
      url: 'https://docs.example.com/report',
    }]
  )
})

test('extractSubmittedLinks ignores empty, malformed, and non-http links', () => {
  assert.deepEqual(
    extractSubmittedLinks(
      [
        { id: 'empty', type: 'EXTERNAL_LINK', prompt: 'Empty' },
        { id: 'unsafe', type: 'EXTERNAL_LINK', prompt: 'Unsafe' },
        { id: 'malformed', type: 'EXTERNAL_LINK', prompt: 'Malformed' },
      ],
      {
        empty: ' ',
        unsafe: 'javascript:alert(1)',
        malformed: 'not a URL',
      }
    ),
    []
  )
})
