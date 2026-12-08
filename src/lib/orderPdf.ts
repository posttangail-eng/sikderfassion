import { jsPDF } from 'jspdf';
import { OrderRecord } from '../types/store';

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function zoneLabel(zone: OrderRecord['customer']['zone']): string {
  return zone === 'inside-dhaka' ? 'Inside Chattogram' : 'Outside Chattogram';
}

export function downloadOrderPdf(
  order: OrderRecord,
  storeContact?: { bkashNumber?: string; hotline?: string }
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  // Store Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(24, 24, 27);
  doc.text('SIKDER FASSION', margin, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(35, 107, 25);
  doc.text('ORDER INVOICE', pageWidth - margin, y, { align: 'right' });

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(82, 82, 91);
  doc.text('1789 Jakir Hossain Road, East Nasirabad, Chattogram', margin, y);

  if (storeContact?.hotline || storeContact?.bkashNumber) {
    y += 4.5;
    const contactLine = [
      storeContact.hotline ? `Hotline: ${storeContact.hotline}` : '',
      storeContact.bkashNumber ? `bKash: ${storeContact.bkashNumber}` : '',
    ]
      .filter(Boolean)
      .join('  |  ');
    doc.text(contactLine, margin, y);
  }

  y += 5;
  doc.setDrawColor(228, 228, 231);
  doc.line(margin, y, pageWidth - margin, y);

  // Order Metadata + Customer Details
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(24, 24, 27);
  doc.text(`Order ID: #${order.orderId}`, margin, y);
  doc.text(`Status: ${order.status}`, pageWidth - margin, y, { align: 'right' });

  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(82, 82, 91);
  doc.text(`Date: ${formatDate(order.createdAt)}`, margin, y);
  doc.text(`Payment: ${order.paymentMethod.toUpperCase()}`, pageWidth - margin, y, {
    align: 'right',
  });

  if (order.bkashSender || order.bkashTrxId) {
    y += 5;
    const bkashLine = [
      order.bkashSender ? `bKash Sender: ${order.bkashSender}` : '',
      order.bkashTrxId ? `TrxID: ${order.bkashTrxId}` : '',
    ]
      .filter(Boolean)
      .join('  |  ');
    doc.text(bkashLine, margin, y);
  }

  y += 8;
  doc.setFillColor(247, 247, 246);
  doc.roundedRect(margin, y, contentWidth, 26, 2, 2, 'F');

  let boxY = y + 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);
  doc.text('Customer & Delivery Details', margin + 4, boxY);

  boxY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(63, 63, 70);
  doc.text(
    `Name: ${order.customer.name}    |    Mobile: ${order.customer.phone}`,
    margin + 4,
    boxY
  );

  boxY += 5.5;
  const addrLines = doc.splitTextToSize(
    `Address: ${order.customer.address} (${zoneLabel(order.customer.zone)})`,
    contentWidth - 8
  ) as string[];
  doc.text(addrLines.slice(0, 2), margin + 4, boxY);

  y += 34;

  // Items Table Header
  doc.setFillColor(35, 107, 25);
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text('Item', margin + 3, y + 5.5);
  doc.text('Size', margin + 104, y + 5.5);
  doc.text('Qty', margin + 124, y + 5.5);
  doc.text('Price', margin + 144, y + 5.5);
  doc.text('Total', pageWidth - margin - 3, y + 5.5, { align: 'right' });

  y += 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);

  for (const item of order.items) {
    const titleLines = doc.splitTextToSize(item.title, 95) as string[];
    doc.text(titleLines, margin + 3, y);
    doc.text(item.size, margin + 104, y);
    doc.text(String(item.quantity), margin + 124, y);
    doc.text(`Tk ${item.unitPrice}`, margin + 144, y);
    doc.text(`Tk ${item.unitPrice * item.quantity}`, pageWidth - margin - 3, y, {
      align: 'right',
    });

    const rowHeight = Math.max(8, titleLines.length * 5 + 3);
    y += rowHeight;
    doc.setDrawColor(244, 244, 245);
    doc.line(margin, y - 2.5, pageWidth - margin, y - 2.5);
  }

  // Totals Block
  y += 4;
  const labelX = pageWidth - margin - 55;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(82, 82, 91);
  doc.text('Subtotal:', labelX, y);
  doc.text(`Tk ${order.subtotal}`, pageWidth - margin - 3, y, { align: 'right' });

  y += 5.5;
  doc.text(`Delivery (${zoneLabel(order.customer.zone)}):`, labelX, y);
  doc.text(
    order.deliveryFee === 0 ? 'Free' : `Tk ${order.deliveryFee}`,
    pageWidth - margin - 3,
    y,
    { align: 'right' }
  );

  y += 6.5;
  doc.setDrawColor(212, 212, 216);
  doc.line(labelX, y - 3.5, pageWidth - margin, y - 3.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(24, 24, 27);
  doc.text('Total Payable:', labelX, y);
  doc.setTextColor(35, 107, 25);
  doc.text(`Tk ${order.total}`, pageWidth - margin - 3, y, { align: 'right' });

  // Footer
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(113, 113, 122);
  doc.text(
    'Thank you for ordering from SIKDER FASSION. Keep this PDF receipt for delivery verification.',
    margin,
    y
  );

  doc.save(`SIKDER-FASSION-Order-${order.orderId}.pdf`);
}

export function downloadAllOrdersPdf(orders: OrderRecord[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 27);
  doc.text('SIKDER FASSION - Customer Orders Report', margin, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(82, 82, 91);
  doc.text(
    `1789 Jakir Hossain Road, East Nasirabad, Chattogram  |  Total Orders: ${orders.length}`,
    margin,
    y
  );

  y += 6;
  doc.setDrawColor(228, 228, 231);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  for (const order of orders) {
    if (y > pageHeight - 36) {
      doc.addPage();
      y = 18;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(24, 24, 27);
    doc.text(
      `#${order.orderId}  -  ${order.customer.name} (${order.customer.phone})`,
      margin,
      y
    );
    doc.setTextColor(35, 107, 25);
    doc.text(`Tk ${order.total} [${order.status}]`, pageWidth - margin, y, {
      align: 'right',
    });

    y += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(82, 82, 91);
    const itemsText = order.items
      .map((i) => `${i.title} (${i.size} x ${i.quantity})`)
      .join(', ');
    const itemLines = doc.splitTextToSize(`Items: ${itemsText}`, pageWidth - margin * 2) as string[];
    doc.text(itemLines, margin, y);
    y += itemLines.length * 4.2;

    const addrLines = doc.splitTextToSize(
      `Address: ${order.customer.address} (${zoneLabel(order.customer.zone)}) | ${order.paymentMethod.toUpperCase()}${order.bkashTrxId ? ` TrxID: ${order.bkashTrxId}` : ''}`,
      pageWidth - margin * 2
    ) as string[];
    doc.text(addrLines, margin, y);
    y += addrLines.length * 4.2 + 3;

    doc.setDrawColor(244, 244, 245);
    doc.line(margin, y - 1.5, pageWidth - margin, y - 1.5);
    y += 4;
  }

  doc.save(`SIKDER-FASSION-Orders-${new Date().toISOString().slice(0, 10)}.pdf`);
}
