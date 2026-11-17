'use client'

import { Grid } from "@mui/material";
import { useUserContext } from "../../../../context/UserContext";
import UserPost from "./userPost";
import Comments from "./comments";
import PostComment from "./postComment";
import { useProfile } from '../../../../queries/profile';

type Props = {
  postId: string
}

export default function PostView({ postId }: Props) {
  const { isLoadingUser } = useUserContext();
  // the one profile subscription on this page; children get the id as a prop
  const { data: profileData, isLoading: isLoadingProfileData } = useProfile();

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
        <PostComment postId={postId} currentUserId={profileData?.id} />
        <Comments
          postId={postId}
          currentUserId={profileData?.id}
        />
      </Grid>
    </Grid>
  );
}