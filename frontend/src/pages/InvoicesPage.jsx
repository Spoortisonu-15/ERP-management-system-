import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  PictureAsPdf as PdfIcon,
  Visibility as ViewIcon,
  CheckCircle as PaidIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import axiosInstance from '../api/axiosInstance';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import { exportInvoiceToPDF } from '../utils/pdfInvoice';

export default function InvoicesPage() {
  const { user } = useSelector((state) => state.auth);
  const canCreate = ['Admin', 'Sales'].includes(user?.role);

  const [invoices, setInvoices] = useState([]);
  const [salesOrders, setSalesOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [taxRate, setTaxRate] = useState(10);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [previewInvoice, setPreviewInvoice] = useState(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get('/invoices', {
        params: { page, limit: 8, search },
      });
      setInvoices(data.data || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load invoices');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const openCreateModal = async () => {
    try {
      const { data } = await axiosInstance.get('/sales-orders', { params: { limit: 100 } });
      const invoicedOrderIds = new Set(invoices.map((inv) => inv.salesOrder?._id));
      const eligible = (data.data || []).filter(
        (so) => so.status !== 'Cancelled' && !invoicedOrderIds.has(so._id)
      );
      setSalesOrders(eligible);
      setCreateOpen(true);
    } catch {
      toast.error('Failed to load sales orders');
    }
  };

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    if (!selectedOrderId) {
      toast.error('Select a Sales Order');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await axiosInstance.post('/invoices', {
        salesOrder: selectedOrderId,
        taxRate: Number(taxRate),
        notes,
      });
      toast.success(data.message || 'Invoice generated');
      setCreateOpen(false);
      setSelectedOrderId('');
      setNotes('');
      fetchInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate invoice');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async (invoiceId) => {
    try {
      await axiosInstance.patch(`/invoices/${invoiceId}/status`, { status: 'Paid' });
      toast.success('Invoice marked as Paid');
      fetchInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update invoice');
    }
  };

  const columns = [
    { id: 'invoiceNumber', label: 'Invoice #' },
    { id: 'salesOrder', label: 'Sales Order', render: (r) => r.salesOrder?.orderNumber || '-' },
    { id: 'customer', label: 'Customer', render: (r) => r.customer?.name || '-' },
    { id: 'subtotal', label: 'Subtotal', align: 'right', render: (r) => `$${Number(r.subtotal).toFixed(2)}` },
    { id: 'taxAmount', label: 'Tax', align: 'right', render: (r) => `$${Number(r.taxAmount).toFixed(2)}` },
    {
      id: 'totalAmount',
      label: 'Total',
      align: 'right',
      render: (r) => <strong>${Number(r.totalAmount).toFixed(2)}</strong>,
    },
    {
      id: 'status',
      label: 'Status',
      render: (r) => (
        <Chip
          label={r.status}
          size="small"
          color={r.status === 'Paid' ? 'success' : r.status === 'Overdue' ? 'error' : 'warning'}
        />
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
          <Tooltip title="Preview Invoice">
            <IconButton size="small" onClick={() => setPreviewInvoice(row)}>
              <ViewIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Export PDF (jsPDF)">
            <IconButton size="small" color="primary" onClick={() => exportInvoiceToPDF(row)}>
              <PdfIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {canCreate && row.status !== 'Paid' && (
            <Tooltip title="Mark as Paid">
              <IconButton size="small" color="success" onClick={() => handleMarkPaid(row._id)}>
                <PaidIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Invoices & PDF Billing"
        subtitle="Generate tax invoices from Sales Orders, track payments, and export PDFs"
        actionLabel={canCreate ? 'Generate Invoice' : null}
        actionIcon={<AddIcon />}
        onAction={openCreateModal}
      />

      <DataTable
        columns={columns}
        rows={invoices}
        loading={loading}
        search={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search by invoice # or customer..."
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleGenerateInvoice}>
          <DialogTitle>Generate Invoice from Sales Order</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '12px !important' }}>
            <TextField
              select
              label="Select Uninvoiced Sales Order"
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              fullWidth
              required
            >
              {salesOrders.length === 0 ? (
                <MenuItem disabled value="">
                  No uninvoiced Sales Orders available
                </MenuItem>
              ) : (
                salesOrders.map((so) => (
                  <MenuItem key={so._id} value={so._id}>
                    {so.orderNumber} — {so.customer?.name} (${Number(so.totalPrice).toFixed(2)})
                  </MenuItem>
                ))
              )}
            </TextField>
            <TextField
              label="Tax Rate (%)"
              type="number"
              inputProps={{ min: 0, max: 100, step: '0.5' }}
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              fullWidth
            />
            <TextField
              label="Payment Terms / Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              multiline
              rows={2}
              fullWidth
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={submitting || !selectedOrderId}>
              Generate Invoice
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={Boolean(previewInvoice)} onClose={() => setPreviewInvoice(null)} maxWidth="md" fullWidth>
        {previewInvoice && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6">Invoice {previewInvoice.invoiceNumber}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Sales Order: {previewInvoice.salesOrder?.orderNumber}
                </Typography>
              </Box>
              <Chip
                label={previewInvoice.status}
                color={previewInvoice.status === 'Paid' ? 'success' : 'warning'}
              />
            </DialogTitle>
            <DialogContent dividers>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Box>
                  <Typography variant="overline" color="text.secondary">
                    Bill To
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={700}>
                    {previewInvoice.customer?.name}
                  </Typography>
                  <Typography variant="body2">{previewInvoice.customer?.address}</Typography>
                  <Typography variant="body2">{previewInvoice.customer?.contact}</Typography>
                </Box>
                <Box sx={{ textAlign: { sm: 'right' } }}>
                  <Typography variant="body2">
                    <strong>Issued:</strong> {new Date(previewInvoice.issuedDate).toLocaleDateString()}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Due Date:</strong> {new Date(previewInvoice.dueDate).toLocaleDateString()}
                  </Typography>
                </Box>
              </Box>

              <Table size="small">
                <TableHead sx={{ bgcolor: '#f8fafc' }}>
                  <TableRow>
                    <TableCell>Product</TableCell>
                    <TableCell>SKU</TableCell>
                    <TableCell align="right">Qty</TableCell>
                    <TableCell align="right">Unit Price</TableCell>
                    <TableCell align="right">Line Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(previewInvoice.salesOrder?.products || []).map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{item.product?.title || 'Product'}</TableCell>
                      <TableCell>{item.product?.SKU || '-'}</TableCell>
                      <TableCell align="right">{item.quantity}</TableCell>
                      <TableCell align="right">${Number(item.unitPrice).toFixed(2)}</TableCell>
                      <TableCell align="right">
                        ${(item.quantity * Number(item.unitPrice)).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                <Typography variant="body2">Subtotal: ${Number(previewInvoice.subtotal).toFixed(2)}</Typography>
                <Typography variant="body2">
                  Tax ({previewInvoice.taxRate}%): ${Number(previewInvoice.taxAmount).toFixed(2)}
                </Typography>
                <Typography variant="h6" color="primary.main">
                  Total Due: ${Number(previewInvoice.totalAmount).toFixed(2)}
                </Typography>
              </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2 }}>
              <Button onClick={() => setPreviewInvoice(null)}>Close</Button>
              <Button
                variant="contained"
                startIcon={<PdfIcon />}
                onClick={() => exportInvoiceToPDF(previewInvoice)}
              >
                Download PDF
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}
