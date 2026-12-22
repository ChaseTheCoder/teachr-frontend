// The viewer's votes, kept separately from the posts and comments that display them so a
// response that was already on its way when they clicked can't undo what they see.

export type VoteType = 'post' | 'comment';
export type Vote = 'up' | 'down' | null;

export interface Votable {
  id: string;
  upvotes: number;
  downvotes: number;
  has_upvoted: boolean | null;
  has_downvoted: boolean | null;
}

export type VoteRecord = {
  confirmed: Vote; // what the server last accepted
  desired: Vote; // what the viewer last chose, and what the screen shows
  isSending: boolean;
  settledAt: number; // tick at which sending last finished
};

const records = new Map<string, VoteRecord>();
const recordKey = (type: VoteType, id: string) => `${type}:${id}`;

// a counter rather than Date.now(), so two events in the same millisecond still have an order
let clock = 0;
export const tick = () => ++clock;

export const getVoteRecord = (type: VoteType, id: string) => records.get(recordKey(type, id));
export const setVoteRecord = (type: VoteType, id: string, record: VoteRecord) => {
  records.set(recordKey(type, id), record);
};

export const voteOf = (item: Votable): Vote =>
  item.has_upvoted ? 'up' : item.has_downvoted ? 'down' : null;

// Works from the item's own flags, so it's safe to apply twice, and to copies whose counts differ.
export function withVote<T extends Votable>(item: T, vote: Vote): T {
  const current = voteOf(item);
  if (current === vote) return item;
  return {
    ...item,
    upvotes: item.upvotes + Number(vote === 'up') - Number(current === 'up'),
    downvotes: item.downvotes + Number(vote === 'down') - Number(current === 'down'),
    has_upvoted: vote === 'up',
    has_downvoted: vote === 'down',
  };
}

// Puts back any vote the response may have missed: one still being sent, or one that settled after the request began.
export function withRecentVotes<T extends Votable>(type: VoteType, items: T[], requestedAt: number): T[] {
  return items.map((item) => {
    const record = getVoteRecord(type, item.id);
    return record && (record.isSending || record.settledAt > requestedAt) ? withVote(item, record.desired) : item;
  });
}
