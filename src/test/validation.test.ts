import { describe, expect, it } from 'vitest';
import { validateDocumentFile, validateUserId } from '../utils/validation';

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

describe('validateDocumentFile', () => {
  it('accepts non-empty PDF files within size limit', () => {
    const file = new File(['%PDF-1.4 content'], 'notes.pdf', {
      type: 'application/pdf',
    });
    expect(validateDocumentFile(file)).toEqual({ valid: true });
  });

  it('rejects non-PDF files and empty files', () => {
    const txt = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    expect(validateDocumentFile(txt).valid).toBe(false);

    const emptyPdf = new File([], 'empty.pdf', { type: 'application/pdf' });
    expect(validateDocumentFile(emptyPdf).valid).toBe(false);
  });
});
