/**
 * Product identity and the launch date, shared by every app and package in the
 * workspace. Nothing else spells the name out: `guardrails/no-app-name-literals`
 * fails on it anywhere outside this package.
 */

/** The name people see: page titles, emails, the wordmark, better-auth's app name. */
export const APP_NAME = "hiighnoon";

/**
 * The hub's launch date, `YYYY-MM-DD`, where every game's schedule starts. A
 * placeholder Monday until the real date is set. Changing it means renaming
 * each schedule's files so that its first entry falls on the new date.
 */
export const LAUNCH_DATE = "2027-01-04";
