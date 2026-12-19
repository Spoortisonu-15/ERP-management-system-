import { useCallback, useEffect, useState } from 'react';
import { Box, Chip, IconButton, MenuItem, Select, Switch, Tooltip } from '@mui/material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import axiosInstance from '../api/axiosInstance';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';

const ROLES = ['Admin', 'Sales', 'Purchase', 'Inventory'];

export default function AdminUsersPage() {
  const { user: currentUser } = useSelector((state) => state.auth);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get('/users', {
        params: { page, limit: 8, search },
      });
      setUsers(data.data || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await axiosInstance.put(`/users/${userId}`, { role: newRole });
      toast.success(`Role updated to ${newRole}`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Role update failed');
    }
  };

  const handleToggleActive = async (userId, isActive) => {
    try {
      await axiosInstance.put(`/users/${userId}`, { isActive });
      toast.success(`Account ${isActive ? 'activated' : 'deactivated'}`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      await axiosInstance.delete(`/users/${userId}`);
      toast.success('User deleted');
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const columns = [
    { id: 'name', label: 'Full Name' },
    { id: 'email', label: 'Email' },
    {
      id: 'role',
      label: 'Role',
      render: (r) => (
        <Select
          size="small"
          value={r.role}
          onChange={(e) => handleRoleChange(r._id, e.target.value)}
          sx={{ minWidth: 130, fontSize: '0.85rem' }}
        >
          {ROLES.map((role) => (
            <MenuItem key={role} value={role}>
              {role}
            </MenuItem>
          ))}
        </Select>
      ),
    },
    {
      id: 'isActive',
      label: 'Status',
      render: (r) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Switch
            size="small"
            checked={r.isActive}
            disabled={r._id === currentUser?.id}
            onChange={(e) => handleToggleActive(r._id, e.target.checked)}
          />
          <Chip
            label={r.isActive ? 'Active' : 'Inactive'}
            size="small"
            color={r.isActive ? 'success' : 'default'}
          />
        </Box>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <Tooltip title={r._id === currentUser?.id ? 'Cannot delete current user' : 'Delete User'}>
          <span>
            <IconButton
              size="small"
              color="error"
              disabled={r._id === currentUser?.id}
              onClick={() => handleDeleteUser(r._id)}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      ),
    },
  ];

  return (
    <Box>
      <PageHeader
        title="User & Role Management"
        subtitle="Admin control panel for managing user permissions across departments"
      />

      <DataTable
        columns={columns}
        rows={users}
        loading={loading}
        search={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search users by name, email, or role..."
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </Box>
  );
}
