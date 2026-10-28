'use client'

import React from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Chip, Skeleton, Typography, useMediaQuery, useTheme } from '@mui/material';
import VerifyEmail from '../../../components/verifyEmail';
import { useUserContext } from '../../../context/UserContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getData } from '../../../services/authenticatedApiCalls';
import { IProfile } from '../../../types/types';
import { getDataNoToken } from '../../../services/unauthenticatedApiCalls';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

interface FilterProps {
  selectedGrades: string[];
  selectedTags: string[];
  onToggleGrade: (id: string) => void;
  onToggleTag: (id: string) => void;
}

interface GradesAndTagsProps extends FilterProps {
  grades?: { id: string; grade: string }[];
  tags?: { id: string; tag: string }[];
}

// module scope so it keeps the same component type across renders and chips don't remount
const GradesAndTags: React.FC<GradesAndTagsProps> = ({ grades, tags, selectedGrades, selectedTags, onToggleGrade, onToggleTag }) => {
  return (
    <Box sx={{ padding: { xs: 0, md: 2 }, backgroundColor: 'white', borderRadius: 2 }}>
    <Typography sx={{ marginBottom: 1, fontWeight: 'bold' }} >
      Grades
    </Typography>
    <Box sx={{ display: 'flex', flexDirection: 'row', gap: .75, flexWrap: 'wrap' }}>
      {grades && grades.map((grade) => (
        <Chip
          key={grade.id}
          label={grade.grade}
          size='small'
          variant={selectedGrades.includes(grade.id) ? 'filled' : 'outlined'}
          color='success'
          onClick={() => onToggleGrade(grade.id)}
        />
      ))}
    </Box>
    <Typography sx={{ marginBottom: 1, fontWeight: 'bold', marginTop: 2 }} >
      Tags
    </Typography>
    <Box sx={{ display: 'flex', flexDirection: 'row', gap: .75, flexWrap: 'wrap' }}>
      {tags && tags.map((tag) => (
        <Chip
          key={tag.id}
          label={tag.tag}
          size='small'
          variant={selectedTags.includes(tag.id) ? 'filled' : 'outlined'}
          color='success'
          onClick={() => onToggleTag(tag.id)}
        />
      ))}
    </Box>
  </Box>
  )
}

const Popular: React.FC<FilterProps> = (filterProps) => {
  const { user, auth0Id, isLoadingUser } = useUserContext();
  const queryClient = useQueryClient();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const { data: profileData, isFetching: isFetchingProfileData, isLoading: isLoadingProfileData, isError: isErrorProfileData } = useQuery<IProfile>({
    queryKey: ['profile'],
    queryFn: () => getData(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/profile_auth0/${auth0Id}`),
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    enabled: !!auth0Id,
    initialData: () => {
      return queryClient.getQueryData(['profile']);
    },
  });

  const { data: gradesData, isFetching: isFetchingGradesData, isLoading: isLoadingGradesData, isError: isErrorGradesData } = useQuery({
    queryKey: ['grades'],
    queryFn: () => getDataNoToken(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/grades/`),
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

  const { data: tagsData, isFetching: isFetchingTagsData, isLoading: isLoadingTagsData, isError: isErrorTagsData } = useQuery({
    queryKey: ['tags'],
    queryFn: () => getDataNoToken(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/tags/`),
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

  if(isLoadingUser || isLoadingProfileData || isLoadingGradesData || isLoadingTagsData) {
    return (
      <Skeleton variant='rounded' height={300} />
    )
  }

  return (
    <>
      {user && profileData && profileData.verified === false && (
        isMobile ? (
          <Accordion>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls="verify-yourself-as-a-teacher-content"
              id="verify-email-header"
            >
              <Typography>Verify Yourself as a Teacher</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <VerifyEmail profileId={profileData.id} />
            </AccordionDetails>
          </Accordion>
        ) : (
          <VerifyEmail profileId={profileData.id} />
        )
      )}
      {
        isMobile ? (
          <Accordion>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls='filter-posts'
              id='filter-posts-header'
            >
              <Typography>Filter Posts</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <GradesAndTags grades={gradesData} tags={tagsData} {...filterProps} />
            </AccordionDetails>
          </Accordion>
        ) : (
          <GradesAndTags grades={gradesData} tags={tagsData} {...filterProps} />
        )
      }
    </>
  );
};

export default Popular;