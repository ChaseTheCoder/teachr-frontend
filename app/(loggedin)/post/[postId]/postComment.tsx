'use client'

import React, { useState } from 'react';
import { Box, Button, Skeleton } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getData, postOrPatchData } from '../../../../services/authenticatedApiCalls';
import { IProfile } from '../../../../types/types';
import { useUserContext } from '../../../../context/UserContext';
import Editor from '../../../../components/editor';

type Props = {
  postId: string
}

export default function PostComment({ postId }: Props) {
  const queryClient = useQueryClient();
  const { user, auth0Id, isLoadingUser } = useUserContext();
  const [body, setBody] = useState('');
  const [isLoading, setLoading] = useState(false);
  const [isTextFieldFocused, setTextFieldFocused] = useState(false);
  // stay open while there's a draft, even after the editor loses focus, so text and the Post button never disappear
  const isExpanded = isTextFieldFocused || body !== '';
  
  const { data: profileData, isFetching: isFetchingProfileData, isLoading: isLoadingProfileData, isError: isErrorProfileData } = useQuery<IProfile>({
    queryKey: ['profile'],
    queryFn: () => getData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/profile_auth0/${auth0Id}`),
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    enabled: !!auth0Id,
    initialData: () => {
      return queryClient.getQueryData(['profile']);
    },
  });

  console.log('Profile Data:', profileData);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    console.log('Submitting comment:', body);
    console.log('Current User ID:', profileData?.id);
    
    // Add validation to ensure profileData exists
    if (!profileData?.id) {
      console.error('Profile data not available');
      return;
    }
    
    setLoading(true);

    const newComment = {
      user: profileData.id,
      body: body
    };

    try {
      await postOrPatchData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/post/${postId}/comments/`, 'POST', newComment);
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      setBody('');
    } catch (error) {
      console.error('Error posting new data:', error);
    } finally {
      setLoading(false);
      setTextFieldFocused(false);
    }
  };

  if (isLoadingUser || isLoadingProfileData) return (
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
      sx={{ marginBottom: 1.5}}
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
        marginBottom: 1.5,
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
        {isExpanded && (
          <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-end', paddingBottom: 1 }}>
            <Button
              onClick={() => {
                // discard the draft and collapse back to the one-line box
                setBody('');
                setTextFieldFocused(false);
              }}
              color='error'
            >
              Cancel
            </Button>
            <Button
              type='submit'
              variant='contained'
              color='success'
              disabled={body === '' || isLoadingProfileData || !profileData?.id} // Check for profileData.id specifically
              loading={isLoading}
            >
              Post
            </Button>
          </Box>
        )}
      </form>
    </Box>
  );
}