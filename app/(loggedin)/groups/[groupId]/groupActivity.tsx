'use client'

import { getData } from "../../../../services/authenticatedApiCalls";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Box, Typography } from "@mui/material";
import Post from "../../../../components/post/post";
import { fetchPosts, postKeys } from "../../../../queries/post";
import { IFeedPost } from "../../../../types/types";

interface GroupActivityProps {
  isPublic: boolean;
  isMember: boolean;
  isAdmin: boolean;
  groupId: string;
  profileId: string;
}
const GroupActivity: React.FC<GroupActivityProps> = ({isPublic, isMember, isAdmin, groupId, profileId}) => {
  const queryClient = useQueryClient();
  const { data: groupPosts, isLoading: isLoadingGroupPosts, isError: isErrorGroupPosts } = useQuery({
    queryKey: postKeys.byGroup(groupId),
    queryFn: () => fetchPosts<IFeedPost>(queryClient, () => getData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/posts/group/${groupId}/?user_id=${profileId}`)),
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    enabled: !!profileId && !!groupId,
  });

  if(!isPublic && !isMember) {
    return (
      <div>
        <Typography
          color='textSecondary'
          sx={{
            fontSize: {xs: 24, md: 28},
            fontWeight: 'bold',
            mt: 2
          }}>
          Join the group to see activity
        </Typography>
      </div>
    );
  }

  if(isLoadingGroupPosts) {
    return (
      <div>
        <Typography
          color='textSecondary'
          sx={{
            fontSize: {xs: 24, md: 28},
            fontWeight: 'bold',
            mt: 2
          }}>
          Loading activity...
        </Typography>
      </div>
    );
  }

  return (
    <>
      {groupPosts && groupPosts.length > 0 ? (
        <Box
          sx={{
            gap: 1,
            display: 'flex',
            flexDirection: 'column'
          }}>
          {groupPosts.map((post) => (
            <Post
              key={post.id}
              post={post}
              profile={post.user}
              adminId={isAdmin && profileId}
            />
          ))}
        </Box>
      ) : (
        <div>
          <Typography
            color='textSecondary'
            sx={{
              fontSize: {xs: 24, md: 28},
              fontWeight: 'bold',
              mt: 2
            }}>
            No activity yet
          </Typography>
        </div>
      )}
    </>
  );
}

export default GroupActivity;