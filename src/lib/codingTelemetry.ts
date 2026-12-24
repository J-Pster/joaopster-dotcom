// Pure data model for the Flight Recorder coding telemetry section.
// Merges WakaTime daily coding seconds with GitHub daily contributions into weekly buckets
// and derived cockpit metrics (weekday average, streaks, best day, lifetime estimate).
import { fmtSeconds, type WakatimeData } from './getWakatimeData.ts';
import type { GithubActivityData } from './githubActivity.ts';

export interface TelemetryDay {
  readonly date: string;
  readonly seconds: number;
  readonly commits: number;
}

export interface TelemetryWeek {
  readonly index: number;
  readonly startDate: string;
  readonly endDate: string;
  readonly rangeLabel: string;
  readonly monthLabel: string;
  readonly seconds: number;
  readonly hours: number;
  readonly commits: number;
  readonly activeDays: number;
  readonly dailyAvgSeconds: number;
  readonly peakDay: TelemetryDay | null;
}

export interface FlightRecorderTelemetry {
  readonly weeks: readonly TelemetryWeek[];
  readonly hasWakatime: boolean;
  readonly hasGithub: boolean;
  readonly totalText: string;
  readonly totalHoursRounded: number;
  readonly dailyAvgText: string;
  readonly weekdayAvgText: string;
  readonly totalCommits: number;
  readonly currentStreakDays: number;
  readonly longestStreakDays: number;
  readonly bestDay: TelemetryDay | null;
  readonly lifetimeHours: number;
  readonly preTrackedHours: number;
  readonly trackedPct: number;
  readonly maxWeekHours: number;
  readonly maxWeekCommits: number;
}

export const PRE_TRACKED_HOURS = 12480;
const MS_PER_DAY = 86_400_000;
const MAX_WEEKS = 52;

const toUtcDate = (iso: string): Date => new Date(`${iso}T00:00:00Z`);

const toIsoDate = (d: Date): string => d.toISOString().slice(0, 10);

function computeStreaks(days: readonly TelemetryDay[]): { current: number; longest: number } {
  let longest = 0;
  let run = 0;
  for (const day of days) {
    if (day.seconds > 0 || day.commits > 0) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }

  // Current streak counts backwards from the latest day (allowing today to still be 0 if yesterday was active).
  let current = 0;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].seconds === 0 && days[idx].commits === 0) {
    idx -= 1;
  }
  while (idx >= 0 && (days[idx].seconds > 0 || days[idx].commits > 0)) {
    current += 1;
    idx -= 1;
  }
  return { current, longest };
}

export function buildFlightRecorderTelemetry(
  wakatime: WakatimeData | undefined,
  github: GithubActivityData | undefined,
  locale: string,
): FlightRecorderTelemetry {
  const wakaMap = new Map<string, number>();
  for (const d of wakatime?.activity ?? []) {
    wakaMap.set(d.date, d.seconds);
  }

  const ghMap = new Map<string, number>();
  for (const d of github?.days ?? []) {
    ghMap.set(d.date, d.count);
  }

  const allDates = [...new Set([...wakaMap.keys(), ...ghMap.keys()])].sort();

  const mergedDays: TelemetryDay[] = [];
  if (allDates.length > 0) {
    const end = toUtcDate(allDates[allDates.length - 1]);
    const start = new Date(end.getTime() - (MAX_WEEKS * 7 - 1) * MS_PER_DAY);
    for (let t = start.getTime(); t <= end.getTime(); t += MS_PER_DAY) {
      const iso = toIsoDate(new Date(t));
      mergedDays.push({
        date: iso,
        seconds: wakaMap.get(iso) ?? 0,
        commits: ghMap.get(iso) ?? 0,
      });
    }
  }

  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
  const rangeFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' });

  const weeks: TelemetryWeek[] = [];
  for (let i = 0; i < mergedDays.length; i += 7) {
    const slice = mergedDays.slice(i, i + 7);
    if (slice.length === 0) continue;
    let seconds = 0;
    let commits = 0;
    let activeDays = 0;
    let peakDay: TelemetryDay | null = null;
    for (const day of slice) {
      seconds += day.seconds;
      commits += day.commits;
      if (day.seconds > 0 || day.commits > 0) activeDays += 1;
      if (
        !peakDay ||
        day.seconds > peakDay.seconds ||
        (day.seconds === peakDay.seconds && day.commits > peakDay.commits)
      ) {
        peakDay = day;
      }
    }
    const startD = toUtcDate(slice[0].date);
    const endD = toUtcDate(slice[slice.length - 1].date);
    const hours = Math.round((seconds / 3600) * 10) / 10;
    const denom = activeDays > 0 ? activeDays : slice.length;
    weeks.push({
      index: weeks.length,
      startDate: slice[0].date,
      endDate: slice[slice.length - 1].date,
      rangeLabel: `${rangeFmt.format(startD)} – ${rangeFmt.format(endD)}`,
      monthLabel: monthFmt.format(endD).replace('.', ''),
      seconds,
      hours,
      commits,
      activeDays,
      dailyAvgSeconds: Math.round(seconds / denom),
      peakDay: peakDay && (peakDay.seconds > 0 || peakDay.commits > 0) ? peakDay : null,
    });
  }

  let bestDay: TelemetryDay | null = null;
  let weekdaySeconds = 0;
  let weekdayActiveCount = 0;
  for (const day of mergedDays) {
    if (
      day.seconds > 0 &&
      (!bestDay || day.seconds > bestDay.seconds)
    ) {
      bestDay = day;
    }
    const dow = toUtcDate(day.date).getUTCDay();
    if (dow >= 1 && dow <= 5 && day.seconds > 0) {
      weekdaySeconds += day.seconds;
      weekdayActiveCount += 1;
    }
  }

  const totalCommits = weeks.reduce((sum, w) => sum + w.commits, 0);
  const { current: currentStreakDays, longest: longestStreakDays } = computeStreaks(mergedDays);

  const totalSeconds = wakatime?.totalSeconds ?? 0;
  const totalHoursRounded = Math.round(totalSeconds / 3600);
  const lifetimeHours = PRE_TRACKED_HOURS + totalHoursRounded;
  const trackedPct =
    lifetimeHours > 0 ? Math.max(0, Math.min(100, Math.round((totalHoursRounded / lifetimeHours) * 1000) / 10)) : 0;

  const maxWeekHours = Math.max(1, ...weeks.map((w) => w.hours));
  const maxWeekCommits = Math.max(1, ...weeks.map((w) => w.commits));

  return {
    weeks,
    hasWakatime: Boolean(wakatime),
    hasGithub: Boolean(github && github.days.length > 0),
    totalText: wakatime?.totalText ?? '---',
    totalHoursRounded,
    dailyAvgText: wakatime?.dailyAvgText ?? '---',
    weekdayAvgText: weekdayActiveCount > 0 ? fmtSeconds(Math.round(weekdaySeconds / weekdayActiveCount)) : '---',
    totalCommits,
    currentStreakDays,
    longestStreakDays,
    bestDay,
    lifetimeHours,
    preTrackedHours: PRE_TRACKED_HOURS,
    trackedPct,
    maxWeekHours,
    maxWeekCommits,
  };
}
