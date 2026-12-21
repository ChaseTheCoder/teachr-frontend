import { QueryClient } from '@tanstack/react-query';
import { IPost, IProfileBatch } from '../types/types';

// A post as a list (feed, search, profile activity) already had it, handed to the post page
// so it can show the post at once instead of a skeleton while its own request runs.
export type PostPreview = {
  post: IPost;
  profile: IProfileBatch;
};

const postPreviewKey = (postId: string) => ['postPreview', postId] as const;

// Called by a post card just before it navigates to the post page.
export function setPostPreview(queryClient: QueryClient, post: IPost, profile: IProfileBatch) {
  queryClient.setQueryData<PostPreview>(postPreviewKey(post.id), {
    // the feed embeds the author object in post.user; the post page expects the author's id there, as the post endpoint returns it
    post: { ...post, user: profile.id },
    profile,
  });
}

// Undefined when the user came to the post page directly (no list handed it over).
export function getPostPreview(queryClient: QueryClient, postId: string) {
  return queryClient.getQueryData<PostPreview>(postPreviewKey(postId));
}
