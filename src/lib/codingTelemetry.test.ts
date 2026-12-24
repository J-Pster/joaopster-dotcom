import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseGithubContributionsHtml } from './githubActivity.ts';
import { buildFlightRecorderTelemetry, PRE_TRACKED_HOURS } from './codingTelemetry.ts';

describe('parseGithubContributionsHtml', () => {
  it('extracts sorted daily counts from calendar cells and tooltips', () => {
    const html = `
      <table>
        <td data-date="2026-01-12" id="contribution-day-component-1-3" data-level="2" class="ContributionCalendar-day"></td>
        <tool-tip for="contribution-day-component-1-3">14 contributions on January 12th.</tool-tip>
        <td data-date="2026-01-11" id="contribution-day-component-0-3" data-level="1" class="ContributionCalendar-day"></td>
        <tool-tip for="contribution-day-component-0-3">1 contribution on January 11th.</tool-tip>
        <td data-date="2026-01-13" id="contribution-day-component-2-3" data-level="0" class="ContributionCalendar-day"></td>
        <tool-tip for="contribution-day-component-2-3">No contributions on January 13th.</tool-tip>
      </table>
    `;

    const result = parseGithubContributionsHtml(html, 'J-Pster');
    assert.equal(result.username, 'J-Pster');
    assert.equal(result.totalContributions, 15);
    assert.deepEqual(result.days, [
      { date: '2026-01-11', count: 1 },
      { date: '2026-01-12', count: 14 },
      { date: '2026-01-13', count: 0 },
    ]);
  });

  it('handles empty HTML safely', () => {
    const result = parseGithubContributionsHtml('<div>empty</div>');
    assert.equal(result.totalContributions, 0);
    assert.deepEqual(result.days, []);
  });
});

describe('buildFlightRecorderTelemetry', () => {
  it('merges WakaTime and GitHub into 52 weekly buckets with streaks and lifetime estimate', () => {
    const wakatime = {
      totalText: '2,806 hrs 50 mins',
      totalSeconds: 2806 * 3600 + 50 * 60,
      dailyAvgText: '9h 40m',
      activity: [
        { date: '2026-12-21', seconds: 36000 }, // Mon 10h
        { date: '2026-12-22', seconds: 43200 }, // Tue 12h
        { date: '2026-12-23', seconds: 28800 }, // Wed 8h
        { date: '2026-12-24', seconds: 0 },     // Thu 0h (today still in progress)
      ],
    };
    const github = {
      username: 'J-Pster',
      totalContributions: 25,
      days: [
        { date: '2026-12-21', count: 10 },
        { date: '2026-12-22', count: 12 },
        { date: '2026-12-23', count: 3 },
        { date: '2026-12-24', count: 0 },
      ],
    };

    const telemetry = buildFlightRecorderTelemetry(wakatime, github, 'en-US');
    assert.equal(telemetry.weeks.length, 52);
    assert.equal(telemetry.hasWakatime, true);
    assert.equal(telemetry.hasGithub, true);
    assert.equal(telemetry.totalCommits, 25);
    assert.equal(telemetry.currentStreakDays, 3);
    assert.equal(telemetry.longestStreakDays, 3);
    assert.equal(telemetry.bestDay?.date, '2026-12-22');
    assert.equal(telemetry.bestDay?.seconds, 43200);
    assert.equal(telemetry.weekdayAvgText, '10h 0m');
    assert.equal(telemetry.lifetimeHours, PRE_TRACKED_HOURS + 2807);
    assert.ok(telemetry.trackedPct > 18 && telemetry.trackedPct < 19);
  });

  it('degrades gracefully when both sources are undefined', () => {
    const telemetry = buildFlightRecorderTelemetry(undefined, undefined, 'en-US');
    assert.equal(telemetry.weeks.length, 0);
    assert.equal(telemetry.hasWakatime, false);
    assert.equal(telemetry.hasGithub, false);
    assert.equal(telemetry.totalText, '---');
    assert.equal(telemetry.dailyAvgText, '---');
    assert.equal(telemetry.weekdayAvgText, '---');
  });
});
