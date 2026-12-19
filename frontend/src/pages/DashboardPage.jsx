import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  AttachMoney as RevenueIcon,
  Inventory2 as InventoryIcon,
  WarningAmber as AlertIcon,
  ShoppingCart as OrdersIcon,
} from '@mui/icons-material';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { toast } from 'react-toastify';
import axiosInstance from '../api/axiosInstance';
import PageHeader from '../components/PageHeader';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

function KpiCard({ title, value, subtitle, icon, color }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2.5 }}>
        <Box>
          <Typography variant="body2" color="text.secondary" fontWeight={600}>
            {title}
          </Typography>
          <Typography variant="h4" sx={{ my: 0.75, color: 'text.primary' }}>
            {value}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {subtitle}
          </Typography>
        </Box>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2.5,
            bgcolor: color,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </Box>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const { data } = await axiosInstance.get('/dashboard/stats');
        setStats(data.data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load dashboard metrics');
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  const kpis = stats?.kpis || {};
  const monthly = stats?.charts?.monthly || { labels: [], sales: [], purchases: [] };
  const orderStatus = stats?.charts?.salesOrderStatus || { labels: [], counts: [] };

  const barData = {
    labels: monthly.labels,
    datasets: [
      {
        label: 'Sales ($)',
        data: monthly.sales,
        backgroundColor: '#1e3a8a',
        borderRadius: 6,
      },
      {
        label: 'Purchases ($)',
        data: monthly.purchases,
        backgroundColor: '#0f766e',
        borderRadius: 6,
      },
    ],
  };

  const doughnutData = {
    labels: orderStatus.labels.length ? orderStatus.labels : ['No Orders'],
    datasets: [
      {
        data: orderStatus.counts.length ? orderStatus.counts : [1],
        backgroundColor: ['#3b82f6', '#14b8a6', '#f59e0b', '#15803d', '#ef4444'],
        borderWidth: 0,
      },
    ],
  };

  return (
    <Box>
      <PageHeader
        title="Operations Dashboard"
        subtitle="Real-time overview of revenue, inventory health, and order pipelines"
      />

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            title="Total Invoiced Revenue"
            value={`$${Number(kpis.totalRevenue || 0).toLocaleString()}`}
            subtitle={`$${Number(kpis.paidRevenue || 0).toLocaleString()} collected (${kpis.unpaidInvoicesCount || 0} unpaid)`}
            icon={<RevenueIcon />}
            color="#1e3a8a"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            title="Active Products"
            value={kpis.totalProducts || 0}
            subtitle={`${kpis.totalCustomers || 0} customers · ${kpis.totalSuppliers || 0} suppliers`}
            icon={<InventoryIcon />}
            color="#0f766e"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            title="Low Stock Alerts"
            value={kpis.lowStockCount || 0}
            subtitle="Items at or below reorder threshold"
            icon={<AlertIcon />}
            color="#b45309"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            title="Total Orders"
            value={(kpis.totalSalesOrders || 0) + (kpis.totalPurchaseOrders || 0)}
            subtitle={`${kpis.totalSalesOrders || 0} Sales · ${kpis.totalPurchaseOrders || 0} Purchase`}
            icon={<OrdersIcon />}
            color="#4338ca"
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} lg={8}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Monthly Sales vs. Purchases
              </Typography>
              <Box sx={{ height: 300 }}>
                <Bar
                  data={barData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'top' } },
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Sales Order Status Breakdown
              </Typography>
              <Box sx={{ height: 300, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Doughnut
                  data={doughnutData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom' } },
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Low Stock Restock Watchlist
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Product</TableCell>
                    <TableCell>SKU</TableCell>
                    <TableCell align="right">Stock</TableCell>
                    <TableCell align="right">Reorder At</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(stats?.lowStockProducts || []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center">
                        All inventory levels are healthy.
                      </TableCell>
                    </TableRow>
                  ) : (
                    stats.lowStockProducts.map((p) => (
                      <TableRow key={p._id}>
                        <TableCell>{p.title}</TableCell>
                        <TableCell>{p.SKU}</TableCell>
                        <TableCell align="right">
                          <Chip label={p.stock} size="small" color="error" />
                        </TableCell>
                        <TableCell align="right">{p.reorderLevel}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Invoices
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Invoice #</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell align="right">Total</TableCell>
                    <TableCell align="right">Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(stats?.recentInvoices || []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center">
                        No invoices generated yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    stats.recentInvoices.map((inv) => (
                      <TableRow key={inv._id}>
                        <TableCell>{inv.invoiceNumber}</TableCell>
                        <TableCell>{inv.customer?.name || '-'}</TableCell>
                        <TableCell align="right">${Number(inv.totalAmount).toFixed(2)}</TableCell>
                        <TableCell align="right">
                          <Chip
                            label={inv.status}
                            size="small"
                            color={inv.status === 'Paid' ? 'success' : 'warning'}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
