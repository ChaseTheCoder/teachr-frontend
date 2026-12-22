import React, { useState } from 'react';
import { Box, IconButton, Menu, MenuItem, Typography } from '@mui/material';
import { DeleteOutlined, MoreVert } from '@mui/icons-material';
import Link from 'next/link';
import { useDeleteComment } from '../../../../queries/comments';
import { timeAgo } from '../../../../utils/time';
import TeacherAvatar from '../../../../components/post/avatar';
import VoteButtons from '../../../../components/post/voteButtons';
import { IComment } from '../../../../types/types';
import RichText from '../../../../components/richText';

type MenuProps = {
  comment: IComment
  postId: string
}

// Owns its own open state and delete mutation, so opening one comment's menu re-renders only this menu
function CommentMenu({ comment, postId }: MenuProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const deleteComment = useDeleteComment(postId);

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
          // the comment leaves the list at once, and comes back if the delete fails
          onClick={() => deleteComment.mutate(comment)}
          sx={{ gap: 3, fontSize: 'small' }}
        >
          <DeleteOutlined fontSize='small' />
          Delete Comment
        </MenuItem>
      </Menu>
    </>
  );
}

type Props = {
  comment: IComment
  postId: string
  isOwner: boolean
  // still being sent, so it has no id on the server to vote on or delete yet
  isPending?: boolean
}

function CommentItem({ comment, postId, isOwner, isPending = false }: Props) {
  return (
    <Box
      id={`comment-${comment.id}`}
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
                      fontSize: { xs: 10, sm: 12 }
                    }}>{comment.user.teacher_name ?? 'User not found'}</Typography>
                  <Typography sx={{ fontSize: { xs: 10, sm: 12 }, paddingLeft: 1 }} color='textSecondary'>{comment.user.title ?? ''}</Typography>
                </Box>
                <Typography sx={{ fontSize: { xs: 10, sm: 12 } }} color='textSecondary'>{timeAgo(comment.timestamp)}</Typography>
              </Box>
            </Box>
          </Box>
        </Link>
        {/* only owners get a menu, so other comments don't create a delete mutation at all */}
        {isOwner && !isPending && <CommentMenu comment={comment} postId={postId} />}
      </Box>
      {comment.body && <RichText html={comment.body} />}
      <VoteButtons type='comment' item={comment} postId={postId} disabled={isPending} />
    </Box>
  );
}

export default React.memo(CommentItem);
