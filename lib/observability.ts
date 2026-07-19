export function reportServerActionError(scope: string, error: unknown) {
  console.error(`[${scope}]`, error);
}