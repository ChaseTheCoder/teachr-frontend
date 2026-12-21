'use client'

import { Box, Fade, IconButton, List, ListItemButton, Paper, Popper, PopperPlacementType, Skeleton, Typography } from '@mui/material';
import React from 'react';
import MoreVert from '@mui/icons-material/MoreVert';
import { deleteData } from '../../../../services/authenticatedApiCalls';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getPostPreview } from '../../../../queries/post';
import { DeleteOutlined } from '@mui/icons-material';
import Link from 'next/link';
import Post404 from './not-found';
import { timeAgo } from '../../../../utils/time';
import { getDataNoToken } from '../../../../services/unauthenticatedApiCalls';
import TeacherAvatar from '../../../../components/post/avatar';
import RichText from '../../../../components/richText';
import VoteButtons from '../../../../components/post/voteButtons';
import CommentCount from '../../../../components/post/comment';
import Tags from '../../../../components/tag';

type Props = {
  postId: string
  currentUserId: string | undefined;
}

export default function UserPost({ postId, currentUserId }: Props) {
  const [anchorEl, setAnchorEl] = React.useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = React.useState(false);
  const [placement, setPlacement] = React.useState<PopperPlacementType>();
  const profileParam = currentUserId ? `?user_id=${currentUserId}` : '';

  const handleClickPopper =
    (newPlacement: PopperPlacementType) =>
    (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
      setOpen((prev) => placement !== newPlacement || !prev);
      setPlacement(newPlacement);
    };
  
  // set by the post card that was clicked; undefined when the page was opened directly
  const queryClient = useQueryClient();
  const [preview] = React.useState(() => getPostPreview(queryClient, postId));

  const { data: post, isLoading, isError, isPlaceholderData } = useQuery({
    // profileParam is in the key because the response has per-user fields (has_upvoted / has_downvoted)
    queryKey: ['post', postId, profileParam],
    queryFn: () => getDataNoToken(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/post/${postId}/${profileParam}`),
    staleTime: 1000 * 60 * 60,
    // shown at once while the request still runs, then replaced by the response; never written to the cache,
    // so a failed request still ends in the 404 view
    placeholderData: preview?.post,
  })

  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['posterProfile', post?.user],
    queryFn: () => getDataNoToken(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/profile/${post.user}`),
    staleTime: 1000 * 60 * 60,
    enabled: !!post,
    placeholderData: preview && post?.user === preview.profile.id ? preview.profile : undefined,
  })

  const mutationDelete = useMutation({
    mutationFn: () => {
      return deleteData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/post/${post.id}/?user_id=${currentUserId}`);
    },
    onSuccess: () => {
      window.location.href = '/';
    },
    onError: (error) => {
      // Handle error (e.g., show an error message)
      console.error('Error deleting post:', error);
    },
    onSettled: () => {
    }
  });

  const handleDeletePost = () => {
    mutationDelete.mutate();
  };

  if (isLoading || isLoadingProfile || !profile) return (
    <Box
      sx={{
        gap: 1,
        display: 'flex',
        flexDirection: 'column'
      }}>
      <Skeleton variant='rectangular' height={80} />
    </Box>
  );

  if (isError || !post) return <Post404 />;

  return (
    <Box
      key={post.id}
      sx={{
        gap: 1,
        paddingX: 2,
        paddingY: 1.5,
        marginBottom: .5,
        borderRadius: 4,
        bgcolor: '#ffffff',
        display: 'flex',
        flexDirection: 'column'
      }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        <Link href={`/profile/${profile.id}`} passHref>
          <Box
            sx={{ 
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              paddingRight: 2,
              '&:hover': {
                cursor: 'pointer',
                bgcolor: '#f0f0f0',
                borderRadius: '50px',
            }}}
          >
            <TeacherAvatar
              verified={profile.verified}
              profilePicUrl={profile.profile_pic_url}
            />
            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                <Typography
                  sx={{
                    fontWeight: 'bold',
                    fontSize: { xs: 10, sm: 12 }
                  }}>{profile.teacher_name ?? 'User not found'}</Typography>
                <Typography sx={{ fontSize: { xs: 10, sm: 12 }, paddingLeft: 1 }} color='textSecondary'>{profile.title ?? ''}</Typography>
              </Box>
              <Typography sx={{ fontSize: { xs: 10, sm: 12 } }} color='textSecondary'>{timeAgo(post.timestamp)}</Typography>
            </Box>
          </Box>
        </Link>
        {(currentUserId !== undefined && currentUserId === post.user) &&
          <IconButton onClick={handleClickPopper('bottom-start')}>
            <MoreVert fontSize='small' />
          </IconButton>
        }
      </Box>
      <Box
        sx={{
          gap: 1,
          display: 'flex',
          flexDirection: 'column',
          width: '100%'
        }}>
        <Typography
          variant='h2'
          component='h1'
          sx={{
            fontWeight: 'bold',
            fontSize: { xs: 22, sm: 26 }
          }}>{post.title}</Typography>
        {post.body && (() => {
          const postBody = post.body.replace(/<a /g, '<a target="_blank" rel="noopener noreferrer" ');
          return <RichText html={postBody} />;
        })()}
        <Tags
          group={post.group ?? null}
          tags={post.tags}
          grades={post.grades}
        />
        <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          {/* it copies its props into state on mount, so remount it once the live post replaces the preview */}
          <VoteButtons
            key={isPlaceholderData ? 'preview' : 'live'}
            upvotes={post.upvotes}
            downvotes={post.downvotes}
            has_upvoted={post.has_upvoted}
            has_downvoted={post.has_downvoted}
            postId={post.id}
            type='post'
          />
          <CommentCount comments={post.comments} />
        </Box>
      </Box>
      <Popper
        sx={{ zIndex: 1200 }}
        open={open}
        anchorEl={anchorEl}
        placement={placement}
        transition
      >
        {({ TransitionProps }) => (
          <Fade {...TransitionProps} timeout={350}>
            <Paper>
              <List>
                <ListItemButton
                  sx={{ padding: 1, gap: 3 }}
                  onClick={() => handleDeletePost()}
                >
                  <DeleteOutlined fontSize='small'/>   <Typography sx={{
                  fontSize: 'small'
                }}>Delete Post</Typography>
                </ListItemButton>
              </List>
            </Paper>
          </Fade>
        )}
      </Popper>
    </Box>
  );
}