import { Box, Skeleton, Typography } from '@mui/material';
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { commentsQueryOptions, usePendingComments } from '../../../../queries/comments';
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
  // PostView only mounts this once the user/profile have loaded, so currentUserId is final on the first render
  const { data: comments, isLoading: isLoadingComments } = useQuery(commentsQueryOptions(postId, currentUserId));
  const pendingComments = usePendingComments(postId);
  const hasComments = pendingComments.length > 0 || (comments && comments.length > 0);

  return (
    <>
      {isLoadingComments && <CommentsSkeleton />}
      {comments?.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          postId={postId}
          isOwner={!!currentUserId && currentUserId === comment.user?.id}
        />
      ))}
      {pendingComments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} postId={postId} isOwner isPending />
      ))}
      {!isLoadingComments && !hasComments &&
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