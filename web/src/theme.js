import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#e4572e', contrastText: '#0b1220' },
    secondary: { main: '#4cc9f0' },
    background: { default: '#080e18', paper: '#111a28' },
    text: { primary: '#f2f5f9', secondary: '#94a3b8' },
    success: { main: '#3ddc97' },
    warning: { main: '#ffb703' },
    error: { main: '#ff5c5c' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Montserrat", "Segoe UI", system-ui, sans-serif',
    h4: { fontWeight: 800, letterSpacing: '-0.5px' },
    h5: { fontWeight: 800 },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 10 } },
    },
    MuiDrawer: {
      styleOverrides: { paper: { backgroundImage: 'none', borderRight: '1px solid rgba(255,255,255,0.06)' } },
    },
    MuiTableCell: {
      styleOverrides: { root: { borderColor: 'rgba(255,255,255,0.06)' } },
    },
  },
});
