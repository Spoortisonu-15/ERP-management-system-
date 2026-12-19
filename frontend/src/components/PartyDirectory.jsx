import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Tooltip,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import axiosInstance from '../api/axiosInstance';
import PageHeader from './PageHeader';
import DataTable from './DataTable';

const validationSchema = Yup.object({
  name: Yup.string().required('Name is required'),
  contact: Yup.string().required('Contact number is required'),
  email: Yup.string().email('Enter a valid email').nullable(),
  address: Yup.string().required('Address is required'),
  company: Yup.string(),
});

/**
 * Shared directory page component for Customers and Suppliers.
 */
export default function PartyDirectory({ endpoint, entityLabel, subtitle, writeRoles }) {
  const { user } = useSelector((state) => state.auth);
  const canWrite = writeRoles.includes(user?.role);
  const canDelete = user?.role === 'Admin';

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get(endpoint, {
        params: { page, limit: 8, search },
      });
      setRows(data.data || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to load ${entityLabel.toLowerCase()}s`);
    } finally {
      setLoading(false);
    }
  }, [endpoint, entityLabel, page, search]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const formik = useFormik({
    initialValues: {
      name: '',
      company: '',
      contact: '',
      email: '',
      address: '',
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        if (editingItem) {
          await axiosInstance.put(`${endpoint}/${editingItem._id}`, values);
          toast.success(`${entityLabel} updated`);
        } else {
          await axiosInstance.post(endpoint, values);
          toast.success(`${entityLabel} created`);
        }
        setDialogOpen(false);
        setEditingItem(null);
        resetForm();
        fetchItems();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Operation failed');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleOpenAdd = () => {
    setEditingItem(null);
    formik.resetForm();
    setDialogOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    formik.setValues({
      name: item.name || '',
      company: item.company || '',
      contact: item.contact || '',
      email: item.email || '',
      address: item.address || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      await axiosInstance.delete(`${endpoint}/${id}`);
      toast.success(`${entityLabel} deleted`);
      fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const columns = [
    { id: 'name', label: 'Name' },
    { id: 'company', label: 'Company', render: (r) => r.company || '-' },
    { id: 'contact', label: 'Contact' },
    { id: 'email', label: 'Email', render: (r) => r.email || '-' },
    { id: 'address', label: 'Address' },
    ...(canWrite || canDelete
      ? [
          {
            id: 'actions',
            label: 'Actions',
            align: 'right',
            render: (row) => (
              <Box>
                {canWrite && (
                  <Tooltip title="Edit">
                    <IconButton size="small" onClick={() => handleOpenEdit(row)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
                {canDelete && (
                  <Tooltip title="Delete">
                    <IconButton size="small" color="error" onClick={() => handleDelete(row._id)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            ),
          },
        ]
      : []),
  ];

  return (
    <Box>
      <PageHeader
        title={`${entityLabel} Directory`}
        subtitle={subtitle}
        actionLabel={canWrite ? `Add ${entityLabel}` : null}
        actionIcon={<AddIcon />}
        onAction={handleOpenAdd}
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        search={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder={`Search ${entityLabel.toLowerCase()}s by name, contact, email...`}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={formik.handleSubmit}>
          <DialogTitle>{editingItem ? `Edit ${entityLabel}` : `New ${entityLabel}`}</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '12px !important' }}>
            <TextField
              name="name"
              label={`${entityLabel} Name`}
              fullWidth
              value={formik.values.name}
              onChange={formik.handleChange}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
            />
            <TextField
              name="company"
              label="Company"
              fullWidth
              value={formik.values.company}
              onChange={formik.handleChange}
            />
            <TextField
              name="contact"
              label="Contact Number"
              fullWidth
              value={formik.values.contact}
              onChange={formik.handleChange}
              error={formik.touched.contact && Boolean(formik.errors.contact)}
              helperText={formik.touched.contact && formik.errors.contact}
            />
            <TextField
              name="email"
              label="Email Address"
              fullWidth
              value={formik.values.email}
              onChange={formik.handleChange}
              error={formik.touched.email && Boolean(formik.errors.email)}
              helperText={formik.touched.email && formik.errors.email}
            />
            <TextField
              name="address"
              label="Address"
              fullWidth
              multiline
              rows={2}
              value={formik.values.address}
              onChange={formik.handleChange}
              error={formik.touched.address && Boolean(formik.errors.address)}
              helperText={formik.touched.address && formik.errors.address}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
              {editingItem ? 'Save Changes' : `Create ${entityLabel}`}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
