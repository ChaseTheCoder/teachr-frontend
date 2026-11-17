import { createTheme } from '@mui/material/styles';

// MUI's default typography and spacing; only the page background is customized
const theme = createTheme({
  palette: {
    background: { default: '#f5f5f5' },
  },
});

export default theme;
