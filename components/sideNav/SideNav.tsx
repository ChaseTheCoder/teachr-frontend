'use client'

import React from 'react';
import { Box, Button, ListItemIcon, ListItemText, MenuItem, MenuList, Paper } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add, Home, HomeOutlined, Group, GroupOutlined, Info, InfoOutlined } from '@mui/icons-material';
import { usePathname } from 'next/navigation';
import { useUserContext } from '../../context/UserContext';
import Link from 'next/link';
import FooterLinks from '../footerLinks';

// fixed width so the aside never resizes when the active item changes
const SIDE_NAV_WIDTH = 200;

type NavItem = {
  label: string;
  href: string;
  // outlined icon when inactive, filled icon when active
  icon: React.ReactElement;
  activeIcon: React.ReactElement;
  isActive: (pathname: string) => boolean;
  requiresUser?: boolean;
};

// add future destinations here
const NAV_ITEMS: NavItem[] = [
  {
    label: 'Home',
    href: '/',
    icon: <HomeOutlined fontSize='small' />,
    activeIcon: <Home fontSize='small' />,
    isActive: (pathname) => pathname === '/',
  },
  {
    label: 'Groups',
    href: '/groups',
    icon: <GroupOutlined fontSize='small' />,
    activeIcon: <Group fontSize='small' />,
    isActive: (pathname) => pathname.startsWith('/groups'),
    requiresUser: true,
  },
  {
    label: 'About',
    href: '/about',
    icon: <InfoOutlined fontSize='small' />,
    activeIcon: <Info fontSize='small' />,
    isActive: (pathname) => pathname === '/about',
  },
];

export default function SideNav() {
  const pathname = usePathname() ?? '';
  const { user } = useUserContext();

  return (
    <Box
      component='aside'
      sx={{ width: SIDE_NAV_WIDTH, flexShrink: 0 }}
    >
      <Box
        component='nav'
        aria-label='Main'
        sx={{ paddingTop: .5, paddingLeft: .5, paddingRight: 2, 
          // sits below the sticky header (64px: the Toolbar's height at md+, the only sizes this nav shows at)
          height: 'calc(100vh - 64px)', position: 'sticky', top: 64,
        }}
      >
        <Button
          component={Link}
          href='/newpost'
          variant='outlined'
          color='success'
          startIcon={<Add />}
          fullWidth
          sx={{ marginBottom: 2 }}
        >
          Post
        </Button>

        {/* MUI "Icon menu" pattern: Paper > MenuList > MenuItem(ListItemIcon + ListItemText) */}
        <Paper elevation={0} sx={{ borderRadius: 2 }}>
          <MenuList>
            {NAV_ITEMS.filter((item) => !item.requiresUser || user).map((item) => {
              const active = item.isActive(pathname);
              return (
                <MenuItem
                  key={item.href}
                  component={Link}
                  href={item.href}
                  selected={active}
                  aria-current={active ? 'page' : undefined}
                  sx={(theme) => ({
                    // MenuItem's selected tint defaults to primary (blue); match the green brand instead
                    '&.Mui-selected': {
                      color: theme.palette.success.dark,
                      backgroundColor: alpha(theme.palette.success.main, theme.palette.action.selectedOpacity),
                    },
                    '&.Mui-selected:hover': {
                      backgroundColor: alpha(
                        theme.palette.success.main,
                        theme.palette.action.selectedOpacity + theme.palette.action.hoverOpacity,
                      ),
                    },
                  })}
                >
                  <ListItemIcon sx={{ color: active ? 'success.dark' : undefined }}>
                    {active ? item.activeIcon : item.icon}
                  </ListItemIcon>
                  <ListItemText>{item.label}</ListItemText>
                </MenuItem>
              );
            })}
          </MenuList>
        </Paper>

        <FooterLinks />
      </Box>
    </Box>
  );
}
