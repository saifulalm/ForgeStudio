import { useState } from 'react';
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import MovieFilterIcon from '@mui/icons-material/MovieFilter';
import MovieIcon from '@mui/icons-material/Movie';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import GroupIcon from '@mui/icons-material/Group';
import SettingsIcon from '@mui/icons-material/Settings';
import PersonIcon from '@mui/icons-material/Person';
import SendIcon from '@mui/icons-material/Send';
import LogoutIcon from '@mui/icons-material/Logout';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

const WIDTH = 248;

export default function Layout() {
  const { user, logout, general } = useAuth();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const groups = [
    {
      label: 'Konten',
      items: [
        { to: '/', label: 'Proyek', icon: <MovieIcon /> },
        { to: '/publish', label: 'Publikasi', icon: <SendIcon /> },
      ],
    },
    {
      label: 'Akun',
      items: [
        { to: '/profile', label: 'Profil', icon: <PersonIcon /> },
        { to: '/settings', label: 'Pengaturan', icon: <SettingsIcon /> },
        ...(user?.role === 'admin' ? [{ to: '/admin?tab=1', label: 'Pengguna', icon: <GroupIcon /> }] : []),
      ],
    },
    ...(user?.role === 'admin'
      ? [
          {
            label: 'Admin',
            items: [{ to: '/admin?tab=0', label: 'Admin Panel', icon: <AdminPanelSettingsIcon />, badge: 'ADMIN' }],
          },
        ]
      : []),
  ];

  const activeTab = new URLSearchParams(location.search).get('tab') ?? '0';
  const isItemActive = (to) => {
    const [path, query] = to.split('?');
    const pathMatch = location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
    if (!pathMatch) return false;
    const wantedTab = new URLSearchParams(query).get('tab');
    return wantedTab === null || wantedTab === activeTab;
  };

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ px: 3, py: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{ width: 14, height: 14, bgcolor: 'primary.main', transform: 'rotate(45deg)', borderRadius: 0.5 }} />
        <Box>
          <Typography variant="subtitle1" fontWeight={900} letterSpacing={1}>
            {general.appName ?? 'Saiful Studio'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            studio video vertikal
          </Typography>
        </Box>
      </Box>
      <Divider />
      <List sx={{ px: 1.5, py: 2, flex: 1 }}>
        {groups.map((group) => (
          <Box key={group.label} sx={{ mb: 1.5 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ px: 1.5, textTransform: 'uppercase', letterSpacing: 1.2, fontSize: 10, fontWeight: 700 }}
            >
              {group.label}
            </Typography>
            {group.items.map((item) => (
              <ListItemButton
                key={item.to}
                component={RouterLink}
                to={item.to}
                selected={isItemActive(item.to)}
                onClick={() => setOpen(false)}
                sx={{ borderRadius: 2, mt: 0.5 }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 600 }} />
                {item.badge ? <Chip size="small" label={item.badge} color="primary" sx={{ height: 18, fontSize: 10 }} /> : null}
              </ListItemButton>
            ))}
          </Box>
        ))}
      </List>
      <Divider />
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Avatar sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 800 }}>
          {user?.name?.[0]?.toUpperCase() ?? 'U'}
        </Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="body2" fontWeight={700} noWrap>
            {user?.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap display="block">
            {user?.email}
          </Typography>
        </Box>
        <Tooltip title="Keluar">
          <IconButton
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            size="small"
          >
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        elevation={0}
        color="transparent"
        sx={{
          backdropFilter: 'blur(14px)',
          bgcolor: 'rgba(8,14,24,0.75)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          width: desktop ? `calc(100% - ${WIDTH}px)` : '100%',
          ml: desktop ? `${WIDTH}px` : 0,
        }}
      >
        <Toolbar sx={{ gap: 1.5 }}>
          {!desktop ? (
            <IconButton edge="start" onClick={() => setOpen(true)}>
              <MenuIcon />
            </IconButton>
          ) : null}
          <MovieFilterIcon color="primary" />
          <Typography variant="h6" sx={{ flex: 1, minWidth: 0, fontSize: { xs: 16, sm: 18 } }} noWrap>
            {general.appName ?? 'Saiful Studio'}
          </Typography>
          <Chip
            size="small"
            label={user?.role === 'admin' ? 'Admin' : 'Kreator'}
            color={user?.role === 'admin' ? 'primary' : 'default'}
            variant={user?.role === 'admin' ? 'filled' : 'outlined'}
          />
        </Toolbar>
      </AppBar>

      {desktop ? (
        <Drawer variant="permanent" sx={{ width: WIDTH, flexShrink: 0, '& .MuiDrawer-paper': { width: WIDTH } }}>
          {drawer}
        </Drawer>
      ) : (
        <Drawer open={open} onClose={() => setOpen(false)} sx={{ '& .MuiDrawer-paper': { width: WIDTH } }}>
          {drawer}
        </Drawer>
      )}

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, pt: { xs: 9, md: 10 }, px: { xs: 2, md: 4 }, pb: 6 }}>
        <Outlet />
      </Box>
    </Box>
  );
}
