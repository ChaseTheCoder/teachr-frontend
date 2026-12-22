'use client'

import React, { useState } from 'react';
import { Box, Button, FormHelperText, Skeleton } from '@mui/material';
import { useAddComment } from '../../../../queries/comments';
import { useUserContext } from '../../../../context/UserContext';
import Editor from '../../../../components/editor';
import { IProfile } from '../../../../types/types';

type Props = {
  postId: string
  currentUser: IProfile | undefined
}

export default function PostComment({ postId, currentUser }: Props) {
  const { user, isLoadingUser } = useUserContext();
  const [body, setBody] = useState('');
  const [isTextFieldFocused, setTextFieldFocused] = useState(false);
  // stay open while there's a draft, even after the editor loses focus, so text and the Post button never disappear
  const isExpanded = isTextFieldFocused || body !== '';

  const addComment = useAddComment(postId, {
    // give the text back, ahead of anything typed since, so a failed reply is never lost
    onError: (failedBody) => setBody((draft) => failedBody + draft),
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!currentUser || body === '') return;
    // the reply shows in the list right away, so the editor can clear and collapse without waiting
    addComment.mutate({ body, author: currentUser });
    setBody('');
    setTextFieldFocused(false);
  };

  if (isLoadingUser) return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }} >
      <Skeleton variant='rounded' height={80} />
    </Box>
  )

  if(!isLoadingUser && !user) return (
    <Button
      color='success'
      href={'/auth/login?screen_hint=signup&returnTo=/signup'}
      variant='contained'
      size='large'
      sx={{
        marginY: 2,
        // on mobile, make it block-level at its content width so auto margins can center it
        display: { xs: 'flex', sm: 'inline-flex' },
        width: { xs: 'fit-content', sm: 'auto' },
        marginX: { xs: 'auto', sm: 0 },
      }}
    >
      Signup to join the conversation!
    </Button>
  );

  return (
    <Box
      sx={{
        gap: 1,
        paddingX: 2,
        paddingTop: 1.5,
        marginBottom: .5,
        borderRadius: 4,
        bgcolor: '#ffffff',
        display: 'flex',
        flexDirection: 'column'
      }}>
      <form onSubmit={handleSubmit}>
        <Box sx={{
          mb: isExpanded ? 2 : 1.5
        }}>
          {isExpanded ? (
            <Editor
              onChange={(data) => {
                setBody(data);
              }}
              value={body}
              placeholder='Respond to Post'
              setIsTextFieldFocused={setTextFieldFocused}
              autoFocus
            />
          ) : (
            // lightweight stand-in until the user starts a reply; focusing it swaps in the full editor
            <Box
              component='button'
              type='button'
              onFocus={() => setTextFieldFocused(true)}
              onClick={() => setTextFieldFocused(true)}
              sx={{
                width: '100%',
                textAlign: 'left',
                paddingX: '15px',
                paddingY: 1.25,
                border: '1px solid #ccc',
                borderRadius: 3,
                bgcolor: '#fff',
                color: 'text.disabled',
                fontStyle: 'italic',
                fontSize: { xs: 14, sm: 16 },
                fontFamily: 'inherit',
                cursor: 'text',
                '&:hover': { borderColor: '#999' },
              }}
            >
              Respond to Post
            </Box>
          )}
        </Box>
        {addComment.isError && body !== '' && (
          <FormHelperText error role='alert'>Your reply wasn&apos;t posted. Please try again.</FormHelperText>
        )}
        {isExpanded && (
          <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-end', paddingBottom: 1 }}>
            <Button
              onClick={() => {
                // discard the draft and collapse back to the one-line box
                setBody('');
                setTextFieldFocused(false);
                addComment.reset(); // clears a failed attempt's message, so it doesn't show on the next draft
              }}
              color='error'
            >
              Cancel
            </Button>
            <Button
              type='submit'
              variant='contained'
              color='success'
              disabled={body === '' || !currentUser}
            >
              Post
            </Button>
          </Box>
        )}
      </form>
    </Box>
  );
}