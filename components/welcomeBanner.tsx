'use client'

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Box, Button, Typography } from '@mui/material';
import Surface from './surface/Surface';

// condensed intro shown above the feed for logged-out visitors; full content lives at /about
export default function WelcomeBanner() {
  return (
    <Surface>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: 'center',
          gap: { xs: 1, sm: 3 },
          // paddingY: { xs: 1, md: 2 },
          // paddingX: { xs: 1, md: 3 },
          textAlign: { xs: 'center', sm: 'left' },
        }}
      >
        <Box sx={{ width: { xs: 96, md: 120 }, flexShrink: 0 }}>
          <Image
            src="/AppleHappySmile1.png"
            loading="eager"
            alt="Educational Illustration"
            width={0}
            height={0}
            sizes="120px"
            style={{ width: '100%', height: 'auto' }}
          />
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, flexGrow: 1 }}>
          <Typography
            variant='h1'
            sx={{ fontWeight: 'bold', fontSize: { xs: 22, md: 28 } }}
          >
            All Your Teacher Questions, One Place
          </Typography>
          <Typography
            variant='h2'
            color='textSecondary'
            sx={{ fontSize: { xs: 16, md: 18 } }}
          >
            Separate social media from your professional life and get real answers from real teachers.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexShrink: 0, marginTop: { xs: 1, sm: 0 } }}>
          <Button component={Link} href='/about' color='success'>
            Learn More
          </Button>
          <Button
            color='success'
            href={'/auth/login?screen_hint=signup&returnTo=/signup'}
            variant='contained'
          >
            Signup, it&apos;s Free!
          </Button>
        </Box>
      </Box>
    </Surface>
  );
}
