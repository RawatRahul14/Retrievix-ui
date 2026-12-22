import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LandingPage } from '../components/landing/LandingPage';
import * as api from '../services/api';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/api')>();
  return {
    ...actual,
    checkSystemHealth: vi.fn(),
    getUsers: vi.fn(),
    createUser: vi.fn(),
  };
});

describe('LandingPage (Stage 1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.checkSystemHealth).mockResolvedValue({
      apiHealthy: true,
      application: 'Retrievix',
      databaseReady: true,
      checkedAt: '2026-12-15T10:00:00Z',
    });
  });

  it('displays dynamic users and opens workspace on click', async () => {
    vi.mocked(api.getUsers).mockResolvedValue([
      {
        userId: 'rahul',
        createdAt: '2026-12-10T10:00:00Z',
        sessionCount: 5,
      },
    ]);

    const onSelectUser = vi.fn();
    render(<LandingPage onSelectUser={onSelectUser} />);

    expect(await screen.findByText('rahul')).toBeInTheDocument();
    expect(screen.getByText('Knowledge system available')).toBeInTheDocument();
    expect(screen.getByText('5 sessions')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /rahul/i }));
    expect(onSelectUser).toHaveBeenCalledWith('rahul');
  });

  it('shows honest integration notice when backend user endpoint is not implemented', async () => {
    vi.mocked(api.getUsers).mockRejectedValue(
      new api.ApiError(
        'Backend endpoint GET /api/v1/users is not implemented yet (HTTP 404).',
        {
          kind: 'not_implemented',
          status: 404,
          endpoint: '/api/v1/users',
          method: 'GET',
          contractHint: 'Expected GET /api/v1/users -> [{ user_id }]',
        },
      ),
    );

    render(<LandingPage onSelectUser={vi.fn()} />);

    expect(
      await screen.findByText('Backend endpoint integration pending'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/GET \/api\/v1\/users is not implemented yet/i),
    ).toBeInTheDocument();
  });

  it('validates duplicate user IDs and creates a new user via backend API', async () => {
    vi.mocked(api.getUsers)
      .mockResolvedValueOnce([
        { userId: 'rahul', createdAt: null, sessionCount: 1 },
      ])
      .mockResolvedValueOnce([
        { userId: 'rahul', createdAt: null, sessionCount: 1 },
        { userId: 'researcher-2', createdAt: '2026-12-15T10:00:00Z', sessionCount: 0 },
      ]);
    vi.mocked(api.createUser).mockResolvedValue({
      userId: 'researcher-2',
      createdAt: '2026-12-15T10:00:00Z',
      sessionCount: 0,
    });

    render(<LandingPage onSelectUser={vi.fn()} />);
    await screen.findByText('rahul');

    fireEvent.click(screen.getByRole('button', { name: /create new user/i }));

    const input = screen.getByLabelText('User ID');
    fireEvent.change(input, { target: { value: 'rahul' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Workspace' }));

    expect(
      await screen.findByText('User ID "rahul" already exists.'),
    ).toBeInTheDocument();
    expect(api.createUser).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: 'researcher-2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Workspace' }));

    await waitFor(() => {
      expect(api.createUser).toHaveBeenCalledWith('researcher-2');
    });
    expect(await screen.findByText('researcher-2')).toBeInTheDocument();
  });
});
