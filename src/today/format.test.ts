import { expect, test } from 'vitest';
import { formatCount, formatDuration, formatMoney } from './format';

test('formatCount groups thousands with a space', () => {
  expect(formatCount(8432)).toBe('8 432');
  expect(formatCount(34)).toBe('34');
  expect(formatCount(1240)).toBe('1 240');
});

test('formatDuration shows hours and minutes past an hour', () => {
  expect(formatDuration(227)).toBe('3ч 47м');
});

test('formatDuration shows only minutes under an hour', () => {
  expect(formatDuration(52)).toBe('52м');
  expect(formatDuration(0)).toBe('0м');
});

test('formatMoney renders kopecks as grouped rubles', () => {
  expect(formatMoney(124000)).toBe('1 240 ₽');
  expect(formatMoney(84000)).toBe('840 ₽');
});
