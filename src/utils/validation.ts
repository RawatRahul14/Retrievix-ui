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
