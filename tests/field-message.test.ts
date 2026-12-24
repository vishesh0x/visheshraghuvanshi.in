import { describe, expect, it } from 'vitest';
import { fieldMessage } from '../src/scripts/api';

describe('fieldMessage', () => {
  it('does not show the internal field name', () => {
    expect(fieldMessage('name must be at least 2 characters.')).toBe('This must be at least 2 characters.');
    expect(fieldMessage('contact_email is required.')).toBe('This is required.');
    expect(fieldMessage('started_at Enter a date.')).toBe('Enter a date.');
  });
});
