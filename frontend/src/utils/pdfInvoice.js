import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Generate and download a professional PDF invoice using jsPDF + jspdf-autotable.
 */
export const exportInvoiceToPDF = (invoice) => {
  const doc = new jsPDF();

  // Header Banner
  doc.setFillColor(30, 58, 138);
  doc.rect(0, 0, 210, 36, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('ENTERPRISEFLOW ERP', 14, 18);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Official Tax Invoice', 14, 26);

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(invoice.invoiceNumber || 'INVOICE', 196, 20, { align: 'right' });

  // Reset text color
  doc.setTextColor(30, 41, 59);

  // Bill To & Metadata
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('BILL TO:', 14, 48);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customer?.name || 'Customer', 14, 54);
  if (invoice.customer?.company) doc.text(invoice.customer.company, 14, 60);
  doc.text(invoice.customer?.address || '', 14, 66);
  doc.text(`Contact: ${invoice.customer?.contact || ''}`, 14, 72);

  doc.setFont('helvetica', 'bold');
  doc.text('INVOICE DETAILS:', 130, 48);
  doc.setFont('helvetica', 'normal');
  doc.text(`Sales Order: ${invoice.salesOrder?.orderNumber || '-'}`, 130, 54);
  doc.text(`Issued Date: ${new Date(invoice.issuedDate || invoice.createdAt).toLocaleDateString()}`, 130, 60);
  doc.text(`Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}`, 130, 66);
  doc.text(`Status: ${invoice.status}`, 130, 72);

  // Line Items Table
  const items = invoice.salesOrder?.products || [];
  const tableRows = items.map((item, idx) => [
    idx + 1,
    item.product?.title || 'Product',
    item.product?.SKU || '-',
    item.quantity,
    `$${Number(item.unitPrice || 0).toFixed(2)}`,
    `$${(item.quantity * Number(item.unitPrice || 0)).toFixed(2)}`,
  ]);

  autoTable(doc, {
    startY: 82,
    head: [['#', 'Product', 'SKU', 'Qty', 'Unit Price', 'Line Total']],
    body: tableRows,
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    styles: { fontSize: 9.5, cellPadding: 3 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  // Totals Summary
  const finalY = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(10);
  doc.text(`Subtotal:`, 140, finalY);
  doc.text(`$${Number(invoice.subtotal || 0).toFixed(2)}`, 196, finalY, { align: 'right' });

  doc.text(`Tax (${invoice.taxRate || 0}%):`, 140, finalY + 7);
  doc.text(`$${Number(invoice.taxAmount || 0).toFixed(2)}`, 196, finalY + 7, { align: 'right' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Amount:`, 140, finalY + 16);
  doc.text(`$${Number(invoice.totalAmount || 0).toFixed(2)}`, 196, finalY + 16, { align: 'right' });

  if (invoice.notes) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 116, 139);
    doc.text(`Notes: ${invoice.notes}`, 14, finalY + 30);
  }

  doc.save(`${invoice.invoiceNumber || 'invoice'}.pdf`);
};
