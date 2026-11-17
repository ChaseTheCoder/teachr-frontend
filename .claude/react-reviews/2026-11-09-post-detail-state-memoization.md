# Re-renders, state placement & memoization — `app/(loggedin)/post/[postId]`

**Subject:** Re-renders & state placement (catalog #1) and memoization (#3), plus linked reconciliation (#4) and data-fetching findings that drive renders in the same code.
**Scope:** `app/(loggedin)/post/[postId]/{page,layout,userPost,comments,postComment}.tsx`, plus `components/editor.tsx` since the comment form renders it.
**Mode:** Suggestions, with #1–#7 applied. `tsc --noEmit` passes.
**Findings:** 8 (3 bugs, 3 perf, 2 maintainability).
**Already helps here:** the feed work memoized the `UserContext` value and derived `disabled` in `VoteButtons`, and both apply on this page.

---

## Render traces: what happens today

### Posting a comment
1. Submit → `postOrPatchData` → `invalidateQueries(['comments', postId])`.
2. The comments query goes `isFetching` → `Comments` hits `if (isLoadingComments || isFetchingComments)` and **returns the skeleton**. This **unmounts `PostComment` (the Quill editor) and every comment** with its `VoteButtons`.
3. `PostComment`'s `finally` then runs `setBody('')`/`setLoading(false)` on a component that is already gone. The editor is cleared only because it remounts with fresh state.
4. Refetch resolves → everything **mounts again from scratch**: Quill re-initialises, every avatar and `VoteButtons` mounts, and the page jumps as the list collapses and regrows.

Deleting a comment does the same.

### Opening one comment's ⋮ menu
1. `setOpen`, `setAnchorEl`, and `setSelectedCommentId` live in `Comments` → **the whole list re-renders**, including every comment's `VoteButtons`, to show one popper.

---

## 1. `layout.tsx` is treated by Next.js as this route's layout (**bug**, maintainability) — ✅ applied (`postView.tsx`, `postId` passed from `page.tsx`)
`layout.tsx`, `page.tsx`

- **Concept:** In the App Router, a file named `layout.tsx` in a route folder *is* that segment's layout. Next wraps `page.tsx` in it as `children`.
- **Problem:** `PostLayout` is rendered twice by design: once by Next as the layout, and once by `page.tsx` as `<PostLayout />`. The layout never renders `{children}`, so the page's copy is thrown away. The page works by accident: what you see is the *layout* instance. Adding `{children}` someday, or adding a real layout, would render the post twice. It's also confusing to read.
- **Suggestion:** Rename it to a normal component (e.g. `postView.tsx`) and keep `page.tsx` rendering it. While there, pass `postId` from the page's `params` as a prop instead of calling `useParams()` in a client component.
- **See it:** Add `{children}` inside the `Grid` in `layout.tsx`, and the post and comments appear twice.

## 2. Comments show a skeleton on *every* fetch, unmounting the editor and list (**bug**, perf) — ✅ applied (no refresh shimmer added)
`comments.tsx:79-90`

- **Concept:** `isLoading` = no data yet. `isFetching` = any request in flight, including refetches with data already on screen. Full-screen skeletons belong to `isLoading`. Refetches should keep the UI mounted.
- **Problem:** Gating on `isLoading || isFetching` tears down the whole subtree on every refetch (see the trace above). The user loses their place, the editor remounts, and every comment mounts again.
- **Suggestion:**
  - Gate the skeleton on `isLoading` only.
  - Render `<PostComment>` *above* the gate so the form never unmounts.
  - Optionally reuse the feed's `isRefreshing` shimmer pattern while `isFetching`.
  ```tsx
  return (
    <>
      <PostComment postId={postId} />
      {isLoadingComments ? <CommentsSkeleton /> : /* list */}
    </>
  );
  ```
- **Related:** once comments stop remounting, `VoteButtons`' copy-props-into-state means a comment keeps its local vote count even if a refetch brings new numbers. That's acceptable for now, but it's the same "update the cache on vote" item left open from the feed review.

## 3. One menu state for the whole comment list (**bug** + perf) — ✅ applied (`commentItem.tsx`; MUI `Menu` instead of `Popper` + `ClickAwayListener`)
`comments.tsx:19-43, 147-151, 190-215`

- **Concept:** Put state at the lowest component that needs it. A per-item UI toggle shouldn't live in the list's parent.
- **Problem:**
  - **Perf:** every menu toggle re-renders every comment (trace above).
  - **Toggle bug (verify):** with the menu open, clicking the same ⋮ button fires the document `mousedown` handler first (closes it). Then the button's `onClick` runs `setOpen(open ? false : true)` against the re-rendered `open === false` and **reopens it**. The button can't close its own menu.
  - **Switching comments:** with A's menu open, clicking B's ⋮ toggles `open` to false while moving the anchor to B. It takes two clicks to open B's menu.
- **Suggestion:** Extract a module-scope `CommentItem` (the JSX in the `.map`) that owns `anchorEl`/`open` and its own delete mutation, and wrap the popper in MUI's `ClickAwayListener` instead of the manual `document` listener. `Comments` then holds no UI state and re-renders only when the comment data changes. `selectedCommentId` disappears, because each item knows its own id.
  ```tsx
  {comments.map(comment => (
    <CommentItem key={comment.id} comment={comment} postId={postId} isOwner={currentUserId === comment.user.id} />
  ))}
  ```

## 4. `profileParam` derived via effects in `Comments` and `UserPost` (perf) — ✅ applied (incl. `profileParam` in the post query key)
`comments.tsx:24, 45-51`, `userPost.tsx:31, 46-54`

- **Concept:** Same as feed #2/#3. If you can compute it from props or state, compute it during render.
- **Problem:** Both start as `null`, render once with the query disabled, then set state and render again before fetching. That's an extra render and a one-render delay on the critical path, in each component.
- **Suggestion:**
  ```tsx
  // comments.tsx
  const profileParam = currentUserId ? `/?user_id=${currentUserId}` : '/';
  // userPost.tsx — use the prop the parent already passes
  const profileParam = currentUserId ? `?user_id=${currentUserId}` : '';
  ```
  Drop the `profileParam !== null` checks in `enabled`. The parent already waits for the user and profile before rendering these components, so `currentUserId` is final on their first render.
- **Caveat / small bug:** `userPost`'s query key is `['post', postId]` but the URL includes `user_id`, and the response has user-specific fields (`has_upvoted`). Add `profileParam` to the key (`['post', postId, profileParam]`), as `Comments` already does, so a cached logged-out copy is never shown to a logged-in user.

## 5. Redundant `['profile']` queries and unused query fields (perf, maintainability) — ✅ applied (query definition moved to `queries/profile.ts`; `PostView` is the only subscriber on this page)
`layout.tsx:18`, `userPost.tsx:29-44`, `postComment.tsx:17-33`, `comments.tsx:53`

- **Concept:** Feed #6. Every `useQuery` is a subscription, and every result field you read is something that can trigger a re-render.
- **Problem:**
  - `UserPost` re-subscribes to `['profile']` only to get `profileData.id`, which the parent already passes as `currentUserId`.
  - `PostComment` does the same for `profileData.id`.
  - Unused `isFetching…`/`isError…` fields appear in `layout`, `userPost` (both queries), and `postComment`. Unused `user`/`isLoadingUser` destructures from context are harmless to performance, but they add noise.
- **Suggestion:**
  - `UserPost`: delete its profile query, the `useUserContext` call, and the effect. Use `currentUserId` in the delete URL.
  - `PostComment`: take `currentUserId` as a prop. Keep `useUserContext` only for `user`, which drives the signup button.
  - Destructure only the fields each component reads.

## 6. `PostComment` mirrors request status in state (maintainability) — ✅ applied (`onSuccess` awaits the refetch before collapsing the editor)
`postComment.tsx:19, 37-65`

- **Problem:** `isLoading`/`setLoading` reimplements what `useMutation` provides (`isPending`). The `finally` also runs after finding #2 has already unmounted the component. There are also three `console.log`s, one of which runs on **every render** (every keystroke).
- **Suggestion:** Move the POST into a `useMutation` (`onSuccess`: invalidate + `setBody('')`) and use `mutation.isPending` for the button's `loading`. Remove the logs.

## 7. Memoization: where it does and doesn't pay off here (perf, measure first) — ✅ applied (`React.memo(CommentItem)`; the two "don't"s left as is)

- **Do after #3:** `CommentItem` will re-render only when `Comments` does, and after #2/#3 that's mostly on data changes. Its props (`comment`, a boolean, a string) are stable thanks to `structuralSharing`, so `React.memo(CommentItem)` would *work*. Add it only if the Profiler still shows comment renders you don't want (e.g. when `isFetching` toggles, if you add a shimmer).
- **Don't:** `useCallback` for `Editor`'s `onChange`/`setIsTextFieldFocused`. `Editor` isn't memoized and is controlled by `body`, so it must re-render on each keystroke anyway. A stable callback buys nothing.
- **Don't:** `useMemo` for `post.body.replace(...)` in `UserPost`. It's a cheap string op, and after #5 `UserPost` rarely re-renders.
- **Already right:** the editor's `body` state lives in `PostComment`, not in `Comments` or the parent, so typing re-renders only the form, never the comment list. Keep it there.

## 8. Request waterfall (perf, larger)
`page.tsx`, `layout.tsx`, `userPost.tsx:64-76`

- **Problem:** Four serial steps before the post shows: Auth0 user → `['profile']` → `['post']` → `['posterProfile', post.user]`. Meanwhile `generateMetadata` **already fetches the post on the server** and throws it away.
- **Suggestion:** Fetch the post in `page.tsx` (sharing the request with `generateMetadata` via `React.cache`) and pass it to the client as `initialData`, or use a `HydrationBoundary`. Longer term, have the post-detail endpoint embed `user` like the feed endpoint does, which removes the `posterProfile` query. Note that `initialData` from the server can't include the viewer's `has_upvoted` unless the server knows the user, so either keep the per-user refetch or fetch per-user data separately.

---

## Suggested order
1. **#1** rename `layout.tsx` (no behavior change; makes the rest easier to reason about).
2. **#2** stop the skeleton on refetch (biggest visible improvement).
3. **#4 + #5** together (both touch the same queries in `UserPost`/`Comments`/`PostComment`).
4. **#3** extract `CommentItem` with its own menu state.
5. **#6** `useMutation` in `PostComment`.
6. Profile, then decide on **#7** `React.memo(CommentItem)`.
7. **#8** when you're ready for a server-data change.

## Looked fine
- `body` / `isTextFieldFocused` local to `PostComment`: correct placement.
- `UserPost`'s popper state is local to `UserPost` (one post, one menu).
- Comment keys use `comment.id`: stable and unique.
- `TeacherAvatar`, `Tags`, and `CommentCount` are plain presentational components, so nothing to change.

## Out-of-scope issues noticed
- `500.js`: Pages Router convention and does nothing in the App Router (same as `feed/500.js`).
- `comments.tsx:164` / `userPost.tsx:194`: `dangerouslySetInnerHTML` on user-authored HTML. Make sure the backend sanitizes it, or sanitize on render (e.g. DOMPurify). Otherwise this is stored XSS.
- `userPost.tsx:83`: `window.location.href = '/feed'` does a full reload after delete. Use `router.push('/feed')` and invalidate `postsFeed`.
- `comments.tsx:69`: delete-comment error logs "Error deleting post".
- `userPost.tsx:21-22`, `comments.tsx:15`: `String` (the object wrapper) instead of `string` in prop types.
- `postComment.tsx:76`: the signup `returnTo=/signup` drops the user's place. Consider returning to this post.

## Key takeaways
- In the App Router, file names are API: `layout`, `page`, `not-found`, `error`, and `loading` all mean something.
- `isLoading` for skeletons, `isFetching` for subtle indicators. Never swap the whole subtree out on a refetch.
- Per-item UI state (menus, toggles) belongs in the item, not the list.
- Memoize after moving state down, not instead of it. Moving state removes the renders; memo only skips them.
