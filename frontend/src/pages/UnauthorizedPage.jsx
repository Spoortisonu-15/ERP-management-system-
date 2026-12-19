import { Box, Button, Typography } from '@mui/material';
import { LockOutlined as LockIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

export default function UnauthorizedPage() {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '70vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: 2,
      }}
    >
      <LockIcon sx={{ fontSize: 56, color: 'error.main' }} />
      <Typography variant="h4">Access Restricted</Typography>
      <Typography variant="body1" color="text.secondary" maxWidth={420}>
        Your current role does not have permission to view this module. Contact an administrator if you require elevated access.
      </Typography>
      <Button variant="contained" onClick={() => navigate('/dashboard')}>
        Return to Dashboard
      </Button>
    </Box>
  );
}
