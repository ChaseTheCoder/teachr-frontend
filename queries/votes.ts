import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { postOrPatchData } from '../services/authenticatedApiCalls';
import { patchComments, refreshComments } from './comments';
import { patchPosts, postQueryOptions } from './post';
import { useProfile } from './profile';
import { getVoteRecord, setVoteRecord, tick, Votable, Vote, voteOf, VoteType, withVote } from './voteState';

export type VoteTarget = {
  type: VoteType;
  item: Votable;
  postId: string; // the post itself, or the post a comment belongs to
};

function showVote(queryClient: QueryClient, { type, item, postId }: VoteTarget, vote: Vote) {
  if (type === 'post') {
    patchPosts(queryClient, (post) => (post.id === item.id ? withVote(post, vote) : post));
  } else {
    patchComments(queryClient, postId, (comments) =>
      comments.map((comment) => (comment.id === item.id ? withVote(comment, vote) : comment))
    );
  }
}

// The endpoint toggles: sending the vote you already have removes it, and sending the other one switches.
const actionFor = (from: Vote, to: Vote) => ((to ?? from) === 'up' ? 'upvote' : 'downvote');

async function castVote(queryClient: QueryClient, target: VoteTarget, viewerId: string, clicked: 'up' | 'down') {
  const { type, item, postId } = target;
  const existing = getVoteRecord(type, item.id);
  const record = existing?.isSending
    ? existing
    : { confirmed: voteOf(item), desired: voteOf(item), isSending: false, settledAt: 0 };
  setVoteRecord(type, item.id, record);

  record.desired = record.desired === clicked ? null : clicked;
  showVote(queryClient, target, record.desired);

  // One request at a time per item, because toggles that overlap or arrive out of order leave the wrong vote.
  // The loop already running picks up this click, and fast clicks that cancel out are never sent.
  if (record.isSending) return;
  record.isSending = true;
  try {
    while (record.desired !== record.confirmed) {
      const sending = record.desired;
      await postOrPatchData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/${type}/${item.id}/vote/`, 'PATCH', {
        action: actionFor(record.confirmed, sending),
        user: viewerId,
      });
      record.confirmed = sending;
    }
    record.isSending = false;
    record.settledAt = tick();
  } catch (error) {
    console.error('Error saving vote:', error);
    record.desired = record.confirmed;
    record.isSending = false;
    record.settledAt = tick();
    showVote(queryClient, target, record.confirmed);
    // the request may have reached the server before it failed, so check what was really saved
    if (type === 'post') {
      queryClient.prefetchQuery({ ...postQueryOptions(queryClient, postId, viewerId), staleTime: 0 });
    } else {
      refreshComments(queryClient, postId);
    }
  }
}

export function useVote(target: VoteTarget) {
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  return {
    canVote: !!profile,
    vote: (clicked: 'up' | 'down') => {
      if (profile) castVote(queryClient, target, profile.id, clicked);
    },
  };
}
