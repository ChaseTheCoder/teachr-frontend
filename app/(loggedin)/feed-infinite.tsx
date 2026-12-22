'use client'

import React, { useEffect, useRef, useCallback } from 'react';
import { Box } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import Post from '../../components/post/post';
import { getDataNoToken } from '../../services/unauthenticatedApiCalls';
import { ActivityLoading, ActivityLoadingMultiSize } from '../../components/activityLoading';
import { fetchPosts, postKeys } from '../../queries/post';
import { IFeedPost } from '../../types/types';
import { useViewer } from '../../queries/profile';

const shimmer = keyframes`
  from { background-position: 100% 0; }
  to { background-position: -100% 0; }
`;

interface InfiniteFeedProps {
  selectedGrades: string[];
  selectedTags: string[];
}

export default function InfiniteFeed({ selectedGrades, selectedTags }: InfiniteFeedProps) {
  const observer = useRef<IntersectionObserver | null>(null);
  const preloadedImages = useRef(new Set<string>());
  const queryClient = useQueryClient();
  const { viewerId, isReady } = useViewer();
  const profileParam = viewerId ? `&user_id=${viewerId}` : '';

  const gradeParams = selectedGrades.map(grade => `&grade_ids=${grade}`).join('');
  const tagParams = selectedTags.map(tag => `&tag_ids=${tag}`).join('');
  const feedUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/posts/feed/?page=1${gradeParams}${tagParams}${profileParam}`;


  const {
    data: feedPosts,
    fetchNextPage,
    hasNextPage,
    isFetching,
    isLoading,
    isFetchingNextPage,
    isPlaceholderData,
    isFetchNextPageError,
    status,
  } = useInfiniteQuery({
    queryKey: postKeys.feed(feedUrl),
    queryFn: ({ pageParam }) => fetchPosts<IFeedPost>(queryClient, () => getDataNoToken(feedUrl + `&page=${pageParam}`)),
    initialPageParam: 1,
    // an empty page means we're past the end; without this hasNextPage is always true and the sentinel keeps fetching
    getNextPageParam: (lastPage, allPages) => (lastPage?.length ? allPages.length + 1 : undefined),
    staleTime: 1000 * 60 * 5, // Add stale time to preserve cache
    // outlives a long read on a post page; once the feed is dropped, going back reloads it from the top
    gcTime: 1000 * 60 * 30,
    enabled: isReady && !!feedUrl,
    structuralSharing: true, // Enable structural sharing
    placeholderData: keepPreviousData,
  });

  const isRefreshing = isFetching && !isFetchingNextPage;

  // Pre-load images for next page
  useEffect(() => {
    if (feedPosts?.pages) {
      feedPosts.pages.forEach(page => {
        page?.forEach(post => {
          const url = post.user.profile_pic_url;
          // pages also change on every vote, so skip the images already requested
          if (url && !preloadedImages.current.has(url)) {
            preloadedImages.current.add(url);
            const img = new Image();
            img.src = url;
          }
        });
      });
    }
  }, [feedPosts?.pages]);

  // observes a single sentinel after the list, so posts never need a wrapper or ref of their own
  const sentinelRef = useCallback((node: HTMLDivElement | null) => {
    if (observer.current) observer.current.disconnect();
    // placeholder posts belong to the previous filter, so don't page through them.
    // after a failed page, stop observing too, or the still-visible sentinel would retry in a loop
    if (isLoading || isFetchingNextPage || isPlaceholderData || isFetchNextPageError || !hasNextPage) return;
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        fetchNextPage();
      }
    });
    if (node) observer.current.observe(node);
  }, [isLoading, isFetchingNextPage, isPlaceholderData, isFetchNextPageError, hasNextPage, fetchNextPage]);

  if(status === 'error' && !feedPosts) { return <div>Error</div> }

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
          {page?.map((post) => (
            <Post key={post.id} post={post} profile={post.user} />
          ))}
        </React.Fragment>
      ))}
      <div ref={sentinelRef} />
      {isFetchingNextPage && <ActivityLoading />}
    </Box>
  );
}