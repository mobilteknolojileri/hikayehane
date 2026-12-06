export type LogFunction = (...data: unknown[]) => void;

/**
 * Builds the app's single error sink (D-28). It logs only in development
 * until a reporting target exists (D-29), and it never throws, so a failing
 * report can't mask the original error.
 */
export function createReportError(isDev: boolean, log: LogFunction): (error: unknown) => void {
  return (error) => {
    if (!isDev) {
      return;
    }
    try {
      log('[reportError]', error);
    } catch {
      // Reporting is best effort; the caller already handles the error.
    }
  };
}

// Reads `console.error` at call time, so later patches (LogBox, test spies) apply.
export const reportError = createReportError(__DEV__, (...data) => {
  console.error(...data);
});
