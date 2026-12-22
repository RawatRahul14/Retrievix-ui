import { useEffect, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { ApiError } from '../../services/api';
import { validateUserId } from '../../utils/validation';

interface CreateUserModalProps {
  isOpen: boolean;
  existingUserIds: string[];
  onClose: () => void;
  onCreateUser: (userId: string) => Promise<void>;
}

export function CreateUserModal(props: CreateUserModalProps) {
  if (!props.isOpen) return null;
  return (
    <CreateUserModalDialog
      existingUserIds={props.existingUserIds}
      onClose={props.onClose}
      onCreateUser={props.onCreateUser}
    />
  );
}

function CreateUserModalDialog({
  existingUserIds,
  onClose,
  onCreateUser,
}: Omit<CreateUserModalProps, 'isOpen'>) {
  const [userId, setUserId] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    const result = validateUserId(userId, existingUserIds);
    if (!result.valid) {
      setValidationError(result.error ?? 'Invalid User ID.');
      return;
    }

    setValidationError(null);
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await onCreateUser(result.normalized);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.kind === 'conflict') {
        setValidationError(`User ID "${result.normalized}" already exists.`);
      } else if (error instanceof Error) {
        setSubmitError(error.message);
      } else {
        setSubmitError('Failed to create user workspace.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-user-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-white/12 bg-[#111317] p-6 shadow-2xl animate-fade-in-up">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="create-user-title"
              className="font-serif text-xl font-medium text-[#edeef0]"
            >
              Create New Workspace
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#9ca3af]">
              Initialize a dedicated user identifier in MongoDB for isolated
              sessions and contextual memory.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-md p-1 text-[#6b7280] transition-colors hover:bg-white/[0.06] hover:text-[#edeef0] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="new-user-id"
              className="block text-xs font-medium uppercase tracking-wider text-[#9ca3af]"
            >
              User ID
            </label>
            <input
              ref={inputRef}
              id="new-user-id"
              type="text"
              value={userId}
              onChange={(e) => {
                setUserId(e.target.value);
                if (validationError) setValidationError(null);
                if (submitError) setSubmitError(null);
              }}
              placeholder="e.g. rahul-research or 550e8400-e29b..."
              autoComplete="off"
              spellCheck={false}
              disabled={isSubmitting}
              className="mt-2 w-full rounded-lg border border-white/12 bg-[#0b0c0e] px-3.5 py-2.5 font-mono text-sm text-[#edeef0] placeholder-[#6b7280] outline-none transition-colors focus:border-[#d4b483]/60"
            />
            {validationError && (
              <p className="mt-2 text-xs text-rose-400">{validationError}</p>
            )}
            {submitError && (
              <p className="mt-2 rounded-md border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {submitError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-white/10 px-3.5 py-2 text-xs font-medium text-[#9ca3af] transition-colors hover:bg-white/[0.04] hover:text-[#edeef0] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || userId.trim().length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#edeef0] px-4 py-2 text-xs font-medium text-[#0b0c0e] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isSubmitting ? 'Creating...' : 'Create Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
