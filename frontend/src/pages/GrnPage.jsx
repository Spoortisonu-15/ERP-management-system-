import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { FactCheck as GrnIcon } from '@mui/icons-material';
import { toast } from 'react-toastify';
import axiosInstance from '../api/axiosInstance';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';

export default function GrnPage() {
  const [grns, setGrns] = useState([]);
  const [openPOs, setOpenPOs] = useState([]);
  const [selectedPoId, setSelectedPoId] = useState('');
  const [receivedMap, setReceivedMap] = useState({});
  const [warehouseLocation, setWarehouseLocation] = useState('Main Warehouse');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [grnRes, poRes] = await Promise.all([
        axiosInstance.get('/grn', { params: { page, limit: 8, search } }),
        axiosInstance.get('/purchase-orders', { params: { limit: 100 } }),
      ]);
      setGrns(grnRes.data.data || []);
      setTotalPages(grnRes.data.pagination?.pages || 1);
      const eligible = (poRes.data.data || []).filter(
        (po) => !['Received', 'Cancelled'].includes(po.status)
      );
      setOpenPOs(eligible);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load GRN data');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedPO = openPOs.find((p) => p._id === selectedPoId);

  const handleSelectPO = (poId) => {
    setSelectedPoId(poId);
    const po = openPOs.find((p) => p._id === poId);
    if (po) {
      const defaults = {};
      po.products.forEach((item) => {
        const remaining = Math.max(item.quantity - (item.receivedQuantity || 0), 0);
        defaults[item.product?._id] = remaining;
      });
      setReceivedMap(defaults);
    } else {
      setReceivedMap({});
    }
  };

  const handleSubmitGRN = async (e) => {
    e.preventDefault();
    if (!selectedPO) {
      toast.error('Select a Purchase Order first');
      return;
    }

    const receivedItems = selectedPO.products
      .map((item) => ({
        product: item.product?._id,
        quantityReceived: Number(receivedMap[item.product?._id] || 0),
      }))
      .filter((item) => item.quantityReceived > 0);

    if (receivedItems.length === 0) {
      toast.error('Enter at least one received quantity greater than 0');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await axiosInstance.post('/grn', {
        purchaseOrder: selectedPO._id,
        receivedItems,
        warehouseLocation,
        notes,
      });
      toast.success(data.message || 'GRN recorded and stock updated!');
      setSelectedPoId('');
      setReceivedMap({});
      setNotes('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record GRN');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { id: 'grnNumber', label: 'GRN #' },
    { id: 'po', label: 'Purchase Order', render: (r) => r.purchaseOrder?.orderNumber || '-' },
    { id: 'supplier', label: 'Supplier', render: (r) => r.purchaseOrder?.supplier?.name || '-' },
    {
      id: 'items',
      label: 'Received Items',
      render: (r) =>
        (r.receivedItems || [])
          .map((i) => `${i.product?.title || 'Item'} (+${i.quantityReceived})`)
          .join(', '),
    },
    { id: 'warehouseLocation', label: 'Warehouse' },
    {
      id: 'receivedDate',
      label: 'Received Date',
      render: (r) => new Date(r.receivedDate || r.createdAt).toLocaleDateString(),
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Goods Receipt Notes (GRN)"
        subtitle="Receive incoming supplier shipments against Purchase Orders and automatically update stock"
      />

      <Grid container spacing={3}>
        <Grid item xs={12} lg={5}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Record New GRN
              </Typography>
              <form onSubmit={handleSubmitGRN}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField
                    select
                    label="Select Open Purchase Order"
                    value={selectedPoId}
                    onChange={(e) => handleSelectPO(e.target.value)}
                    fullWidth
                    required
                  >
                    {openPOs.length === 0 ? (
                      <MenuItem disabled value="">
                        No open Purchase Orders available
                      </MenuItem>
                    ) : (
                      openPOs.map((po) => (
                        <MenuItem key={po._id} value={po._id}>
                          {po.orderNumber} — {po.supplier?.name} ({po.status})
                        </MenuItem>
                      ))
                    )}
                  </TextField>

                  {selectedPO && (
                    <Box sx={{ border: '1px solid #e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                          <TableRow>
                            <TableCell>Product</TableCell>
                            <TableCell align="right">Remaining</TableCell>
                            <TableCell align="right">Receive Now</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {selectedPO.products.map((item) => {
                            const prodId = item.product?._id;
                            const remaining = Math.max(item.quantity - (item.receivedQuantity || 0), 0);
                            return (
                              <TableRow key={prodId}>
                                <TableCell>
                                  <Typography variant="body2" fontWeight={600}>
                                    {item.product?.title}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    Ordered: {item.quantity}
                                  </Typography>
                                </TableCell>
                                <TableCell align="right">
                                  <Chip label={remaining} size="small" color="info" />
                                </TableCell>
                                <TableCell align="right" sx={{ width: 110 }}>
                                  <TextField
                                    type="number"
                                    size="small"
                                    inputProps={{ min: 0, max: remaining }}
                                    value={receivedMap[prodId] ?? 0}
                                    onChange={(e) =>
                                      setReceivedMap({
                                        ...receivedMap,
                                        [prodId]: e.target.value,
                                      })
                                    }
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </Box>
                  )}

                  <TextField
                    label="Warehouse / Bay Location"
                    value={warehouseLocation}
                    onChange={(e) => setWarehouseLocation(e.target.value)}
                    fullWidth
                  />

                  <TextField
                    label="Inspection Notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    multiline
                    rows={2}
                    fullWidth
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    startIcon={<GrnIcon />}
                    disabled={submitting || !selectedPO}
                  >
                    {submitting ? 'Recording GRN...' : 'Confirm Receipt & Update Stock'}
                  </Button>
                </Box>
              </form>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={7}>
          <DataTable
            columns={columns}
            rows={grns}
            loading={loading}
            search={search}
            onSearchChange={(val) => {
              setPage(1);
              setSearch(val);
            }}
            searchPlaceholder="Search GRN # or warehouse..."
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            emptyMessage="No Goods Receipt Notes recorded yet."
          />
        </Grid>
      </Grid>
    </Box>
  );
}
