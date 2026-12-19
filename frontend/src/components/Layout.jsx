import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AppBar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  LinearProgress,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
  Avatar,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Inventory2 as InventoryIcon,
  People as PeopleIcon,
  LocalShipping as SupplierIcon,
  ShoppingCart as SalesIcon,
  ReceiptLong as PurchaseIcon,
  FactCheck as GrnIcon,
  Description as InvoiceIcon,
  AdminPanelSettings as AdminIcon,
  Logout as LogoutIcon,
  Business as BrandIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { logout } from '../store/authSlice';

const DRAWER_WIDTH = 256;

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon />, roles: ['Admin', 'Sales', 'Purchase', 'Inventory'] },
  { label: 'Products', path: '/products', icon: <InventoryIcon />, roles: ['Admin', 'Sales', 'Purchase', 'Inventory'] },
  { label: 'Customers', path: '/customers', icon: <PeopleIcon />, roles: ['Admin', 'Sales'] },
  { label: 'Suppliers', path: '/suppliers', icon: <SupplierIcon />, roles: ['Admin', 'Purchase', 'Inventory'] },
  { label: 'Sales Orders', path: '/sales-orders', icon: <SalesIcon />, roles: ['Admin', 'Sales', 'Inventory'] },
  { label: 'Purchase Orders', path: '/purchase-orders', icon: <PurchaseIcon />, roles: ['Admin', 'Purchase', 'Inventory'] },
  { label: 'Goods Receipt (GRN)', path: '/grn', icon: <GrnIcon />, roles: ['Admin', 'Purchase', 'Inventory'] },
  { label: 'Invoices', path: '/invoice', icon: <InvoiceIcon />, roles: ['Admin', 'Sales'] },
  { label: 'User Management', path: '/admin', icon: <AdminIcon />, roles: ['Admin'] },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const { user } = useSelector((state) => state.auth);
  const { globalLoading } = useSelector((state) => state.ui);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const handleLogout = () => {
    setAnchorEl(null);
    dispatch(logout());
    toast.info('You have been logged out.');
    navigate('/login');
  };

  const visibleNav = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(user?.role));

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#0f172a', color: '#f8fafc' }}>
      <Toolbar sx={{ px: 2.5, py: 2, gap: 1.5 }}>
        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: 2,
            bgcolor: 'primary.light',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <BrandIcon sx={{ color: '#fff' }} />
        </Box>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2, color: '#fff' }}>
            EnterpriseFlow
          </Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8' }}>
            MERN ERP Suite
          </Typography>
        </Box>
      </Toolbar>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

      <List sx={{ px: 1.5, py: 2, flexGrow: 1 }}>
        {visibleNav.map((item) => {
          const active = location.pathname === item.path;
          return (
            <ListItemButton
              key={item.path}
              selected={active}
              onClick={() => {
                navigate(item.path);
                if (isMobile) setMobileOpen(false);
              }}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                color: active ? '#fff' : '#cbd5e1',
                bgcolor: active ? 'rgba(59, 130, 246, 0.25) !important' : 'transparent',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.08)',
                  color: '#fff',
                },
              }}
            >
              <ListItemIcon sx={{ color: active ? '#60a5fa' : '#94a3b8', minWidth: 40 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: active ? 600 : 500 }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />
      <Box sx={{ p: 2 }}>
        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.05)' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#fff' }} noWrap>
            {user?.name}
          </Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }} noWrap>
            {user?.email}
          </Typography>
          <Chip
            label={user?.role}
            size="small"
            color="info"
            sx={{ mt: 1, height: 22, fontSize: '0.72rem', fontWeight: 600 }}
          />
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          borderBottom: '1px solid #e2e8f0',
          bgcolor: '#ffffff',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              color="inherit"
              edge="start"
              onClick={() => setMobileOpen(!mobileOpen)}
              sx={{ display: { md: 'none' } }}
              aria-label="open navigation"
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" sx={{ color: '#0f172a' }}>
              {visibleNav.find((n) => n.path === location.pathname)?.label || 'ERP Portal'}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Chip
              label={user?.role}
              size="small"
              variant="outlined"
              color="primary"
              sx={{ display: { xs: 'none', sm: 'inline-flex' }, fontWeight: 600 }}
            />
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} size="small" aria-label="account menu">
              <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: '0.9rem' }}>
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </Avatar>
            </IconButton>
            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
              <MenuItem disabled>
                <Box>
                  <Typography variant="subtitle2">{user?.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {user?.role} Account
                  </Typography>
                </Box>
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                Logout
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
        {globalLoading && <LinearProgress />}
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, border: 'none' },
          }}
        >
          {drawerContent}
        </Drawer>

        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, border: 'none' },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          mt: '64px',
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}
