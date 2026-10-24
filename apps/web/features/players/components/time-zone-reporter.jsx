"use client";

import { useEffect } from "react";

import { useReportTimeZone } from "@/features/players/api/use-report-time-zone";

/**
 * Reports the browser's time zone when it mounts, which in the root layout's
 * providers is once per full page load, and re-renders the page when the
 * server stored a new one.
 */
export const TimeZoneReporter = () => {
  const { mutate: reportTimeZone } = useReportTimeZone();

  useEffect(() => {
    reportTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, [reportTimeZone]);

  return null;
};
