import { useCallback, useEffect, useState } from 'react';
import { Box, Chip, MenuItem, Select, TextField } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import axiosInstance from '../api/axiosInstance';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import OrderFormDialog from '../components/OrderFormDialog';

const STATUS_OPTIONS = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
const STATUS_COLOR = {
  Pending: 'warning',
  Confirmed: 'info',
  Shipped: 'primary',
  Delivered: 'success',
  Cancelled: 'error',
};

export default function SalesOrdersPage() {
  const { user } = useSelector((state) => state.auth);
  const canCreate = ['Admin', 'Sales'].includes(user?.role);
  const canUpdateStatus = ['Admin', 'Sales', 'Inventory'].includes(user?.role);

  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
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
      const { data } = await axiosInstance.get('/sales-orders', {
        params: { page, limit: 8, search, status: statusFilter || undefined },
      });
      setOrders(data.data || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load sales orders');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const openCreateModal = async () => {
    try {
      const [custRes, prodRes] = await Promise.all([
        axiosInstance.get('/customers', { params: { limit: 100 } }),
        axiosInstance.get('/products', { params: { limit: 100 } }),
      ]);
      setCustomers(custRes.data.data || []);
      setProducts(prodRes.data.data || []);
      setDialogOpen(true);
    } catch {
      toast.error('Failed to load customers or products');
    }
  };

  const handleCreateOrder = async ({ partyId, products: lineItems, notes }) => {
    try {
      await axiosInstance.post('/sales-orders', {
        customer: partyId,
        products: lineItems,
        status: 'Confirmed',
        notes,
      });
      toast.success('Sales Order created and inventory reserved');
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create sales order');
      throw err;
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await axiosInstance.put(`/sales-orders/${orderId}`, { status: newStatus });
      toast.success(`Order status updated to ${newStatus}`);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const columns = [
    { id: 'orderNumber', label: 'Order #' },
    { id: 'customer', label: 'Customer', render: (r) => r.customer?.name || '-' },
    {
      id: 'items',
      label: 'Items',
      render: (r) =>
        (r.products || []).map((p) => `${p.product?.title || 'Item'} (x${p.quantity})`).join(', '),
    },
    {
      id: 'totalPrice',
      label: 'Total',
      align: 'right',
      render: (r) => `$${Number(r.totalPrice).toFixed(2)}`,
    },
    {
      id: 'status',
      label: 'Status',
      render: (r) =>
        canUpdateStatus ? (
          <Select
            size="small"
            value={r.status}
            onChange={(e) => handleStatusChange(r._id, e.target.value)}
            sx={{ minWidth: 130, fontSize: '0.85rem' }}
          >
            {STATUS_OPTIONS.map((st) => (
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
        title="Sales Orders"
        subtitle="Create customer orders, track fulfillment status, and reserve stock"
        actionLabel={canCreate ? 'New Sales Order' : null}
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
        searchPlaceholder="Search by SO number or customer..."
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
            {STATUS_OPTIONS.map((st) => (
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
        title="Create Sales Order"
        partyLabel="Customer"
        parties={customers}
        products={products}
        priceField="unitPrice"
      />
    </Box>
  );
}
