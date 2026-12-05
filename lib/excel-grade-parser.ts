const VALID_USTP_GRADES = new Set([
  '1.00', '1.25', '1.50', '1.75',
  '2.00', '2.25', '2.50', '2.75',
  '3.00', '3.25', '3.50', '3.75',
  '4.00', '5.00',
])

const VALID_REMARKS = new Set([
  'INC', 'DRP', 'W', 'FA', 'UW', 'NC', 'NG', 'N/A', 'PASSED', 'FAILED',
])

const HEADER_LABELS = new Set([
  'midterm', 'midterm grade', 'midterm grades',
  'final', 'final grade', 'final grades',
  'grade', 'grades', 'score', 'scores', 'rating', 'remarks',
])

/**
 * Normalizes a single pasted or typed grade value.
 * Accepts USTP point grades (1.00-5.00), standard remarks (INC, DRP, W, etc.),
 * or numeric scores (0-100). Returns `null` for blank input.
 */
export function normalizeGradeEntry(raw: string): { value: string | null; error: string | null } {
  const cleaned = raw.trim().replace(/%$/, '').trim()
  if (!cleaned || cleaned === '-') {
    return { value: null, error: null }
  }

  const upper = cleaned.toUpperCase()
  if (upper === 'INCOMPLETE') return { value: 'INC', error: null }
  if (upper === 'DROP' || upper === 'DROPPED') return { value: 'DRP', error: null }
  if (VALID_REMARKS.has(upper)) {
    return { value: upper, error: null }
  }

  // Handle comma decimals from localized Excel exports (e.g. "1,75" -> "1.75")
  const numericCandidate = /^-?\d+,\d+$/.test(cleaned) ? cleaned.replace(',', '.') : cleaned
  const num = Number(numericCandidate)
  if (!Number.isFinite(num)) {
    return { value: null, error: `Invalid grade "${cleaned}"` }
  }

  const twoDecimal = num.toFixed(2)
  if (VALID_USTP_GRADES.has(twoDecimal)) {
    return { value: twoDecimal, error: null }
  }

  if (num >= 0 && num <= 100) {
    const rounded = Math.round(num * 100) / 100
    return { value: String(rounded), error: null }
  }

  return { value: null, error: `Grade "${cleaned}" must be 0–100, 1.00–5.00, or a valid remark` }
}

/**
 * Extracts row lines from plain text, falling back to HTML table cells
 * (e.g. when Excel or Google Sheets provides `text/html` table markup).
 */
export function extractRowsFromClipboard(plainText: string, htmlText?: string): string[] {
  const normalizedPlain = plainText.trim()
  if (normalizedPlain) {
    const lines = plainText.split(/\r\n|\n|\r/)
    while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
      lines.pop()
    }
    if (lines.length > 1 || !htmlText) {
      return lines
    }
  }

  if (htmlText && /<tr[\s>]/i.test(htmlText)) {
    const rowMatches = htmlText.match(/<tr[\s\S]*?<\/tr>/gi) || []
    const extracted: string[] = []
    for (const rowHtml of rowMatches) {
      const cellMatches = rowHtml.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []
      if (cellMatches.length > 0) {
        const lastCell = cellMatches[cellMatches.length - 1]
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/gi, ' ')
          .trim()
        extracted.push(lastCell)
      }
    }
    while (extracted.length > 0 && extracted[extracted.length - 1].trim() === '') {
      extracted.pop()
    }
    if (extracted.length > 0) return extracted
  }

  return normalizedPlain ? [normalizedPlain] : []
}

export interface ColumnPasteResult {
  isMultiRow: boolean
  skippedHeader: boolean
  values: Array<string | null>
  errors: Array<{ rowOffset: number; raw: string; error: string }>
  truncatedCount: number
}

/**
 * Parses clipboard text copied from an Excel column.
 * Automatically skips a header cell on row 0 if present, strips trailing blank lines,
 * and supports filling down up to `availableRows`.
 */
export function parseColumnPaste(
  rawText: string,
  availableRows: number,
  htmlText?: string
): ColumnPasteResult {
  const rawLines = extractRowsFromClipboard(rawText, htmlText)
  if (rawLines.length === 0) {
    return { isMultiRow: false, skippedHeader: false, values: [], errors: [], truncatedCount: 0 }
  }

  let skippedHeader = false
  let lines = rawLines
  const firstCell = (rawLines[0].includes('\t') ? rawLines[0].split('\t').pop() ?? '' : rawLines[0])
    .trim()
    .toLowerCase()
  if (rawLines.length > 1 && HEADER_LABELS.has(firstCell)) {
    skippedHeader = true
    lines = rawLines.slice(1)
  }

  const isMultiRow = lines.length > 1 || skippedHeader
  const usableCount = Math.min(lines.length, Math.max(0, availableRows))
  const truncatedCount = Math.max(0, lines.length - usableCount)

  const values: Array<string | null> = []
  const errors: Array<{ rowOffset: number; raw: string; error: string }> = []

  for (let i = 0; i < usableCount; i++) {
    const rawCell = lines[i].includes('\t')
      ? (lines[i].split('\t').pop() ?? '')
      : lines[i]
    const parsed = normalizeGradeEntry(rawCell)
    if (parsed.error) {
      errors.push({ rowOffset: i, raw: rawCell.trim(), error: parsed.error })
      values.push(null)
    } else {
      values.push(parsed.value)
    }
  }

  return { isMultiRow, skippedHeader, values, errors, truncatedCount }
}
