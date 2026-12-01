'use client'

import React from 'react'
import { Box, Stack } from '@mui/material'
import SideNav from '../../components/sideNav/SideNav';
import BottomMobileNav from '../../components/bottomMobileNav.tsx/bottomMobileNav';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  
  
  return (
    <>
      <Stack direction='row'>
        <Box sx={{ display: { xs: 'none', md: 'block' }, flexShrink: 0 }}>
          <SideNav/>
        </Box>
        <Box sx={{ paddingTop: { xs: .5, md: .5}, width: '100%' }}>
          {children}
        </Box>
      </Stack>
      <BottomMobileNav />
    </>
  )
}