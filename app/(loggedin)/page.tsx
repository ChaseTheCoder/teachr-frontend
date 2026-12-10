'use client'

import React, { useState } from 'react';
import { Grid } from '@mui/material';
import InfiniteFeed from './feed-infinite';
import Popular from './popular';
import WelcomeBanner from '../../components/welcomeBanner';
import { useUserContext } from '../../context/UserContext';

export default function Home() {
  const { user, isLoadingUser } = useUserContext();
  const [selectedGrades, setSelectedGrades] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const toggleGrade = (id: string) => {
    setSelectedGrades(prev => prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]);
  };

  const toggleTag = (id: string) => {
    setSelectedTags(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);
  };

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
          onToggleGrade={toggleGrade}
          onToggleTag={toggleTag}
        />
      </Grid>
    </Grid>
  );
}
