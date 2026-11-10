# Re-renders & state placement — `app/(loggedin)/feed`

**Subject:** Re-renders & state placement (catalog #1), plus closely linked reconciliation (#4), context (#6), and memoization (#3) findings that drive re-renders in the same code.
**Scope:** `app/(loggedin)/feed/{page,feed-infinite,popular}.tsx`, plus `components/post/{post,avatar,voteButtons}.tsx` and `context/UserContext.tsx`, since the feed renders them N times.
**Mode:** Suggestions, with #1–#9 applied. `tsc --noEmit` passes; build not run.
**Findings:** 9 (2 bugs, 5 perf, 2 maintainability).

---

## Render trace: what one chip click does

### Before
1. `Popular` `setSelectedGrades` → **Popular renders**. `GradesAndTags` is a new component type, so every chip **remounts**.
2. `Popular`'s effect calls `onGradesChange` → Home `setSelectedGrades` → **Home, Popular, and InfiniteFeed render**. InfiniteFeed still holds the old `gradeParams`, so **every `Post` on every loaded page re-renders** for nothing.
3. InfiniteFeed's effect calls `setGradeParams` → **InfiniteFeed renders again**. The new `feedUrl` gives a new query key, so the feed goes `pending` and shows the loader.

That was 3 commits where 1 would do, and 2 of them were wasted.

### After (#1, #2, #5 applied)
1. Chip `onClick` → Home `toggleGrade` → **Home, Popular, and InfiniteFeed render once**. `GradesAndTags` keeps its type, so chips **update in place** (focus is kept). InfiniteFeed computes `gradeParams` during render, so `feedUrl` is already correct and the query switches keys in this same commit.

1 commit. The remaining cost is the new query key putting the feed into `pending` (expected), and #6/#7, which still re-render posts on fetch-status changes.

---

## 1. Filter state is duplicated and synced through effects (perf, maintainability) — ✅ applied
`page.tsx:9-18`, `popular.tsx:21-32`

- **Concept:** One source of truth. State lives at the lowest common owner and nowhere else.
- **Problem:** `Popular` owns `selectedGrades`/`selectedTags`, and `Home` owns a second copy, kept in sync by `useEffect → callback → setState`. Every change costs an extra render pass, and the parent's copy always lags one commit behind. On mount, the effects also push a fresh `[]` up, which re-renders Home once more.
- **Suggestion:** Make `Popular` controlled. Home keeps the state and passes `selectedGrades`, `selectedTags`, `onToggleGrade`, and `onToggleTag`. Delete Popular's local state and both effects.
  ```tsx
  // page.tsx
  const [selectedGrades, setSelectedGrades] = useState<string[]>([]);
  const toggleGrade = (id: string) =>
    setSelectedGrades(prev => prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]);
  <Popular selectedGrades={selectedGrades} onToggleGrade={toggleGrade} … />
  ```
  You can then drop the `useCallback`s in `page.tsx`. They exist only because Popular's effects list them as dependencies, which is a legitimate reason today but goes away with the effects.
- **See it:** Turn on React DevTools → "Highlight updates" and click a chip. Today you'll see flashes in 3 waves.

## 2. `gradeParams` / `tagParams` are derived state stored in state (perf) — ✅ applied
`feed-infinite.tsx:24-25, 51-64`

- **Concept:** If a value can be computed from props or state, compute it during render. Don't sync it with `useEffect` + `setState`.
- **Problem:** Each filter change renders InfiniteFeed once with stale params and then again with fresh ones. The comment on line 66 already applies this idea to `feedUrl`, but its inputs still arrive one render late.
- **Suggestion:**
  ```tsx
  const gradeParams = selectedGrades.map(g => `&grade_ids=${g}`).join('');
  const tagParams = selectedTags.map(t => `&tag_ids=${t}`).join('');
  ```
  `[].map().join('')` is already `''`, so the `length > 0` branches aren't needed.

## 3. `profileParam` / `isProfileParamReady` derived via an effect (perf, with a caveat) — ✅ applied
`feed-infinite.tsx:22-23, 40-49`

- **Problem:** Same pattern as #2. The feed query can only be enabled one render after the profile settles.
- **Suggestion:** Derive `profileParam` from `profileData?.id` during render. **Caveat:** the effect *latches* `isProfileParamReady = true` and never resets it, while a derived `!isFetchingProfileData && …` would turn false again on a profile refetch. That's harmless, since `enabled: false` keeps existing data, but it is a behavior change. Base readiness on `!isLoadingUser && !isLoadingProfileData` (not `isFetching`) to stay close to today's behavior.
- **Related (out of subject):** this is a request waterfall. The feed waits for the profile fetch.

## 4. The last page's posts remount when the next page arrives (**bug**) — ✅ applied (kept per-page Fragments instead of `flatMap`, since offset paging can repeat a post id across pages)
`feed-infinite.tsx:131-146`

- **Concept:** Reconciliation matches by type and key. A different element type or key means unmount + mount, which loses state.
- **Problem:** Posts on the last page render as `<div key={post.id}><Post/></div>`, and the others as `<Post key={"feed-"+post.id}/>`. When page N+1 loads, every post on page N changes both key and element type, so React **destroys and recreates** them. Consequences:
  - `VoteButtons` copies props into state (`useState(upvotes)`), so **a vote the user just cast on page N visually reverts** after scrolling further. The cached page data was never updated.
  - Avatar images and all MUI subtrees mount again.
  - Also, *every* post on the last page gets `ref={lastPostElementRef}`, not just the last one. It works only because each call disconnects the previous observer.
- **Suggestion:** Render posts uniformly and observe a single sentinel after the list:
  ```tsx
  {feedPosts.pages.flatMap(page => page ?? []).map(post => (
    <Post key={post.id} post={post} profile={post.user} />
  ))}
  <div ref={sentinelRef} />
  ```
- **See it:** Upvote a post near the bottom of page 1, scroll until page 2 loads, then scroll back up. The vote is gone.

## 5. `GradesAndTags` is defined inside `Popular` (perf + a11y bug) — ✅ applied
`popular.tsx:65-116`

- **Concept:** A component defined in render is a new type on every render, so React remounts it.
- **Problem:** Every chip click (and the `isMobile` flip) unmounts and remounts the whole filter panel and all its chips. The clicked chip's DOM node is replaced, so **keyboard focus is lost** after toggling a chip with Enter/Space.
- **Suggestion:** Move it to module scope with props `{ grades, tags, selectedGrades, selectedTags, onToggleGrade, onToggleTag }`. This pairs naturally with #1.
- **See it:** Tab to a chip and press Space. Focus jumps to `<body>`.

## 6. Rest-spreading `useInfiniteQuery` disables tracked props (perf) — ✅ applied
`feed-infinite.tsx:70-82`

- **Concept:** TanStack Query v5 re-renders a component only for the result fields it reads (tracked via a proxy). Object rest (`...result`) enumerates every field, so the component subscribes to all of them.
- **Problem:** `...result` (unused), plus unused `isFetching`, `fetchPreviousPage`, `hasPreviousPage`, and `isFetchingPreviousPage`, make InfiniteFeed re-render on every fetch-status, `dataUpdatedAt`, and refetch change. Each of those re-renders every `Post` on every loaded page (see #7).
- **Suggestion:** Destructure only `data, fetchNextPage, hasNextPage, isFetchingNextPage, status`. The same applies to the unused `isError…`/`isFetching…` fields in `popular.tsx` and `voteButtons.tsx`. Each one you read is a subscription.

## 7. Every InfiniteFeed render re-renders all N posts (perf, measure first) — ✅ applied (`React.memo(Post)`; not profiled)
`feed-infinite.tsx:131-147`, `components/post/post.tsx:21`

- **Problem:** `Post` isn't memoized, so any InfiniteFeed render re-renders every loaded post. That includes `isFetchingNextPage` going true and then false on each page load, which also recreates `lastPostElementRef` and re-runs the observer setup. After 5 pages, that's 5×page-size posts re-rendering twice per scroll load.
- **Suggestion, in order:** (a) fix #4 and #6 first, which removes most of these renders; (b) then, *if the Profiler still shows it*, wrap `Post` in `React.memo`. It would actually work here: `post` and `post.user` are reference-stable across page fetches thanks to `structuralSharing`, and no function or inline-children props are passed. Moving `<ActivityLoading/>` and the sentinel into a small sibling component would keep the `isFetchingNextPage` toggle from touching the list at all.

## 8. `UserContext` value is a new object every provider render (perf) — ✅ applied
`context/UserContext.tsx:47`

- **Concept:** Context consumers re-render whenever the `value` reference changes.
- **Problem:** `value={{ user, isLoadingUser, auth0Id }}` is rebuilt on every `UserProvider` render. Consumers on this page include InfiniteFeed, Popular, and **every `VoteButtons` instance**.
- **Suggestion:** `const value = useMemo(() => ({ user: persistedUser, isLoadingUser: persistedLoading, auth0Id: persistedAuth0Id }), [persistedUser, persistedLoading, persistedAuth0Id]);`. This is the one place where memoizing by default is right. The impact is small today, because UserProvider rarely re-renders after load, but the fix is cheap and correct.

## 9. `VoteButtons` stores `disabled` as effect-synced state (perf, maintainability) — ✅ applied (the cache-update "Related" item is not)
`components/post/voteButtons.tsx:24, 73-77`

- **Problem:** Each of the N posts does an extra render after mount just to flip `disabled`. Combined with #4, this repeats on every remount.
- **Suggestion:** `const disabled = !profileData;`
- **Related:** the `useState(upvotes)` prop-copy is why #4 loses votes. Longer term, update the `postsFeed` cache on vote (`queryClient.setQueryData`) so the source of truth survives remounts.

---

## Suggested, not applied (larger)
- **Extract a `PostAdminMenu` child** (`post.tsx:24-66, 141-180`) that owns `anchorEl`, `open`, `placement`, `isLoadingDelete`, and the `useMutation`, rendered only when `adminId` is set. This keeps popper state local and stops creating an unused mutation observer in every feed post. It needs care because `Post`'s click handler reads `anchorEl` (see the out-of-scope bug below).
- **Server-render the filter data** (grades/tags) or prefetch them alongside the profile, so the feed and sidebar don't each wait on client fetches.

## Looked fine
- `Post`'s popper state is already local to `Post` and not lifted into the feed. That's the right placement.
- `useCallback` on `lastPostElementRef` is justified: callback refs re-run when their identity changes.
- `TeacherAvatar`'s `isLoaded` state is local. It's unused but harmless.
- The `UserProvider` → `{children}` pattern means provider renders don't cascade through children. Only context consumers re-render.

## Out-of-scope issues noticed
- `feed-infinite.tsx:130`: leftover `<p>banana</p>` is rendered in production.
- `post.tsx:28-30`: `imageUrl` with `new Date().getTime()` is computed every render and never used. ✅ removed
- `post.tsx:77`: `anchorEl` is never reset after the admin popper opens, so clicking the post body never navigates afterwards. ✅ fixed (guard on `open`; body click closes the menu)
- `feed-infinite.tsx:86-88`: `getNextPageParam` always returns a number, so `hasNextPage` is always true. Infinite scroll keeps requesting past the end.
- `feed-infinite.tsx:84`: the URL gets `page=1` *and* `&page=N`. This relies on the backend taking the last value.
- `feed-infinite.tsx:95-106`: the image preload loops over all pages on every page addition.
- `feed/500.js`: `500.js` is a Pages Router convention and does nothing in the App Router. Use `error.tsx`.

## Key takeaways
- If you can compute it from props or state, don't put it in state. `useEffect` + `setState` for derived values always costs an extra render and a stale frame.
- Keep a single owner per piece of state. Syncing two copies via effects is slower and drifts.
- Element type + key = identity. Switching wrappers or key formats between renders remounts the subtree and wipes local state.
- Never declare components inside components.
- TanStack Query tracks which result fields you read. Don't rest-spread the result.
