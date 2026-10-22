'use client'

import { useParams } from 'next/navigation';

import React from 'react';
import { Grid } from '@mui/material';
import SearchFeed from './feed-infinite';

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export default function search() {
  const params = useParams<{ q: string }>();
  // normalize to plain text whether or not Next already decoded the segment
  const searchParam = safeDecode(params.q);

  return (
    <Grid container spacing={2}>
      <Grid
        size={{
          xs: 12,
          md: 9
        }}>
        <SearchFeed searchParam={searchParam} />
      </Grid>
      {/* <Grid item xs={12} md={3}>
        <Popular/>
      </Grid> */}
    </Grid>
  );
}
