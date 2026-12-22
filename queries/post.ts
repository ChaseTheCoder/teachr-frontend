import { InfiniteData, Query, QueryClient, queryOptions } from '@tanstack/react-query';
import { getDataNoToken } from '../services/unauthenticatedApiCalls';
import { IFeedPost, IPost, IProfileBatch } from '../types/types';
import { tick, withRecentVotes } from './voteState';

// Every query that holds posts is listed here, so a change to a post can reach every copy of it.
export const postKeys = {
  feed: (feedUrl: string) => ['postsFeed', feedUrl] as const,
  search: (searchParam: string, viewerId: string | undefined) => ['searchFeed', searchParam, viewerId] as const,
  byProfile: (profileId: string, viewerId: string | undefined) => ['posts', profileId, viewerId] as const,
  byGroup: (groupId: string) => ['group', 'posts', groupId] as const,
  // the viewer is in the key because the response has per-user fields (has_upvoted / has_downvoted)
  detail: (postId: string, viewerId: string | undefined) => ['post', postId, viewerId] as const,
  preview: (postId: string) => ['postPreview', postId] as const,
};

// A post as a list (feed, search, profile activity) already had it, handed to the post page
// so it can show the post at once instead of a skeleton while its own request runs.
export type PostPreview = {
  post: IPost;
  profile: IProfileBatch;
};

type PostPatch = (post: IPost) => IPost;

// returns the same array when nothing changed, so untouched cards and pages keep their identity and skip rendering
function mapPosts(posts: IPost[], patch: PostPatch): IPost[] {
  let changed = false;
  const next = posts?.map((post) => {
    const patched = patch(post);
    if (patched !== post) changed = true;
    return patched;
  });
  return changed ? next : posts;
}

function patchQueryData({ queryKey, state: { data } }: Query, patch: PostPatch): unknown {
  if (!data) return data;
  switch (queryKey[0]) {
    case 'postsFeed':
    case 'searchFeed': {
      const feed = data as InfiniteData<IPost[]>;
      const pages = feed.pages.map((page) => mapPosts(page, patch));
      return pages.some((page, i) => page !== feed.pages[i]) ? { ...feed, pages } : feed;
    }
    case 'group':
      return queryKey[1] === 'posts' ? mapPosts(data as IPost[], patch) : data;
    case 'posts':
      return mapPosts(data as IPost[], patch);
    case 'post':
      return patch(data as IPost);
    case 'postPreview': {
      const preview = data as PostPreview;
      const post = patch(preview.post);
      return post === preview.post ? preview : { ...preview, post };
    }
    default:
      return data;
  }
}

// Applies a change to every cached copy of a post. `patch` must return the post it was given when it has nothing to
// change, and must not touch `user`, which is an object in some responses and an id in others.
export function patchPosts(queryClient: QueryClient, patch: PostPatch) {
  queryClient.getQueryCache().getAll().forEach((query) => {
    const data = patchQueryData(query, patch);
    // setState instead of setQueryData, which would also mark the whole list as freshly fetched and drop a pending invalidation
    if (data !== query.state.data) query.setState({ data });
  });
}

export function changeCommentCount(queryClient: QueryClient, postId: string, change: number) {
  patchPosts(queryClient, (post) => (post.id === postId ? { ...post, comments: post.comments + change } : post));
}

// Wraps every request for posts, and brings the other cached copies of those posts up to the same counts,
// so the feed and the post page never disagree about a post one of them just loaded.
export async function fetchPosts<T extends IPost | IFeedPost>(queryClient: QueryClient, request: () => Promise<T[]>): Promise<T[]> {
  const requestedAt = tick();
  const response = await request();
  if (!response) return response;
  const posts = withRecentVotes('post', response, requestedAt);

  const fresh = new Map<string, IPost | IFeedPost>(posts.map((post) => [post.id, post]));
  patchPosts(queryClient, (post) => {
    const latest = fresh.get(post.id);
    if (
      !latest ||
      (latest.upvotes === post.upvotes &&
        latest.downvotes === post.downvotes &&
        latest.has_upvoted === post.has_upvoted &&
        latest.has_downvoted === post.has_downvoted &&
        latest.comments === post.comments)
    ) return post;
    const { upvotes, downvotes, has_upvoted, has_downvoted, comments } = latest;
    return { ...post, upvotes, downvotes, has_upvoted, has_downvoted, comments };
  });
  return posts;
}

export const postQueryOptions = (queryClient: QueryClient, postId: string, viewerId: string | undefined) =>
  queryOptions({
    queryKey: postKeys.detail(postId, viewerId),
    queryFn: async (): Promise<IPost> => {
      const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/post/${postId}/${viewerId ? `?user_id=${viewerId}` : ''}`;
      const [post] = await fetchPosts(queryClient, async () => [await getDataNoToken(url)]);
      return post;
    },
    // reopening a post shows the cached copy at once and refreshes it behind the scenes
    staleTime: 1000 * 60,
  });

// Called by a post card just before it navigates to the post page.
export function setPostPreview(queryClient: QueryClient, post: IPost | IFeedPost, profile: IProfileBatch) {
  queryClient.setQueryData<PostPreview>(postKeys.preview(post.id), {
    // the feed embeds the author object in post.user; the post page expects the author's id there, as the post endpoint returns it
    post: { ...post, user: profile.id },
    profile,
  });
}
