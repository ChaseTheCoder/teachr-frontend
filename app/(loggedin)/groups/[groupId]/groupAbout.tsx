import { Box, Typography } from "@mui/material";
import RichText from "../../../../components/richText";

interface GroupAboutProps {
  about: string;
  rules: string;
}

const GroupAbout: React.FC<GroupAboutProps> = ({about, rules}) => {
  return (
    <Box
      sx={{
        gap: .5,
        paddingX: 2,
        paddingY: 1.5,
        borderRadius: 4,
        bgcolor: '#ffffff',
        display: 'flex',
        flexDirection: 'column'
      }}>
      <Typography
        variant='h2'
        sx={{
          fontWeight: 'bold',
          fontSize: { xs: 10, sm: 12 },
          width: '100%',
          marginBottom: .5
        }}>
        About this group
      </Typography>
      <Typography
        color='textSecondary'
        sx={{
          fontSize: {xs: 12, md: 14}
        }}
      >
        {about}
      </Typography>
      {rules && (
        <>
          <Typography
            variant='h2'
            sx={{
              fontWeight: 'bold',
              fontSize: { xs: 10, sm: 12 },
              width: '100%',
              marginTop: 2,
              marginBottom: .5
            }}>
            Group Rules
          </Typography>
          <RichText html={rules} variant='body2' />
        </>
      )}
    </Box>
  );
}

export default GroupAbout;