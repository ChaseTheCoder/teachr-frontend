'use client'

import React, { useEffect, useRef, useCallback } from 'react';
import { Box } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import Post from '../../../components/post/post';
import { getDataNoToken } from '../../../services/unauthenticatedApiCalls';
import { ActivityLoading, ActivityLoadingMultiSize } from '../../../components/activityLoading';
import { IProfile } from '../../../types/types';
import { getData } from '../../../services/authenticatedApiCalls';
import { useUserContext } from '../../../context/UserContext';

const shimmer = keyframes`
  from { background-position: 100% 0; }
  to { background-position: -100% 0; }
`;

interface InfiniteFeedProps {
  selectedGrades: string[];
  selectedTags: string[];
}

export default function InfiniteFeed({ selectedGrades, selectedTags }: InfiniteFeedProps) {
  const observer = useRef<IntersectionObserver>();
  const { auth0Id, isLoadingUser } = useUserContext();
  const queryClient = useQueryClient();

  const { data: profileData, isLoading: isLoadingProfileData } = useQuery<IProfile>({
    queryKey: ['profile'],
    queryFn: () => getData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/profile_auth0/${auth0Id}`),
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    enabled: !!auth0Id,
    initialData: () => {
      return queryClient.getQueryData(['profile']);
    },
  });

  // isLoading (not isFetching) so a background profile refetch doesn't pause the feed
  const isProfileParamReady = !isLoadingUser && !isLoadingProfileData;
  const profileParam = profileData?.id ? `&user_id=${profileData.id}` : '';

  const gradeParams = selectedGrades.map(grade => `&grade_ids=${grade}`).join('');
  const tagParams = selectedTags.map(tag => `&tag_ids=${tag}`).join('');
  const feedUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/posts/feed/?page=1${gradeParams}${tagParams}${profileParam}`;


  const {
    data: feedPosts,
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetching,
    isLoading,
    isFetchingNextPage,
    isFetchingPreviousPage,
    isPlaceholderData,
    status,
    ...result
  } = useInfiniteQuery({
    queryKey: ['postsFeed', feedUrl],
    queryFn: ({ pageParam }) => getDataNoToken(feedUrl + `&page=${pageParam}`),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      return allPages.length + 1;
    },
    staleTime: 1000 * 60 * 5, // Add stale time to preserve cache
    enabled: isProfileParamReady && !!feedUrl,
    structuralSharing: true, // Enable structural sharing
    // keep showing the previous filter's posts while the new filter loads, instead of going back to 'pending'
    placeholderData: keepPreviousData,
  });

  // refetching with posts already on screen (e.g. after a chip click), as opposed to loading the next page
  const isRefreshing = isFetching && !isFetchingNextPage;

  // Pre-load images for next page
  useEffect(() => {
    if (feedPosts?.pages) {
      feedPosts.pages.forEach(page => {
        page?.forEach(post => {
          if (post.user.profile_pic_url) {
            const img = new Image();
            img.src = post.user.profile_pic_url;
          }
        });
      });
    }
  }, [feedPosts?.pages]);

  const lastPostElementRef = useCallback(node => {
    // placeholder posts belong to the previous filter, so don't page through them
    if (isLoading || isFetchingNextPage || isPlaceholderData) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    });
    if (node) observer.current.observe(node);
  }, [isLoading, isFetchingNextPage, isPlaceholderData, hasNextPage, fetchNextPage]);

  if(status === 'error') { return <div>Error</div> }

  if(status === 'pending') { return <ActivityLoadingMultiSize /> }

  return (
    <Box
      aria-busy={isRefreshing}
      sx={{
        gap: 1,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 2,
        ...(isRefreshing && {
          backgroundImage: theme => `linear-gradient(90deg, transparent 25%, ${theme.palette.action.hover} 50%, transparent 75%)`,
          backgroundSize: '200% 100%',
          animation: `${shimmer} 1.5s linear infinite`,
          // let the shimmer show through the posts behind them, while keeping them readable
          '& > *': { opacity: 0.6, transition: 'opacity 150ms' },
        }),
      }}>
      {feedPosts?.pages.map((page, pageIndex) => (
      <React.Fragment key={`page-${pageIndex}`}>
        {page?.map((post) => {
        if (feedPosts.pages.length === pageIndex + 1) {
          return (
          <div ref={lastPostElementRef} key={post.id}>
            <Post post={post} profile={post.user} />
          </div>
          );
        } else {
          return (
          <Post key={`feed-${post.id}`} post={post} profile={post.user} />
          );
        }
        })}
      </React.Fragment>
      ))}
      {isFetchingNextPage && <ActivityLoading />}
    </Box>
  );
}