import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { userService } from '@/services/userService';

/** True when the API refused access because the collection is not public. */
export function isCollectionNotPublicError(error: unknown): boolean {
  const response = (error as { response?: { status?: number; data?: { error?: string } } } | null)?.response;
  return response?.status === 403 && response?.data?.error === 'Collection is not public';
}

/**
 * Whose collection a collection page is showing.
 *
 * The same pages serve "my collection" (/collection/...) and someone else's
 * public collection (/collection/public/:userId/...). In public mode the page
 * is read-only and links stay under the public base path.
 */
export function useCollectionOwner() {
  const { userId } = useParams<{ userId?: string }>();
  const isPublic = !!userId;
  const basePath = isPublic ? `/collection/public/${userId}` : '/collection';

  const { data: profile } = useQuery({
    queryKey: ['publicUserProfile', userId],
    queryFn: () => userService.getPublicProfile(userId!),
    enabled: isPublic,
    retry: false,
  });

  return { userId, isPublic, basePath, profile };
}

/** Send visitors to the "not found" page when the collection is not (or no longer) public. */
export function useRedirectIfCollectionNotPublic(isPublic: boolean, error: unknown) {
  const navigate = useNavigate();
  const notPublic = isPublic && isCollectionNotPublicError(error);

  useEffect(() => {
    if (notPublic) {
      navigate('/collection/not-found', { replace: true });
    }
  }, [notPublic, navigate]);

  return notPublic;
}
