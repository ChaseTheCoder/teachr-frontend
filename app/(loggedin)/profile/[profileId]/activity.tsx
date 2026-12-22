'use client'

import React from 'react';
import Surface from '../../../../components/surface/Surface';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import { Box, Skeleton, Typography } from '@mui/material';
import Post from '../../../../components/post/post';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getDataNoToken } from '../../../../services/unauthenticatedApiCalls';
import { ActivityLoading } from '../../../../components/activityLoading';
import { fetchPosts, postKeys } from '../../../../queries/post';
import { useViewer } from '../../../../queries/profile';
import { IPost } from '../../../../types/types';

type ActivityProps = {
  profileData: any;
  profileId: string;
};

const NoActivity: React.FC = () => {
  return (
    <Surface>
      <Box
        sx={{
          gap: 2,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100%',
          padding: '3rem'
        }}>
        <HistoryEduIcon fontSize='large' />
        <Typography color='textSecondary'>No Posts or Comments Yet</Typography>
      </Box>
    </Surface>
  );
}


export const Activity: React.FC<ActivityProps> = ({ profileId, profileData }: { profileId: string, profileData: any }) => {
  const queryClient = useQueryClient();
  const { viewerId, isReady } = useViewer();
  // user_id is the person looking, not the profile's owner: it decides whose votes the arrows show
  const viewerParam = viewerId ? `?user_id=${viewerId}` : '';

  const { data: posts, isLoading } = useQuery({
    queryKey: postKeys.byProfile(profileId, viewerId),
    queryFn: () => fetchPosts<IPost>(queryClient, () => getDataNoToken(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/posts/user/${profileId}/${viewerParam}`)),
    staleTime: 1000 * 60 * 5,
    enabled: isReady,
  })

  if (!isReady || isLoading) return (
    <ActivityLoading />
  );

  return (
    <Box
      sx={{
        gap: 1,
        display: 'flex',
        flexDirection: 'column'
      }}>
      { (posts && posts.length > 0) ? 
        posts.map((post) => (
          <Post key={post.id} post={post} profile={profileData} />
        )) :
        <NoActivity />
      }
    </Box>
  );
};

export default Activity;