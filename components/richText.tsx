import React from 'react';
import { Box, SxProps, Theme } from '@mui/material';

type Props = {
  html: string
  // body1 for full posts and comments, body2 for compact previews (feed cards, sidebars)
  variant?: 'body1' | 'body2'
  sx?: SxProps<Theme>
}

// Renders user-authored HTML (posts, comments, group rules) with one consistent reading style.
// A <div>, not a <p>: the HTML already contains <p>s, and nested <p>s are invalid and pick up browser margins.
export default function RichText({ html, variant = 'body1', sx }: Props) {
  return (
    <Box
      sx={[
        {
          typography: variant,
          color: 'text.primary',
          overflowWrap: 'anywhere',
          '& p, & h1, & h2, & h3, & ul, & ol': { margin: 0 },
          // spacing between blocks comes from here only, so a one-line comment and a multi-paragraph one sit the same
          '& > * + *': { marginTop: 1 },
          '& ul, & ol': { paddingLeft: 3 },
          '& h1': { typography: 'h6' },
          '& h2, & h3': { typography: 'subtitle1', fontWeight: 500 },
          '& a': { color: 'primary.main', textDecoration: 'underline' },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
