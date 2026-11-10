import { Box, Skeleton, Typography } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getDataNoToken } from '../../../../services/unauthenticatedApiCalls';
import { IComment } from '../../../../types/types';
import CommentItem from './commentItem';

const CommentsSkeleton: React.FC = () => (
  <Box
    sx={{
      gap: 1,
      display: 'flex',
      flexDirection: 'column'
    }}>
    <Skeleton variant='rounded' height={80} />
    <Skeleton variant='rounded' height={80} />
    <Skeleton variant='rounded' height={80} />
  </Box>
);

type Props = {
  postId: string
  currentUserId: string | undefined;
}

export default function Comments({ postId, currentUserId }: Props) {
  const [profileParam, setProfileParam] = useState<string>(null);

  useEffect(() => {
    if(currentUserId) {
      setProfileParam(`/?user_id=${currentUserId}`);
    } else {
      setProfileParam('/');
    }
  }, [currentUserId]);
    
  const { data: comments, isLoading: isLoadingComments } = useQuery<IComment[]>({
    queryKey: ['comments', postId, profileParam],
    queryFn: () => getDataNoToken(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/post/${postId}/comments${profileParam}`),
    staleTime: 1000 * 60 * 60,
    enabled: profileParam !== null,
  })

  return (
    <>
      {isLoadingComments ? <CommentsSkeleton /> : (comments && comments.length > 0) ? comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          postId={postId}
          isOwner={!!currentUserId && currentUserId === comment.user?.id}
        />
      )) :
        <Box sx={{ display: 'flex', flexDirection: 'column', padding: [2,1] }}>
          <Typography
            variant='h2'
            color='textSecondary'
            sx={{
              fontWeight: 'bold',
              fontSize: { xs: 22, sm: 26 }
            }}>Help a Fellow Educator Out!</Typography>
          <Typography variant='body1' color='textSecondary'>Be the first to answer and provide guidance.</Typography>
        </Box>
      }
    </>
  );
}