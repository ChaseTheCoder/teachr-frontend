'use client'

import * as React from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Menu from '@mui/material/Menu';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import { Badge } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getData } from '../../services/authenticatedApiCalls';
import { useEffect, useState } from 'react';
import TeacherAvatar from '../post/avatar';
import Link from 'next/link';
import { useProfile } from '../../queries/profile';

const settings = [
  {
    title: 'Profile',
    link: '/profile'
  }];

export default function Right({ auth0Id }: { auth0Id: string }) {
  const [menuList, setMenuList] = useState(settings);
  const [anchorElUser, setAnchorElUser] = useState<null | HTMLElement>(null);
  const [teacherName, setTeacherName] = useState('');

  const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElUser(event.currentTarget);
  };
  const handleCloseUserMenu = () => {
    setAnchorElUser(null);
  };
  
  const queryClient = useQueryClient();
  
  const { data: profileData, isFetching: isFetchingProfileData, isLoading: isLoadingProfileData, isError: isErrorProfileData, error: errorProfileData } = useProfile()

  useEffect(() => {
    if (!isLoadingProfileData && !isFetchingProfileData) {
      if (!auth0Id && profileData) {
        queryClient.removeQueries({ queryKey: ['profile'] });
      }
    }
  }, [isLoadingProfileData, isFetchingProfileData, profileData, auth0Id, queryClient]);

  const { data: notifications, isFetching: isFetchingNotifications, isLoading: isLoadingNotifications, isError: isErrorNotifications } = useQuery({
    queryKey: ['unreadnotifications'],
    queryFn: () => getData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/unread_notification_count/user/${profileData.id}/`),
    staleTime: 1000 * 60 * 60,
    enabled: !!profileData,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  })

  React.useEffect(() => {
    if (profileData) {
      setMenuList([
        {
          title: 'Profile',
          link: `/profile/${profileData.id}`
        }
      ])
    }
    if(profileData?.teacher_name){
      setTeacherName(profileData.teacher_name)
    }
  }, [profileData])

  useEffect(() => {
    if(isErrorProfileData && errorProfileData) {
      console.error(errorProfileData)
    }
  }, [isErrorProfileData, errorProfileData, isLoadingProfileData, isFetchingProfileData])

  return (
    <Box sx={{ flexGrow: 0 }}>
      <Box
        sx={{
          gap: 2,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center'
        }}>
        <Link
          href='/notifications'
          passHref
        >
          <IconButton
            sx={{ display: { xs: 'none', md: 'flex' } }}
          >
            <Badge badgeContent={notifications?.count ?? 0} color='error'>
              <NotificationsNoneIcon color='action' />
            </Badge>
          </IconButton>
        </Link>
        <Typography
          color='textPrimary'
          sx={{
            fontWeight: 'bold',
            display: { xs: 'none', md: 'flex' }
          }}>{teacherName}</Typography>
        <Tooltip title="Open settings">
          <IconButton onClick={handleOpenUserMenu} sx={{ p: 0 }}>
            <TeacherAvatar
              verified={profileData?.verified}
              profilePicUrl={profileData?.profile_pic_url}
            />
          </IconButton>
        </Tooltip>
        <Menu
          sx={{ mt: '45px' }}
          id="menu-appbar"
          anchorEl={anchorElUser}
          anchorOrigin={{
          vertical: 'top',
          horizontal: 'right',
          }}
          keepMounted
          transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
          }}
          open={Boolean(anchorElUser)}
          onClose={handleCloseUserMenu}
        >
          {menuList.map((menuItem) => (
            <Link
              key={menuItem.title}
              href={menuItem.link}
              passHref
            >
              <MenuItem
                onClick={handleCloseUserMenu}
              >
                <Typography sx={{
                  textAlign: "center"
                }}>{menuItem.title}</Typography>
              </MenuItem>
            </Link>
          ))}
          {/* plain full-page navigation, no onClick: anything that fires a request here (e.g. a profile refetch)
              races /auth/logout, and the proxy's rolling session can re-set the cookie logout just cleared.
              The reload already wipes the in-memory query cache. */}
          <MenuItem
            key='logout'
            component='a'
            href='/auth/logout'
          >
            <Typography sx={{
              textAlign: "center"
            }}>Logout</Typography>
          </MenuItem>
        </Menu>
      </Box>
    </Box>
  );
}