const USER_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,63}$/;

export interface ValidationResult {
  valid: boolean;
  error?: string;
  normalized: string;
}

export function validateUserId(
  rawInput: string,
  existingUserIds: string[] = [],
): ValidationResult {
  const normalized = rawInput.trim();

  if (!normalized) {
    return {
      valid: false,
      error: 'Please enter a User ID.',
      normalized,
    };
  }

  if (normalized.length < 2) {
    return {
      valid: false,
      error: 'User ID must be at least 2 characters.',
      normalized,
    };
  }

  if (normalized.length > 64) {
    return {
      valid: false,
      error: 'User ID must be 64 characters or fewer.',
      normalized,
    };
  }

  if (!USER_ID_PATTERN.test(normalized)) {
    return {
      valid: false,
      error:
        'Use letters, numbers, hyphens, underscores, or periods (must start with a letter or number).',
      normalized,
    };
  }

  const normalizedLower = normalized.toLowerCase();
  const duplicate = existingUserIds.some(
    (id) => id.trim().toLowerCase() === normalizedLower,
  );
  if (duplicate) {
    return {
      valid: false,
      error: `User ID "${normalized}" already exists.`,
      normalized,
    };
  }

  return {
    valid: true,
    normalized,
  };
}

export function validateNickname(rawInput: string): ValidationResult {
  const normalized = rawInput.trim();
  if (!normalized || normalized.length > 64) {
    return { valid: false, error: 'Enter a nickname of 1–64 characters.', normalized };
  }
  return { valid: true, normalized };
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

const DEFAULT_MAX_PDF_SIZE_MB = 50;

export function validateDocumentFile(
  file: File,
  maxSizeMb: number = DEFAULT_MAX_PDF_SIZE_MB,
): FileValidationResult {
  const nameLower = file.name.toLowerCase();
  if (!nameLower.endsWith('.pdf')) {
    return {
      valid: false,
      error: `Unsupported file "${file.name}". Retrievix currently supports PDF (.pdf) documents.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `File "${file.name}" is empty.`,
    };
  }

  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File "${file.name}" exceeds the ${maxSizeMb} MB size limit.`,
    };
  }

  return { valid: true };
}
