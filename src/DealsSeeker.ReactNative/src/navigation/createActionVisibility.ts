/**
 * Shell-level Create action visibility (OFFERS.NAV.ADD.001-R3/R5).
 *
 * The Create action belongs to the Offers destination only. On Android the
 * Offers frames draw their own designed extended FAB in both presentations
 * (of_feed:i18_0 / of_map:i7_0), so the shared shell FAB must never render
 * there — otherwise the screen shows two Create affordances (APP.M3E.001).
 */
export interface ShellCreateActionInput {
  /** `Platform.OS` of the running app. */
  platform: string;
  /** Active Expo Router pathname. */
  pathname: string;
  /** Number of open sheets; the FAB stays hidden while one is up. */
  sheetCount: number;
}

export function shouldShowShellCreateAction({
  platform,
  pathname,
  sheetCount,
}: ShellCreateActionInput): boolean {
  if (!pathname.startsWith('/offers')) {
    return false;
  }
  if (platform === 'android') {
    return false;
  }
  return sheetCount === 0;
}
