'use client'

import React, { useMemo } from 'react';
import { Avatar, Box, Button, Skeleton, Typography } from '@mui/material';
import MustBeLoggedIn from '../../../components/mustBeLoggedIn';
import { ActivityLoadingMultiSize } from '../../../components/activityLoading';
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getDataWithParams, patchData } from '../../../services/authenticatedApiCalls';
import Surface from '../../../components/surface/Surface';
import { timeAgo } from '../../../utils/time';
import { useUserContext } from '../../../context/UserContext';
import { useRouter } from 'next/navigation';
import { useProfile } from '../../../queries/profile';

const PAGE_SIZE = 10;

export default function Notifications() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { auth0Id, isLoadingUser } = useUserContext();

  const { data: profileData, isLoading: isLoadingProfileData } = useProfile();

  // pages live in the query cache; a refetch (e.g. after marking one read) replaces them instead of appending again
  const {
    data: notificationData,
    isLoading: isLoadingNotificationData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['notifications', profileData?.id],
    queryFn: ({ pageParam }) => getDataWithParams(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/notifications/user/${profileData.id}/`, 'page', [pageParam]),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => lastPage.length < PAGE_SIZE ? undefined : allPages.length + 1,
    staleTime: 1000 * 60 * 60,
    enabled: !!profileData,
  });

  // page-number pagination can repeat an item when new notifications arrive between pages, so dedupe by id
  const notificationsDisplayed = useMemo(() => {
    const seen = new Set<string>();
    return (notificationData?.pages.flat() ?? []).filter((notification) => {
      if (seen.has(notification.id)) return false;
      seen.add(notification.id);
      return true;
    });
  }, [notificationData]);

  const userIds = useMemo(
    () => [...new Set(notificationsDisplayed.map((notification) => notification.initiator).filter(Boolean))] as string[],
    [notificationsDisplayed]
  );

  const { data: currentProfiles, isLoading: isLoadingBatchProfiles } = useQuery({
    queryKey: ['batchProfilesNotifications', userIds],
    queryFn: () => getDataWithParams(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/profile_batch/`, 'user_id', userIds),
    staleTime: 1000 * 60 * 60,
    enabled: userIds.length > 0,
    // keep showing the known names while the profiles for a newly loaded page arrive
    placeholderData: keepPreviousData,
  });

  const mutationNotificationRead = useMutation({
    mutationFn: (notificationId: string) => {
      return patchData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/notification/${notificationId}/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unreadnotifications'] });
    },
    onError: (error) => {
      console.error('Error deleting post:', error);
    },
    onSettled: () => {
    }
  });
  
  const handleNotificationClick = async (notificationId: string, notificationRead: boolean, notificationUrl: string) => {
    if (!notificationRead) {
      try {
        await mutationNotificationRead.mutateAsync(notificationId);
        await queryClient.invalidateQueries({ queryKey: ['unreadnotifications'] });
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    }
    router.push(notificationUrl);
  };

  const createNotificationMessage = (notificationType: string) => {
    if(notificationType === 'comment') {
      return 'commented on your post';
    } else if(notificationType === 'upvote_post') {
      return 'Someone upvoted your post';
    } else if(notificationType === 'upvote_comment') {
      return 'Someone upvoted your comment';
    } else if(notificationType === 'upvote') {
      return 'Someone upvoted';
    } else if (notificationType === 'group_invite_accepted') {
      return 'Your group invite was accepted';
    }
  }

  const createNotificationUrl = (urlId: string, notificationType: string) => {
    if(notificationType === 'group_invite_accepted') return `/groups/${urlId}`;
    return `/post/${urlId}`;
  }

  if (isLoadingUser || isLoadingProfileData || isLoadingNotificationData) {
    return <ActivityLoadingMultiSize />;
  }

  if (!auth0Id) {
    return <MustBeLoggedIn />
  }

  return (
    <Box
      sx={{
        gap: .5,
        display: 'flex',
        flexDirection: 'column'
      }}>
      <Surface>
        {isLoadingBatchProfiles ? 
          <Box
            sx={{
              gap: 1,
              display: 'flex',
              flexDirection: 'column'
            }}>
            <Skeleton variant='rounded' height={80} />
            <Skeleton variant='rounded' height={80} />
            <Skeleton variant='rounded' height={80} />
          </Box> :
          <>
            <Typography
              component="h2"
              sx={{
                fontWeight: "medium",
                padding: 2,
                borderBottom: '1px solid',
                borderColor: 'divider'
              }}>
              Your Notifications
            </Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              {notificationsDisplayed.map((notification) => {
                const userProfile = currentProfiles?.find(batchProfile => batchProfile.id === notification.initiator);
                const message = createNotificationMessage(notification.notification_type);
                const notificationUrl = createNotificationUrl(notification.url_id, notification.notification_type);
                
                return (
                  <Box
                    key={notification.id}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNotificationClick(notification.id, notification.read, notificationUrl);
                    }}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: 2,
                      gap: 2,
                      cursor: 'pointer',
                      backgroundColor: !notification.read ? 'action.selected' : 'transparent',
                      '&:hover': {
                        backgroundColor: 'action.hover',
                      }
                    }}
                  >
                    <Avatar 
                      alt={userProfile?.teacher_name || 'avatar'} 
                      src={userProfile?.profile_pic_url}
                    />
                    <Typography 
                      color={notification.read ? 'text.secondary' : 'text.primary'}
                      sx={{ flex: 1 }}
                    >
                      {notification.notification_type === 'comment' && (
                        <strong>{userProfile?.teacher_name ?? 'User not found'}</strong>
                      )} {message} {timeAgo(notification.timestamp)}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
            
            <Button 
              onClick={() => fetchNextPage()}
              disabled={!hasNextPage}
              loading={isFetchingNextPage}
              sx={{ margin: 2 }}
            >
              See more notifications
            </Button>
          </>
        }
      </Surface>
    </Box>
  );
}