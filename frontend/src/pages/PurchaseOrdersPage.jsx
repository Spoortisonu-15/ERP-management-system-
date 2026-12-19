import { useCallback, useEffect, useState } from 'react';
import { Box, Chip, MenuItem, Select, TextField } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import axiosInstance from '../api/axiosInstance';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import OrderFormDialog from '../components/OrderFormDialog';

const PO_STATUSES = ['Pending', 'Approved', 'Partially Received', 'Received', 'Cancelled'];
const STATUS_COLOR = {
  Pending: 'warning',
  Approved: 'info',
  'Partially Received': 'primary',
  Received: 'success',
  Cancelled: 'error',
};

export default function PurchaseOrdersPage() {
  const { user } = useSelector((state) => state.auth);
  const canWrite = ['Admin', 'Purchase', 'Inventory'].includes(user?.role);

  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get('/purchase-orders', {
        params: { page, limit: 8, search, status: statusFilter || undefined },
      });
      setOrders(data.data || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load purchase orders');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const openCreateModal = async () => {
    try {
      const [suppRes, prodRes] = await Promise.all([
        axiosInstance.get('/suppliers', { params: { limit: 100 } }),
        axiosInstance.get('/products', { params: { limit: 100 } }),
      ]);
      setSuppliers(suppRes.data.data || []);
      setProducts(prodRes.data.data || []);
      setDialogOpen(true);
    } catch {
      toast.error('Failed to load suppliers or products');
    }
  };

  const handleCreateOrder = async ({ partyId, products: lineItems, notes }) => {
    try {
      await axiosInstance.post('/purchase-orders', {
        supplier: partyId,
        products: lineItems,
        status: 'Approved',
        notes,
      });
      toast.success('Purchase Order submitted');
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create purchase order');
      throw err;
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await axiosInstance.put(`/purchase-orders/${orderId}`, { status: newStatus });
      toast.success(`PO updated to ${newStatus}`);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const columns = [
    { id: 'orderNumber', label: 'PO #' },
    { id: 'supplier', label: 'Supplier', render: (r) => r.supplier?.name || '-' },
    {
      id: 'items',
      label: 'Ordered Items',
      render: (r) =>
        (r.products || []).map((p) => `${p.product?.title || 'Item'} (x${p.quantity})`).join(', '),
    },
    {
      id: 'totalCost',
      label: 'Total Cost',
      align: 'right',
      render: (r) => `$${Number(r.totalCost).toFixed(2)}`,
    },
    {
      id: 'status',
      label: 'Status',
      render: (r) =>
        canWrite ? (
          <Select
            size="small"
            value={r.status}
            onChange={(e) => handleStatusChange(r._id, e.target.value)}
            sx={{ minWidth: 145, fontSize: '0.85rem' }}
          >
            {PO_STATUSES.map((st) => (
              <MenuItem key={st} value={st}>
                {st}
              </MenuItem>
            ))}
          </Select>
        ) : (
          <Chip label={r.status} size="small" color={STATUS_COLOR[r.status] || 'default'} />
        ),
    },
    {
      id: 'createdAt',
      label: 'Date',
      render: (r) => new Date(r.createdAt).toLocaleDateString(),
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Purchase Orders"
        subtitle="Manage supplier replenishment orders ready for GRN receiving"
        actionLabel={canWrite ? 'New Purchase Order' : null}
        actionIcon={<AddIcon />}
        onAction={openCreateModal}
      />

      <DataTable
        columns={columns}
        rows={orders}
        loading={loading}
        search={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search by PO number or supplier..."
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        filterSlot={
          <TextField
            select
            size="small"
            label="Filter Status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            sx={{ minWidth: 170, bgcolor: '#fff' }}
          >
            <MenuItem value="">All Statuses</MenuItem>
            {PO_STATUSES.map((st) => (
              <MenuItem key={st} value={st}>
                {st}
              </MenuItem>
            ))}
          </TextField>
        }
      />

      <OrderFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleCreateOrder}
        title="Create Purchase Order"
        partyLabel="Supplier"
        parties={suppliers}
        products={products}
        priceField="unitCost"
      />
    </Box>
  );
}
