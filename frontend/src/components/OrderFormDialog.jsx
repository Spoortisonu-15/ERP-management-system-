import { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { toast } from 'react-toastify';

/**
 * Reusable order creation dialog for Sales Orders and Purchase Orders.
 */
export default function OrderFormDialog({
  open,
  onClose,
  onSubmit,
  title,
  partyLabel,
  parties,
  products,
  priceField = 'unitPrice',
}) {
  const [partyId, setPartyId] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ product: '', quantity: 1, price: 0 }]);
  const [submitting, setSubmitting] = useState(false);

  const handleProductChange = (idx, productId) => {
    const prod = products.find((p) => p._id === productId);
    const updated = [...items];
    updated[idx] = {
      ...updated[idx],
      product: productId,
      price: prod ? prod.price : 0,
    };
    setItems(updated);
  };

  const handleAddRow = () => {
    setItems([...items, { product: '', quantity: 1, price: 0 }]);
  };

  const handleRemoveRow = (idx) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== idx));
  };

  const grandTotal = items.reduce((sum, i) => sum + Number(i.quantity || 0) * Number(i.price || 0), 0);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!partyId) {
      toast.error(`Please select a ${partyLabel.toLowerCase()}`);
      return;
    }
    if (items.some((i) => !i.product || i.quantity < 1)) {
      toast.error('Each line item needs a product and quantity >= 1');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        partyId,
        notes,
        products: items.map((i) => ({
          product: i.product,
          quantity: Number(i.quantity),
          [priceField]: Number(i.price),
        })),
      });
      setPartyId('');
      setNotes('');
      setItems([{ product: '', quantity: 1, price: 0 }]);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <form onSubmit={handleSave}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '12px !important' }}>
          <TextField
            select
            label={partyLabel}
            value={partyId}
            onChange={(e) => setPartyId(e.target.value)}
            fullWidth
            required
          >
            {parties.map((p) => (
              <MenuItem key={p._id} value={p._id}>
                {p.name} {p.company ? `(${p.company})` : ''}
              </MenuItem>
            ))}
          </TextField>

          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                Order Line Items
              </Typography>
              <Button size="small" startIcon={<AddIcon />} onClick={handleAddRow}>
                Add Item
              </Button>
            </Box>

            {items.map((item, idx) => (
              <Box
                key={idx}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 1fr auto' },
                  gap: 1.5,
                  mb: 1.5,
                  alignItems: 'center',
                }}
              >
                <TextField
                  select
                  size="small"
                  label="Product"
                  value={item.product}
                  onChange={(e) => handleProductChange(idx, e.target.value)}
                  required
                >
                  {products.map((prod) => (
                    <MenuItem key={prod._id} value={prod._id}>
                      {prod.title} ({prod.SKU}) — Stock: {prod.stock}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  size="small"
                  type="number"
                  label="Qty"
                  inputProps={{ min: 1 }}
                  value={item.quantity}
                  onChange={(e) => {
                    const updated = [...items];
                    updated[idx].quantity = e.target.value;
                    setItems(updated);
                  }}
                  required
                />
                <TextField
                  size="small"
                  type="number"
                  label={priceField === 'unitCost' ? 'Unit Cost' : 'Unit Price'}
                  inputProps={{ min: 0, step: '0.01' }}
                  value={item.price}
                  onChange={(e) => {
                    const updated = [...items];
                    updated[idx].price = e.target.value;
                    setItems(updated);
                  }}
                  required
                />
                <IconButton
                  color="error"
                  onClick={() => handleRemoveRow(idx)}
                  disabled={items.length === 1}
                >
                  <DeleteIcon />
                </IconButton>
              </Box>
            ))}
          </Box>

          <TextField
            label="Notes (Optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            multiline
            rows={2}
            fullWidth
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Typography variant="h6" color="primary.main">
              Order Total: ${grandTotal.toFixed(2)}
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            Submit Order
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
