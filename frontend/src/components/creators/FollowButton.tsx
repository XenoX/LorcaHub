import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { creatorService } from '../../services/creatorService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';

interface FollowButtonProps {
  creatorId: string;
  isFollowing: boolean;
  compact?: boolean;
}

export function FollowButton({ creatorId, isFollowing: initialIsFollowing, compact = false }: FollowButtonProps) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [optimisticFollowing, setOptimisticFollowing] = useState(initialIsFollowing);

  const followMutation = useMutation({
    mutationFn: () => creatorService.followCreator(creatorId),
    onMutate: () => {
      setOptimisticFollowing(true);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['creators'] });
      queryClient.invalidateQueries({ queryKey: ['creator', creatorId] });
    },
    onError: () => {
      setOptimisticFollowing(false);
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: () => creatorService.unfollowCreator(creatorId),
    onMutate: () => {
      setOptimisticFollowing(false);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['creators'] });
      queryClient.invalidateQueries({ queryKey: ['creator', creatorId] });
    },
    onError: () => {
      setOptimisticFollowing(true);
    },
  });

  if (!user) return null;

  const isLoading = followMutation.isPending || unfollowMutation.isPending;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLoading) return;
    if (optimisticFollowing) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  if (compact) {
    return (
      <button
        onClick={handleClick}
        disabled={isLoading}
        className={`p-2 rounded-lg transition-all ${
          optimisticFollowing
            ? 'bg-pink-600/20 text-pink-400 hover:bg-pink-600/30'
            : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-pink-400'
        }`}
        title={optimisticFollowing ? t.creators.unfollow : t.creators.follow}
      >
        <Heart className={`w-4 h-4 ${optimisticFollowing ? 'fill-current' : ''}`} />
      </button>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={isLoading}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
        optimisticFollowing
          ? 'bg-pink-600/20 text-pink-400 border border-pink-500/30 hover:bg-pink-600/30'
          : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
      }`}
    >
      <Heart className={`w-4 h-4 ${optimisticFollowing ? 'fill-current' : ''}`} />
      {optimisticFollowing ? t.creators.following : t.creators.follow}
    </button>
  );
}
