import { Box, Typography } from "@mui/material";
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';


interface CommentCountProps {
  comments: number;
}

const CommentCount: React.FC<CommentCountProps> = ({ comments }) => {
  return (
    <Box
      sx={{
        gap: .5,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center'
      }}>
      <ChatBubbleOutlineIcon color='disabled' fontSize='small' aria-label='comments icon' />
      <Typography sx={{ fontSize: { xs: 12, sm: 14 } }} color='textSecondary' aria-label={`${comments} comments`}>{comments}</Typography>
    </Box>
  );
}

export default CommentCount;