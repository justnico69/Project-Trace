export type GradebookDiagnosticStage = 'authorization' | 'enrollment' | 'save' | 'post'

export function getGradebookDiagnosticError(error: unknown) {
  const errorRecord = typeof error === 'object' && error !== null
    ? error as { name?: unknown; code?: unknown; message?: unknown }
    : null
  const rawMessage = error instanceof Error
    ? error.message
    : typeof errorRecord?.message === 'string'
      ? errorRecord.message
      : String(error)

  return {
    name: typeof errorRecord?.name === 'string' ? errorRecord.name : 'UnknownError',
    code: typeof errorRecord?.code === 'string' ? errorRecord.code : undefined,
    message: rawMessage
      .replace(/(?:postgres(?:ql)?|https?):\/\/[^\s"'`]+/gi, '[redacted-url]')
      .replace(/\b(password|passwd|secret|token|api[_-]?key)\s*[=:]\s*[^\s,;]+/gi, '$1=[redacted]'),
  }
}
