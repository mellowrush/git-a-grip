import { expect, test } from 'vitest';
import { exitCodeForError, GripError } from '#domain/errors.js';
import { combineExitCodes } from '#domain/exit-code.js';

test('no failures means success', () => {
  expect(combineExitCodes([])).toBe(0);
});

test('follows the ADR 0008 precedence at every step', () => {
  const order = [130, 5, 1, 2, 4, 3, 0] as const;
  for (const [index, expected] of order.entries()) {
    expect(combineExitCodes(order.slice(index).toReversed())).toBe(expected);
  }
});

test('unrecognized errors are unexpected; expected ones keep their code', () => {
  expect(exitCodeForError(new Error('boom'))).toBe(1);
  expect(exitCodeForError('boom')).toBe(1);
  expect(exitCodeForError(new GripError('conflict', 'x'))).toBe(4);
  expect(exitCodeForError(new GripError('interrupted', 'x'))).toBe(130);
});
