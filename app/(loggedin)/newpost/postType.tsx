import { Avatar, Box, Typography } from "@mui/material";
import { IGroup } from "../../../types/types";

interface PostTypeProps {
  groupData: IGroup | null;
}

export const PostType: React.FC<PostTypeProps> = ({groupData}) => {

  return (
    <Box
      sx={{
        marginBottom: { xs: 2, md: 3 }
      }}
    >
      <Typography
        component='h1'
        sx={{
          fontWeight: 'bold',
          fontSize: { xs: 16, sm: 18 }
        }}>
        Create a Post:
      </Typography>
      {groupData && (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: { xs: 1, md: 2 }
          }}>
          <Avatar
            sx={{ width: { xs: 30, md: 35 }, height: { xs: 30, md: 35 }, marginRight: '.5rem' }}
            src={groupData.profile_pic}
          />
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column'
            }}>
            <Typography
              sx={{
                fontWeight: 'bold',
                fontSize: { xs: 10, sm: 12 }
              }}>
              {groupData.title}
            </Typography>
            <Typography sx={{ fontSize: { xs: 10, sm: 12 } }} color='textSecondary'>
              Post will be {groupData.is_public ? 'public as this group is public' : 'private to this group'}
            </Typography>
        </Box>
      </Box>
      )}
    </Box>
  );
}