import { describe, expect, it } from 'vitest';
import { validateUserId } from '../utils/validation';

describe('validateUserId', () => {
  it('rejects empty and short IDs', () => {
    expect(validateUserId('   ').valid).toBe(false);
    expect(validateUserId('a').valid).toBe(false);
  });

  it('rejects invalid characters and leading punctuation', () => {
    expect(validateUserId('-invalid').valid).toBe(false);
    expect(validateUserId('user name').valid).toBe(false);
    expect(validateUserId('user@domain').valid).toBe(false);
  });

  it('prevents duplicate user IDs case-insensitively', () => {
    const result = validateUserId('Rahul', ['rahul', 'alice']);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('already exists');
  });

  it('accepts valid alphanumeric slugs and UUIDs', () => {
    expect(validateUserId('  research-01  ', ['alice'])).toEqual({
      valid: true,
      normalized: 'research-01',
    });
    expect(
      validateUserId('550e8400-e29b-41d4-a716-446655440000', []).valid,
    ).toBe(true);
  });
});
