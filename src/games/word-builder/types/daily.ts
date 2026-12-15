/** The daily-word streak: the last day (YYYY-MM-DD, local time) a daily round was finished, and how many days in a row. */
export type DailyStreak = {
  lastDate: string | null;
  streak: number;
  /** Every day (YYYY-MM-DD) a daily round was finished, oldest first, for the calendar. */
  days: string[];
};

/** One square of the streak calendar. */
export type CalendarDay = { date: string; played: boolean; today: boolean; future: boolean };

/** What the screens show about the daily word. */
export type DailyStatus = { streak: number; playedToday: boolean; calendar: CalendarDay[] };
