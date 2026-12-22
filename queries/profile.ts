import { queryOptions, useQuery } from '@tanstack/react-query';
import { getData } from '../services/authenticatedApiCalls';
import { useUserContext } from '../context/UserContext';
import { IProfile } from '../types/types';

// The single definition of the logged-in user's profile query.
// auth0Id is in the key because the request depends on it, so a different user never reads another user's cache.
// Invalidate/refetch/remove with { queryKey: ['profile'] } still matches it (keys match by prefix).
export const profileQueryOptions = (auth0Id: string | null) =>
  queryOptions({
    queryKey: ['profile', auth0Id],
    queryFn: (): Promise<IProfile> =>
      getData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/profile_auth0/${auth0Id}`),
    enabled: !!auth0Id,
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

export function useProfile() {
  const { auth0Id } = useUserContext();
  return useQuery(profileQueryOptions(auth0Id));
}


// Who is looking, for requests whose response depends on it (has_upvoted / has_downvoted).
// Wait for isReady before fetching, or the first request goes out as a logged-out visitor.
export function useViewer() {
  const { isLoadingUser } = useUserContext();
  const { data: profile, isLoading } = useProfile();
  return { viewerId: profile?.id, isReady: !isLoadingUser && !isLoading };
}
