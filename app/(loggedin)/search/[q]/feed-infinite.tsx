'use client'

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Box, Skeleton } from '@mui/material';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import Post from '../../../../components/post/post';
import { fetchPosts, postKeys } from '../../../../queries/post';
import { useViewer } from '../../../../queries/profile';
import { IPost } from '../../../../types/types';
import { getDataNoToken, getDataWithParamsNoToken } from '../../../../services/unauthenticatedApiCalls';
import { ActivityLoading, ActivityLoadingMultiSize } from '../../../../components/activityLoading';

export default function SearchFeed({
  searchParam,
}: {
  searchParam: string;
}) {
  const [userIds, setUserIds] = useState<string[]>([]);
  const [batchProfiles, setBatchProfiles] = useState([]);
  const observer = useRef<IntersectionObserver | null>(null);
  const queryClient = useQueryClient();
  const { viewerId, isReady } = useViewer();
  const viewerParam = viewerId ? `&user_id=${viewerId}` : '';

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
    status,
    ...result
  } = useInfiniteQuery({
    queryKey: postKeys.search(searchParam, viewerId),
    queryFn: ({ pageParam }) => fetchPosts<IPost>(queryClient, () => getDataNoToken(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/posts/search/?page=${pageParam}&page_size=8&search=${encodeURIComponent(searchParam)}${viewerParam}`)),
    enabled: isReady,
    initialPageParam: 1,
    // page_size is 8, so a shorter page is the last one
    getNextPageParam: (lastPage, allPages) => (lastPage?.length === 8 ? allPages.length + 1 : undefined)
  })

  const { data: profileData, isFetching: isFetchingBatchProfiles, isLoading: isLoadingBatchProfiles, isError: isErrorBatchProfiles } = useQuery({
    queryKey: ['batchProfilesFeedSearch', userIds],
    queryFn: () => userIds.length > 0 ? getDataWithParamsNoToken(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/profile_batch/`, 'user_id', userIds) : Promise.resolve([]),
    staleTime: 1000 * 60 * 60,
    enabled: !!userIds,
  });

  useEffect(() => {
    if (feedPosts) {
      const ids: string[] = [];
      feedPosts.pages.forEach(page => {
        page.forEach(post => {
          if (!ids.includes(post.user)) {
            ids.push(post.user);
          }
        });
      });
      setUserIds(ids);
    }
  }, [feedPosts, isFetching, isLoading]);

  useEffect(() => {
    if (profileData) {
      setBatchProfiles(prevProfiles => [...prevProfiles, ...profileData]);
    }
  }, [profileData]);

  const lastPostElementRef = useCallback(node => {
    if (isLoading || isFetchingNextPage) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    });
    if (node) observer.current.observe(node);
  }, [isLoading, isFetchingNextPage, hasNextPage]);

  if(status === 'error') { return <div>Error</div> }

  if(status === 'pending') { return <ActivityLoadingMultiSize /> }

  return (
    <Box
      sx={{
        gap: 1,
        display: 'flex',
        flexDirection: 'column'
      }}>
      {feedPosts?.pages.map((page, pageIndex) => (
      <React.Fragment key={`page-${pageIndex}`}>
        {page?.map((post, index) => {
        const userProfile = batchProfiles?.find(profile => profile.id === post.user);
        if (!userProfile) {
          return <Skeleton key={`feed-loading-${post.id}`} variant="rectangular" width="100%" height={118} />;
        }
        if (feedPosts.pages.length === pageIndex + 1) {
          return (
          <div ref={lastPostElementRef} key={post.id}>
            <Post post={post} profile={userProfile} />
          </div>
          );
        } else {
          return (
          <Post key={`feed-${post.id}`} post={post} profile={userProfile} />
          );
        }
        })}
      </React.Fragment>
      ))}
      {isFetchingNextPage && <ActivityLoading />}
    </Box>
  );
}