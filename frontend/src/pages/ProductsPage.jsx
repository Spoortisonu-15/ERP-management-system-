import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Switch,
  TextField,
  Tooltip,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import axiosInstance from '../api/axiosInstance';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';

const productSchema = Yup.object({
  title: Yup.string().required('Product title is required'),
  SKU: Yup.string().required('SKU is required'),
  category: Yup.string(),
  price: Yup.number().min(0, 'Must be >= 0').required('Price is required'),
  stock: Yup.number().integer('Must be whole number').min(0, 'Must be >= 0').required('Stock is required'),
  reorderLevel: Yup.number().integer().min(0).required('Reorder level is required'),
  unit: Yup.string(),
});

export default function ProductsPage() {
  const { user } = useSelector((state) => state.auth);
  const canWrite = ['Admin', 'Inventory', 'Purchase'].includes(user?.role);
  const canDelete = ['Admin', 'Inventory'].includes(user?.role);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get('/products', {
        params: { page, limit: 8, search, lowStock: lowStockOnly ? 'true' : undefined },
      });
      setRows(data.data || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page, search, lowStockOnly]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const formik = useFormik({
    initialValues: {
      title: '',
      SKU: '',
      category: 'General',
      price: 0,
      stock: 0,
      reorderLevel: 10,
      unit: 'pcs',
    },
    validationSchema: productSchema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        if (editing) {
          await axiosInstance.put(`/products/${editing._id}`, values);
          toast.success('Product updated');
        } else {
          await axiosInstance.post('/products', values);
          toast.success('Product added');
        }
        setDialogOpen(false);
        setEditing(null);
        resetForm();
        fetchProducts();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Save failed');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleOpenAdd = () => {
    setEditing(null);
    formik.resetForm();
    setDialogOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditing(item);
    formik.setValues({
      title: item.title,
      SKU: item.SKU,
      category: item.category || 'General',
      price: item.price,
      stock: item.stock,
      reorderLevel: item.reorderLevel,
      unit: item.unit || 'pcs',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      await axiosInstance.delete(`/products/${id}`);
      toast.success('Product deleted');
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const columns = [
    { id: 'SKU', label: 'SKU' },
    { id: 'title', label: 'Product Title' },
    { id: 'category', label: 'Category', render: (r) => r.category || 'General' },
    { id: 'price', label: 'Unit Price', align: 'right', render: (r) => `$${Number(r.price).toFixed(2)}` },
    {
      id: 'stock',
      label: 'Stock',
      align: 'right',
      render: (r) => (
        <Chip
          label={`${r.stock} ${r.unit || 'pcs'}`}
          size="small"
          color={r.stock <= r.reorderLevel ? 'error' : 'success'}
          variant={r.stock <= r.reorderLevel ? 'filled' : 'outlined'}
        />
      ),
    },
    { id: 'reorderLevel', label: 'Reorder At', align: 'right' },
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
        title="Product & Inventory Catalog"
        subtitle="Manage SKUs, pricing, stock levels, and reorder thresholds"
        actionLabel={canWrite ? 'Add Product' : null}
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
        searchPlaceholder="Search by product title, SKU, or category..."
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        filterSlot={
          <FormControlLabel
            control={
              <Switch
                checked={lowStockOnly}
                onChange={(e) => {
                  setPage(1);
                  setLowStockOnly(e.target.checked);
                }}
              />
            }
            label="Low Stock Only"
          />
        }
      />

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={formik.handleSubmit}>
          <DialogTitle>{editing ? 'Edit Product' : 'New Product'}</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '12px !important' }}>
            <TextField
              name="title"
              label="Product Title"
              fullWidth
              value={formik.values.title}
              onChange={formik.handleChange}
              error={formik.touched.title && Boolean(formik.errors.title)}
              helperText={formik.touched.title && formik.errors.title}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              <TextField
                name="SKU"
                label="SKU Code"
                fullWidth
                value={formik.values.SKU}
                onChange={formik.handleChange}
                error={formik.touched.SKU && Boolean(formik.errors.SKU)}
                helperText={formik.touched.SKU && formik.errors.SKU}
              />
              <TextField
                name="category"
                label="Category"
                fullWidth
                value={formik.values.category}
                onChange={formik.handleChange}
              />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2 }}>
              <TextField
                name="price"
                label="Price ($)"
                type="number"
                inputProps={{ step: '0.01', min: 0 }}
                value={formik.values.price}
                onChange={formik.handleChange}
                error={formik.touched.price && Boolean(formik.errors.price)}
                helperText={formik.touched.price && formik.errors.price}
              />
              <TextField
                name="stock"
                label="Current Stock"
                type="number"
                inputProps={{ min: 0 }}
                value={formik.values.stock}
                onChange={formik.handleChange}
                error={formik.touched.stock && Boolean(formik.errors.stock)}
                helperText={formik.touched.stock && formik.errors.stock}
              />
              <TextField
                name="reorderLevel"
                label="Reorder Level"
                type="number"
                inputProps={{ min: 0 }}
                value={formik.values.reorderLevel}
                onChange={formik.handleChange}
                error={formik.touched.reorderLevel && Boolean(formik.errors.reorderLevel)}
                helperText={formik.touched.reorderLevel && formik.errors.reorderLevel}
              />
            </Box>
            <TextField
              name="unit"
              label="Unit (e.g., pcs, rolls, boxes)"
              fullWidth
              value={formik.values.unit}
              onChange={formik.handleChange}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
              {editing ? 'Update Product' : 'Create Product'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
