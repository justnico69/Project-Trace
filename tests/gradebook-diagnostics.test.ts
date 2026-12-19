import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getGradebookDiagnosticError } from '../lib/gradebook-diagnostics'

test('gradebook diagnostic errors retain safe error names, codes, and messages', () => {
  const error = Object.assign(new Error('Column was not found'), { code: 'P2022' })
  assert.deepEqual(getGradebookDiagnosticError(error), {
    name: 'Error',
    code: 'P2022',
    message: 'Column was not found',
  })
})

test('gradebook diagnostic errors redact connection URLs and secret assignments', () => {
  const details = getGradebookDiagnosticError(
    new Error('Failed postgres://user:password@db.example/app?token=abc password=topsecret')
  )

  assert.equal(details.message.includes('db.example'), false)
  assert.equal(details.message.includes('topsecret'), false)
  assert.equal(details.message.includes('[redacted-url]'), true)
  assert.equal(details.message.includes('password=[redacted]'), true)
})
