import React from 'react';
import { Link, Stack, Typography } from '@mui/material';
import NextLink from 'next/link';

const LINKS = [
  { label: 'Privacy Policy', href: '/policies/privacy-policy' },
  { label: 'Terms of Service', href: '/policies/terms-of-service' },
];

// site-wide legal links plus copyright, stacked in a column under a nav menu (replaces the old page footer)
export default function FooterLinks() {
  return (
    <Stack component='footer' spacing={0.5} sx={{ paddingX: 2, paddingTop: 3, paddingBottom: 1 }}>
      {LINKS.map((link) => (
        // MUI Link rendered as a Next link: client-side navigation plus MUI's underline-on-hover
        <Link
          key={link.href}
          component={NextLink}
          href={link.href}
          variant='caption'
          color='success.main'
          underline='hover'
        >
          {link.label}
        </Link>
      ))}
    </Stack>
  );
}
