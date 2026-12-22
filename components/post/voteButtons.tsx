'use client'

import React from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { useVote, VoteTarget } from '../../queries/votes';

type VoteButtonsProps = VoteTarget & {
  disabled?: boolean;
};

// Holds no counts of its own: a vote updates the shared cache, and the new numbers arrive through `item`,
// here and everywhere else the same post or comment is shown.
const VoteButtons: React.FC<VoteButtonsProps> = ({ type, item, postId, disabled = false }) => {
  const { canVote, vote } = useVote({ type, item, postId });
  const isDisabled = disabled || !canVote;

  return (
    <Box
      onClick={(e) => e.stopPropagation()}
      sx={{
        gap: 0.25,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center'
      }}>
      <IconButton
        size='small'
        sx={{ padding: '2px' }}
        disabled={isDisabled}
        onClick={() => vote('up')}
      >
        <ArrowUpwardIcon color={item.has_upvoted ? 'success' : 'inherit'} fontSize='small' />
      </IconButton>
      <Typography sx={{ fontSize: { xs: 10, sm: 12 } }} color='textSecondary' >{item.upvotes - item.downvotes}</Typography>
      <IconButton
        size='small'
        sx={{ padding: '2px' }}
        disabled={isDisabled}
        onClick={() => vote('down')}
      >
        <ArrowDownwardIcon color={item.has_downvoted ? 'warning' : 'inherit'} fontSize='small' />
      </IconButton>
    </Box>
  );
};

export default VoteButtons;
