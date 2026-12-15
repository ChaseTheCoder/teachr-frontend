import { createTheme } from '@mui/material/styles';

// MUI's default typography and spacing; only the page background is customized
const theme = createTheme({
  palette: {
    background: { default: '#f5f5f5' },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        // match sx `borderRadius: 4` (4 × theme.shape.borderRadius = 16px); a plain 4 here would mean 4px
        root: ({ theme }) => ({ borderRadius: Number(theme.shape.borderRadius) * 4 }),
      },
    },
  },
});

export default theme;
