'use client'

import { Grid } from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getData } from "../../../../services/authenticatedApiCalls";
import { IProfile } from "../../../../types/types";
import { useUserContext } from "../../../../context/UserContext";
import UserPost from "./userPost";
import Comments from "./comments";
import PostComment from "./postComment";

type Props = {
  postId: string
}

export default function PostView({ postId }: Props) {
  const { user, auth0Id, isLoadingUser } = useUserContext();
  const queryClient = useQueryClient()
  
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

  if(isLoadingUser || isLoadingProfileData) return (null);
  
  return (
    <Grid container spacing={1}>
      <Grid
        size={{
          xs: 12,
          md: 10
        }}>
        <UserPost
          postId={postId}
          currentUserId={profileData?.id}
        />
        <PostComment postId={postId} />
        <Comments
          postId={postId}
          currentUserId={profileData?.id}
        />
      </Grid>
    </Grid>
  );
}