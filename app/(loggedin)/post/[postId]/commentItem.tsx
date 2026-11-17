import React, { useState } from 'react';
import { Box, IconButton, Menu, MenuItem, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { DeleteOutlined, MoreVert } from '@mui/icons-material';
import Link from 'next/link';
import { deleteData } from '../../../../services/authenticatedApiCalls';
import { timeAgo } from '../../../../utils/time';
import TeacherAvatar from '../../../../components/post/avatar';
import VoteButtons from '../../../../components/post/voteButtons';
import { IComment } from '../../../../types/types';

type MenuProps = {
  commentId: string
  postId: string
}

// Owns its own open state and delete mutation, so opening one comment's menu re-renders only this menu
function CommentMenu({ commentId, postId }: MenuProps) {
  const queryClient = useQueryClient();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const mutationDelete = useMutation({
    mutationFn: () => deleteData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/comment/${commentId}/`),
    onSuccess: () => {
      setAnchorEl(null);
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
    },
    onError: (error) => {
      console.error('Error deleting comment:', error);
    },
  });

  return (
    <>
      <IconButton
        aria-label='Comment options'
        aria-haspopup='menu'
        aria-expanded={!!anchorEl}
        onClick={(event) => setAnchorEl(event.currentTarget)}
      >
        <MoreVert fontSize='small' />
      </IconButton>
      {/* Menu closes on click-away and Escape, and returns focus to the button */}
      <Menu
        anchorEl={anchorEl}
        open={!!anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => mutationDelete.mutate()}
          disabled={mutationDelete.isPending}
          sx={{ gap: 3, fontSize: 'small' }}
        >
          <DeleteOutlined fontSize='small' />
          {mutationDelete.isPending ? 'Deleting...' : 'Delete Comment'}
        </MenuItem>
      </Menu>
    </>
  );
}

type Props = {
  comment: IComment
  postId: string
  isOwner: boolean
}

function CommentItem({ comment, postId, isOwner }: Props) {
  return (
    <Box
      id={`comment-${comment.id}`}
      sx={{
        gap: 1,
        paddingX: 2,
        paddingY: 1.5,
        marginBottom: 1.5,
        borderRadius: 4,
        bgcolor: '#ffffff',
        display: 'flex',
        flexDirection: 'column'
      }}>
      <Box
        sx={{
          gap: .5,
          display: 'flex',
          flexDirection: 'column'
        }}>
        <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link href={`/profile/${comment.user.id}`} passHref>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                paddingRight: 1,
                '&:hover': {
                  cursor: 'pointer',
                  bgcolor: '#f0f0f0',
                  borderRadius: '50px',
                }
              }}
            >
              <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                <TeacherAvatar verified={comment.user.verified} profilePicUrl={comment.user.profile_pic_url} />
                <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                    <Typography
                      sx={{
                        fontWeight: 'bold',
                        fontSize: { xs: 12, sm: 14 }
                      }}>{comment.user.teacher_name ?? 'User not found'}</Typography>
                    <Typography sx={{ fontSize: { xs: 12, sm: 14 }, paddingLeft: 1 }} color='textSecondary'>{comment.user.title ?? ''}</Typography>
                  </Box>
                  <Typography sx={{ fontSize: { xs: 10, sm: 12 } }} color='textSecondary'>{timeAgo(comment.timestamp)}</Typography>
                </Box>
              </Box>
            </Box>
          </Link>
          {/* only owners get a menu, so other comments don't create a delete mutation at all */}
          {isOwner && <CommentMenu commentId={comment.id} postId={postId} />}
        </Box>
        {comment.body &&
          <Box
            sx={{
              fontSize: { xs: 14, sm: 16 },
              color: '#424242',
              '& a': {
                color: 'blue',
                textDecoration: 'underline',
              },
              margin: 0
            }}
            dangerouslySetInnerHTML={{ __html: comment.body }}
            component="p"
            role='comment'
          />}
      </Box>
      <VoteButtons
        upvotes={comment.upvotes}
        downvotes={comment.downvotes}
        has_upvoted={comment.has_upvoted}
        has_downvoted={comment.has_downvoted}
        postId={comment.id}
        type='comment'
      />
    </Box>
  );
}

export default React.memo(CommentItem);
