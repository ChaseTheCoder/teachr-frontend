'use client'

import { Auth0Provider as Auth0UserProvider } from '@auth0/nextjs-auth0/client';
import React from 'react'
import './globals.css'
import ResponsiveAppBar from '../components/ResponsiveAppBar/ResponsiveAppBar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import Footer from '../components/footer';
import "react-day-picker/style.css";
import { Box, CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import theme from '../theme/theme';
import { UserProvider } from '../context/UserContext';
import { usePathname } from 'next/navigation';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 60, // 1 hour in ms
      refetchOnWindowFocus: false, // Disables automatic refetching when browser window is <focused className=""></focused>
    },
  },
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  let pathname = usePathname()
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <ThemeProvider theme={theme}>
          {/* MUI's baseline: body font, color, background and font smoothing from the theme */}
          <CssBaseline />
          <QueryClientProvider client={queryClient}>
            <Auth0UserProvider>
              <UserProvider>
                <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                  <main>
                    <ResponsiveAppBar/>
                    <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%', alignItems: 'center' }}>
                      <Box sx={{ maxWidth: '1550px', width: '100%' }} >
                      {children}
                      </Box>
                    </Box>
                  </main>
                </Box>
                <Footer/>
                <ReactQueryDevtools />
              </UserProvider>
            </Auth0UserProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </body> 
    </html>
  )
}