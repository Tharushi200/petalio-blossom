import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportCsvFile(filename, headers, rows) {
  const safeName = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  const escapeCell = (val) => {
    const s = val === null || val === undefined ? '' : String(val);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(','))
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportStyledPdfReport({
  filename,
  title,
  subtitle = '',
  category = 'Operations Report',
  preparedBy = 'Petalio Blossom Operations',
  summaryCards = [],
  sections = []
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const nowStr = new Date().toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });

  // Top Header Banner (Petalio Plum + Rose accent)
  doc.setFillColor(74, 16, 42);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(158, 31, 84);
  doc.rect(0, 34, pageWidth, 2.2, 'F');

  doc.setTextColor(244, 194, 215);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`PETALIO BLOSSOM FLORICULTURE  •  ${String(category).toUpperCase()}`, 14, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(String(title || 'Operations Report'), 14, 20);

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(245, 224, 234);
    const subLines = doc.splitTextToSize(String(subtitle), pageWidth - 28);
    doc.text(subLines[0] || '', 14, 27);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(235, 210, 222);
  doc.text(`Generated: ${nowStr}`, pageWidth - 14, 11, { align: 'right' });
  doc.text(`Prepared by: ${preparedBy}`, pageWidth - 14, 27, { align: 'right' });

  let cursorY = 44;

  // Optional Executive Summary Strip
  if (Array.isArray(summaryCards) && summaryCards.length > 0) {
    const cards = summaryCards.slice(0, 4);
    const gap = 4;
    const usableW = pageWidth - 28 - gap * (cards.length - 1);
    const cardW = usableW / cards.length;

    cards.forEach((c, idx) => {
      const x = 14 + idx * (cardW + gap);
      doc.setFillColor(253, 242, 246);
      doc.setDrawColor(235, 205, 218);
      doc.roundedRect(x, cursorY, cardW, 18, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(120, 75, 95);
      doc.text(String(c.label || ''), x + 3, cursorY + 6.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(74, 16, 42);
      doc.text(String(c.value ?? '—'), x + 3, cursorY + 13.5);
    });
    cursorY += 25;
  }

  // Sections & AutoTables
  sections.forEach((sec, idx) => {
    if (cursorY > pageHeight - 40) {
      doc.addPage();
      cursorY = 18;
    }

    if (sec.heading) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(74, 16, 42);
      doc.text(String(sec.heading), 14, cursorY);
      cursorY += 3;
    }

    const bodyRows = Array.isArray(sec.rows) && sec.rows.length > 0
      ? sec.rows
      : [['No records available for this section yet']];

    autoTable(doc, {
      startY: cursorY + 1,
      head: [sec.headers || ['Details']],
      body: bodyRows,
      theme: 'grid',
      headStyles: {
        fillColor: [158, 31, 84],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
        cellPadding: 2.8
      },
      bodyStyles: {
        fontSize: 8.2,
        textColor: [42, 20, 30],
        cellPadding: 2.4
      },
      alternateRowStyles: {
        fillColor: [253, 246, 249]
      },
      styles: {
        lineColor: [232, 212, 222],
        lineWidth: 0.2,
        overflow: 'linebreak'
      },
      margin: { left: 14, right: 14, bottom: 18 }
    });

    cursorY = (doc.lastAutoTable?.finalY || cursorY + 20) + (idx < sections.length - 1 ? 10 : 6);
  });

  // Page numbers footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(135, 110, 122);
    doc.text('Petalio Blossom Operations Management System', 14, pageHeight - 8);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - 14, pageHeight - 8, { align: 'right' });
  }

  const safeName = String(filename || 'petalio-report').replace(/[^\w\-]+/g, '-').replace(/^-+|-+$/g, '');
  doc.save(safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);
}
