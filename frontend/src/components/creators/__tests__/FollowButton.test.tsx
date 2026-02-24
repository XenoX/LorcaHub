import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FollowButton } from '../FollowButton';

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

// Mock useLanguage
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      creators: {
        follow: 'Follow',
        following: 'Following',
        unfollow: 'Unfollow',
      },
    },
    language: 'en',
  }),
}));

// Mock creatorService
const mockFollowCreator = vi.fn();
const mockUnfollowCreator = vi.fn();
vi.mock('@/services/creatorService', () => ({
  creatorService: {
    followCreator: (...args: any[]) => mockFollowCreator(...args),
    unfollowCreator: (...args: any[]) => mockUnfollowCreator(...args),
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('FollowButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { id: 'user-1', username: 'testuser' },
    });
  });

  it('should render nothing when user is not authenticated', () => {
    mockUseAuth.mockReturnValue({ user: null });

    const { container } = render(
      <FollowButton creatorId="creator-1" isFollowing={false} />,
      { wrapper: createWrapper() },
    );

    expect(container.innerHTML).toBe('');
  });

  it('should render "Follow" text when not following', () => {
    render(
      <FollowButton creatorId="creator-1" isFollowing={false} />,
      { wrapper: createWrapper() },
    );

    expect(screen.getByText('Follow')).toBeInTheDocument();
    expect(screen.queryByText('Following')).not.toBeInTheDocument();
  });

  it('should render "Following" text when already following', () => {
    render(
      <FollowButton creatorId="creator-1" isFollowing={true} />,
      { wrapper: createWrapper() },
    );

    expect(screen.getByText('Following')).toBeInTheDocument();
    expect(screen.queryByText('Follow')).not.toBeInTheDocument();
  });

  it('should call followCreator when clicking while not following', async () => {
    mockFollowCreator.mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <FollowButton creatorId="creator-42" isFollowing={false} />,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole('button'));

    expect(mockFollowCreator).toHaveBeenCalledWith('creator-42');
    expect(mockUnfollowCreator).not.toHaveBeenCalled();
  });

  it('should optimistically show "Following" after clicking follow', async () => {
    // Keep the mutation pending so we can check the optimistic state
    mockFollowCreator.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();

    render(
      <FollowButton creatorId="creator-1" isFollowing={false} />,
      { wrapper: createWrapper() },
    );

    expect(screen.getByText('Follow')).toBeInTheDocument();

    await user.click(screen.getByRole('button'));

    expect(screen.getByText('Following')).toBeInTheDocument();
  });

  it('should call unfollowCreator when clicking while following', async () => {
    mockUnfollowCreator.mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <FollowButton creatorId="creator-42" isFollowing={true} />,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole('button'));

    expect(mockUnfollowCreator).toHaveBeenCalledWith('creator-42');
    expect(mockFollowCreator).not.toHaveBeenCalled();
  });

  it('should optimistically show "Follow" after clicking unfollow', async () => {
    mockUnfollowCreator.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();

    render(
      <FollowButton creatorId="creator-1" isFollowing={true} />,
      { wrapper: createWrapper() },
    );

    expect(screen.getByText('Following')).toBeInTheDocument();

    await user.click(screen.getByRole('button'));

    expect(screen.getByText('Follow')).toBeInTheDocument();
  });

  describe('compact mode', () => {
    it('should not render text labels in compact mode', () => {
      render(
        <FollowButton creatorId="creator-1" isFollowing={false} compact />,
        { wrapper: createWrapper() },
      );

      expect(screen.queryByText('Follow')).not.toBeInTheDocument();
      expect(screen.queryByText('Following')).not.toBeInTheDocument();
    });

    it('should render a button with "Follow" title when not following', () => {
      render(
        <FollowButton creatorId="creator-1" isFollowing={false} compact />,
        { wrapper: createWrapper() },
      );

      expect(screen.getByRole('button')).toHaveAttribute('title', 'Follow');
    });

    it('should render a button with "Unfollow" title when following', () => {
      render(
        <FollowButton creatorId="creator-1" isFollowing={true} compact />,
        { wrapper: createWrapper() },
      );

      expect(screen.getByRole('button')).toHaveAttribute('title', 'Unfollow');
    });

    it('should call followCreator on click in compact mode', async () => {
      mockFollowCreator.mockResolvedValue(undefined);
      const user = userEvent.setup();

      render(
        <FollowButton creatorId="creator-7" isFollowing={false} compact />,
        { wrapper: createWrapper() },
      );

      await user.click(screen.getByRole('button'));

      expect(mockFollowCreator).toHaveBeenCalledWith('creator-7');
    });

    it('should call unfollowCreator on click in compact mode', async () => {
      mockUnfollowCreator.mockResolvedValue(undefined);
      const user = userEvent.setup();

      render(
        <FollowButton creatorId="creator-7" isFollowing={true} compact />,
        { wrapper: createWrapper() },
      );

      await user.click(screen.getByRole('button'));

      expect(mockUnfollowCreator).toHaveBeenCalledWith('creator-7');
    });
  });

  it('should disable the button while a mutation is pending', async () => {
    mockFollowCreator.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();

    render(
      <FollowButton creatorId="creator-1" isFollowing={false} />,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole('button'));

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('should stop event propagation on click', async () => {
    mockFollowCreator.mockResolvedValue(undefined);
    const parentClickHandler = vi.fn();
    const user = userEvent.setup();

    render(
      <div onClick={parentClickHandler}>
        <FollowButton creatorId="creator-1" isFollowing={false} />
      </div>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole('button'));

    expect(parentClickHandler).not.toHaveBeenCalled();
  });
});
