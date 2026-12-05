import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeGradeEntry, parseColumnPaste } from '../lib/excel-grade-parser'

test('normalizeGradeEntry handles USTP grades, remarks, percentages, and blanks', () => {
  assert.deepEqual(normalizeGradeEntry(''), { value: null, error: null })
  assert.deepEqual(normalizeGradeEntry('-'), { value: null, error: null })
  assert.deepEqual(normalizeGradeEntry('1.5'), { value: '1.50', error: null })
  assert.deepEqual(normalizeGradeEntry('3.5'), { value: '3.50', error: null })
  assert.deepEqual(normalizeGradeEntry('5'), { value: '5.00', error: null })
  assert.deepEqual(normalizeGradeEntry('inc'), { value: 'INC', error: null })
  assert.deepEqual(normalizeGradeEntry('drp'), { value: 'DRP', error: null })
  assert.deepEqual(normalizeGradeEntry('88.5%'), { value: '88.5', error: null })

  const invalid = normalizeGradeEntry('abc')
  assert.ok(invalid.error)

  const outOfRange = normalizeGradeEntry('105')
  assert.ok(outOfRange.error)
})

test('parseColumnPaste strips trailing Excel newline and supports multi-row fill-down', () => {
  const result = parseColumnPaste('1.25\r\n1.75\r\nINC\r\n', 5)
  assert.equal(result.isMultiRow, true)
  assert.deepEqual(result.values, ['1.25', '1.75', 'INC'])
  assert.equal(result.errors.length, 0)
  assert.equal(result.truncatedCount, 0)
})

test('parseColumnPaste truncates extra rows beyond available students and reports invalid cells', () => {
  const result = parseColumnPaste('1.50\r\nBAD\r\n2.00\r\n2.25\r\n', 3)
  assert.equal(result.isMultiRow, true)
  assert.equal(result.truncatedCount, 1)
  assert.equal(result.errors.length, 1)
  assert.equal(result.errors[0].rowOffset, 1)
})

test('parseColumnPaste flags single-line pastes as non-multi-row', () => {
  const result = parseColumnPaste('1.75\r\n', 5)
  assert.equal(result.isMultiRow, false)
  assert.deepEqual(result.values, ['1.75'])
})

test('parseColumnPaste reads an HTML-only Excel column and skips its header', () => {
  const html = '<table><tr><td>Midterm Grade</td></tr><tr><td>1.25</td></tr><tr><td>1.75</td></tr></table>'
  const result = parseColumnPaste('', 5, html)

  assert.equal(result.isMultiRow, true)
  assert.equal(result.skippedHeader, true)
  assert.deepEqual(result.values, ['1.25', '1.75'])
  assert.equal(result.errors.length, 0)
})
