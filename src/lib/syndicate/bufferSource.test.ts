import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BufferItem } from './buffer.ts';
import { BUFFER_MAX_AGE_MS, OVERDUE_RECHECK_MS, staleBecause, type BufferHistory } from './bufferSource.ts';

const NOW = new Date('2026-12-10T15:00:00Z');
const MINUTE = 60 * 1000;
const at = (minutesFromNow: number): Date => new Date(NOW.getTime() + minutesFromNow * MINUTE);

const item = (status: string, minutesFromNow: number): BufferItem => ({ text: 'a piece', at: at(minutesFromNow), status, link: null });
const items = (linkedin: BufferItem[] = []): BufferHistory => ({ twitter: [], linkedin, instagram: [] });
const stored = (readMinutesAgo: number, history: BufferHistory = items()) => ({ readAt: at(-readMinutesAgo), items: history });

test('reads Buffer when nothing is stored', () => {
  assert.equal(staleBecause(undefined, NOW, false), 'nothing stored');
});

test('reads Buffer before scheduling, even right after a read', () => {
  assert.equal(staleBecause(stored(1), NOW, true), 'scheduling');
});

test('reads Buffer once the stored read reaches the maximum age', () => {
  assert.equal(staleBecause(stored(BUFFER_MAX_AGE_MS / MINUTE), NOW, false), 'older than the maximum age');
  assert.equal(staleBecause(stored(BUFFER_MAX_AGE_MS / MINUTE - 1), NOW, false), undefined);
});

test('reads Buffer when a scheduled or sending piece reached its time', () => {
  assert.equal(staleBecause(stored(30, items([item('scheduled', 0)])), NOW, false), 'a scheduled piece reached its time');
  assert.equal(staleBecause(stored(30, items([item('sending', -10)])), NOW, false), 'a scheduled piece reached its time');
});

test('a piece still unsent after a read past its time is asked about again only every OVERDUE_RECHECK_MS', () => {
  const recheck = OVERDUE_RECHECK_MS / MINUTE;
  assert.equal(staleBecause(stored(recheck - 1, items([item('sending', -recheck - 5)])), NOW, false), undefined);
  assert.equal(staleBecause(stored(recheck, items([item('scheduled', -recheck - 5)])), NOW, false), 'a piece is still unsent after its time');
});

test('keeps the stored read while every scheduled piece is still ahead', () => {
  assert.equal(staleBecause(stored(30, items([item('scheduled', 1), item('sent', -60)])), NOW, false), undefined);
});

test('a past piece that failed or awaits approval does not force a read (the 6h refresh picks it up)', () => {
  assert.equal(staleBecause(stored(30, items([item('error', -60), item('needs_approval', -60)])), NOW, false), undefined);
});
