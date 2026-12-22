'use client'

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Grid } from '@mui/material';
import InfiniteFeed from './feed-infinite';
import Popular from './popular';
import WelcomeBanner from '../../components/welcomeBanner';
import { useUserContext } from '../../context/UserContext';
import { ActivityLoadingMultiSize } from '../../components/activityLoading';

// useSearchParams() needs a Suspense boundary so the page can be prerendered
export default function HomePage() {
  return (
    <Suspense fallback={<ActivityLoadingMultiSize />}>
      <Home />
    </Suspense>
  );
}

function toggleFilter(name: 'grade' | 'tag', id: string) {
  // read the live URL, not the hook, which can lag behind a quick second click
  const params = new URLSearchParams(window.location.search);
  if (params.has(name, id)) params.delete(name, id);
  else params.append(name, id);
  const query = params.toString();
  window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
}

function Home() {
  const { user, isLoadingUser } = useUserContext();
  // filters live in the URL, so going back to the feed finds the same filtered list and scroll position
  const searchParams = useSearchParams();
  const selectedGrades = searchParams.getAll('grade');
  const selectedTags = searchParams.getAll('tag');

  return (
    <Grid container spacing={{ xs: 1 , md: 2}}>
      {/* wait for auth to resolve so logged-in users never see the banner flash */}
      {!isLoadingUser && !user && (
        <Grid size={12} sx={{ order: 0 }}>
          <WelcomeBanner />
        </Grid>
      )}
      <Grid
        size={{
          xs: 12,
          md: 9
        }}
        sx={{
          order: { xs: 2, sm: 2, md: 1 }
        }}>
        <InfiniteFeed selectedGrades={selectedGrades} selectedTags={selectedTags} />
      </Grid>
      <Grid
        size={{
          xs: 12,
          md: 3
        }}
        sx={{
          order: { xs: 1, sm: 1, md: 2 }
        }}>
        <Popular
          selectedGrades={selectedGrades}
          selectedTags={selectedTags}
          onToggleGrade={(id) => toggleFilter('grade', id)}
          onToggleTag={(id) => toggleFilter('tag', id)}
        />
      </Grid>
    </Grid>
  );
}
