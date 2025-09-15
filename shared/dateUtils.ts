/**
 * Date utilities for StudyFlow - all dates use America/New_York timezone
 */

export const TIMEZONE = 'America/New_York';

/**
 * Get current date in America/New_York timezone as YYYY-MM-DD string
 */
export function getTodayString(): string {
  const now = new Date();
  return now.toLocaleDateString('en-CA', { timeZone: TIMEZONE }); // en-CA gives YYYY-MM-DD format
}

/**
 * Get current date object in America/New_York timezone
 */
export function getToday(): Date {
  const now = new Date();
  const nyString = now.toLocaleDateString('en-CA', { timeZone: TIMEZONE });
  return new Date(nyString + 'T12:00:00.000Z'); // Noon UTC for consistent date handling
}

/**
 * Convert date string to Date object for consistent timezone handling
 */
export function parseDateString(dateString: string): Date {
  return new Date(dateString + 'T12:00:00.000Z'); // Noon UTC avoids timezone issues
}

/**
 * Format date for display in America/New_York timezone
 */
export function formatDateDisplay(date: Date | string): string {
  const dateObj = typeof date === 'string' ? parseDateString(date) : date;
  return dateObj.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    timeZone: TIMEZONE
  });
}

/**
 * Format date for short display in America/New_York timezone
 */
export function formatDateShort(date: Date | string): string {
  const dateObj = typeof date === 'string' ? parseDateString(date) : date;
  return dateObj.toLocaleDateString('en-US', { 
    timeZone: TIMEZONE
  });
}

/**
 * Get day name for date in America/New_York timezone
 */
export function getDayName(date: Date | string): string {
  const dateObj = typeof date === 'string' ? parseDateString(date) : date;
  return dateObj.toLocaleDateString('en-US', { 
    weekday: 'long',
    timeZone: TIMEZONE
  });
}

/**
 * Add days to a date string and return new date string
 */
export function addDays(dateString: string, days: number): string {
  const date = parseDateString(dateString);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().split('T')[0];
}

/**
 * Check if a date string is today in America/New_York timezone
 */
export function isToday(dateString: string): boolean {
  return dateString === getTodayString();
}

/**
 * Get ISO timestamp for current time
 */
export function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

// PLANNING WINDOW UTILITIES for unified assignment date filtering

export interface PlanningWindowOptions {
  // Single date mode - provide anchor date
  anchor?: string | Date;
  // Range mode - provide start and end dates  
  range?: {
    start: string | Date;
    end: string | Date;
  };
  // How many days back to include overdue assignments (default: 30)
  overdueLookbackDays?: number;
  // How many days forward to include future assignments (default: 21) 
  futureHorizonDays?: number;
  // If true, respect exact boundaries without overdue lookback (default: false)
  strictMode?: boolean;
}

export interface PlanningWindow {
  pastLimit: Date;
  futureLimit: Date;
  mode: 'single' | 'range';
  includesOverdue: boolean;
}

/**
 * Compute unified planning window for assignment filtering
 * Ensures consistent date filtering across single-date and range modes
 */
export function computePlanningWindow(options: PlanningWindowOptions): PlanningWindow {
  const {
    anchor,
    range,
    overdueLookbackDays = 30,
    futureHorizonDays = 21,
    strictMode = false
  } = options;

  let pastLimit: Date;
  let futureLimit: Date;
  let mode: 'single' | 'range';
  let includesOverdue: boolean;

  if (range) {
    // Range mode: start,end dates provided
    mode = 'range';
    const startDate = new Date(range.start);
    const endDate = new Date(range.end);
    
    if (strictMode) {
      // Strict mode: respect exact boundaries
      pastLimit = startDate;
      futureLimit = endDate;
      includesOverdue = false;
    } else {
      // Default mode: include overdue lookback before range start
      pastLimit = new Date(startDate);
      pastLimit.setDate(startDate.getDate() - overdueLookbackDays);
      futureLimit = endDate;
      includesOverdue = true;
    }
    
    // Set futureLimit to end of day (23:59:59) to include assignments due anytime on endDate
    futureLimit.setHours(23, 59, 59, 999);
    
  } else if (anchor) {
    // Single date mode: anchor date provided
    mode = 'single';
    const anchorDate = new Date(anchor);
    
    if (strictMode) {
      // Strict mode: just the anchor date
      pastLimit = new Date(anchorDate);
      pastLimit.setHours(0, 0, 0, 0);
      futureLimit = new Date(anchorDate);
      futureLimit.setHours(23, 59, 59, 999);
      includesOverdue = false;
    } else {
      // Default mode: intelligent window sizing with overdue lookback
      pastLimit = new Date(anchorDate);
      pastLimit.setDate(anchorDate.getDate() - overdueLookbackDays);
      
      futureLimit = new Date(anchorDate);
      futureLimit.setDate(anchorDate.getDate() + futureHorizonDays);
      includesOverdue = true;
    }
    
  } else {
    throw new Error('Either anchor date or range must be provided');
  }

  return {
    pastLimit,
    futureLimit,
    mode,
    includesOverdue
  };
}

/**
 * Format date range for logging
 */
export function formatDateRange(window: PlanningWindow): string {
  const start = window.pastLimit.toISOString().split('T')[0];
  const end = window.futureLimit.toISOString().split('T')[0];
  const modeStr = window.mode === 'single' ? 'single-date' : 'range';
  const overdueStr = window.includesOverdue ? ' (including overdue)' : ' (strict mode)';
  return `${start} to ${end} (${modeStr}${overdueStr})`;
}