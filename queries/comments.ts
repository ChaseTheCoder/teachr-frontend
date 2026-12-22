import { QueryClient, queryOptions, useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import { deleteData, postOrPatchData } from '../services/authenticatedApiCalls';
import { getDataNoToken } from '../services/unauthenticatedApiCalls';
import { IComment, IProfileBatch } from '../types/types';
import { changeCommentCount } from './post';
import { tick, withRecentVotes } from './voteState';

const commentsKey = (postId: string) => ['comments', postId] as const;
const addCommentKey = (postId: string) => ['addComment', postId] as const;

// comments the viewer has deleted; a response that was requested before the delete finished may still include them
const deletedIds = new Set<string>();

export const commentsQueryOptions = (postId: string, viewerId: string | undefined) =>
  queryOptions({
    // the viewer is in the key because the response has per-user fields (has_upvoted / has_downvoted)
    queryKey: [...commentsKey(postId), viewerId] as const,
    queryFn: async (): Promise<IComment[]> => {
      const requestedAt = tick();
      const response: IComment[] = await getDataNoToken(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/post/${postId}/comments/${viewerId ? `?user_id=${viewerId}` : ''}`
      );
      return withRecentVotes('comment', response, requestedAt).filter((comment) => !deletedIds.has(comment.id));
    },
    staleTime: 1000 * 60,
  });

export function patchComments(queryClient: QueryClient, postId: string, patch: (comments: IComment[]) => IComment[]) {
  queryClient.getQueryCache().findAll({ queryKey: commentsKey(postId) }).forEach((query) => {
    const comments = query.state.data as IComment[] | undefined;
    if (comments) query.setState({ data: patch(comments) });
  });
}

export const refreshComments = (queryClient: QueryClient, postId: string) =>
  queryClient.invalidateQueries({ queryKey: commentsKey(postId) });

type NewComment = { body: string; author: IProfileBatch };

export function useAddComment(postId: string, { onError }: { onError: (body: string) => void }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: addCommentKey(postId),
    mutationFn: ({ body, author }: NewComment): Promise<IComment> =>
      postOrPatchData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/post/${postId}/comments/`, 'POST', {
        user: author.id,
        body,
      }),
    // the comment itself shows through usePendingComments, so a failure has nothing to undo in the list
    onMutate: () => changeCommentCount(queryClient, postId, 1),
    onSuccess: (created) => {
      const append = () => patchComments(queryClient, postId, (comments) =>
        comments.some((comment) => comment.id === created.id) ? comments : [...comments, created]
      );
      append();
      // picks up anyone else's replies; append again in case the list was still on its first load, started before this reply
      refreshComments(queryClient, postId).then(append);
    },
    onError: (error, { body }) => {
      console.error('Error posting comment:', error);
      changeCommentCount(queryClient, postId, -1);
      onError(body);
    },
  });
}

// Replies still being sent, shaped like comments so the list can show them right away.
export function usePendingComments(postId: string): IComment[] {
  return useMutationState({
    filters: { mutationKey: addCommentKey(postId), status: 'pending' },
    select: (mutation): IComment => {
      const { body, author } = mutation.state.variables as NewComment;
      return {
        id: `pending-${mutation.mutationId}`,
        user: author,
        body,
        timestamp: new Date(mutation.state.submittedAt).toISOString(),
        upvotes: 0,
        downvotes: 0,
        has_upvoted: false,
        has_downvoted: false,
      };
    },
  });
}

export function useDeleteComment(postId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (comment: IComment) =>
      deleteData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/comment/${comment.id}/`),
    onMutate: (comment) => {
      let index = 0;
      deletedIds.add(comment.id);
      patchComments(queryClient, postId, (comments) => {
        index = Math.max(0, comments.findIndex(({ id }) => id === comment.id));
        return comments.filter(({ id }) => id !== comment.id);
      });
      changeCommentCount(queryClient, postId, -1);
      return { index };
    },
    onError: (error, comment, context) => {
      console.error('Error deleting comment:', error);
      deletedIds.delete(comment.id);
      patchComments(queryClient, postId, (comments) =>
        comments.some(({ id }) => id === comment.id) ? comments : [...comments.slice(0, context.index), comment, ...comments.slice(context.index)]
      );
      changeCommentCount(queryClient, postId, 1);
      refreshComments(queryClient, postId);
    },
  });
}
