import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { OverviewData, User } from './api';

// Resilient caller for autoTable across different bundling environments
const runAutoTable = (doc: jsPDF, options: any) => {
  if (typeof autoTable === 'function') {
    autoTable(doc, options);
  } else if (typeof (autoTable as any)?.default === 'function') {
    (autoTable as any).default(doc, options);
  } else if (typeof (doc as any).autoTable === 'function') {
    (doc as any).autoTable(options);
  }
};

export function generateOverviewPdf(data: OverviewData, user: User | null): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let currentY = margin;

  // ─────────────────────────────────────────────────────────
  // Formal Corporate Color Palette (Restrained, High-Contrast)
  // No AI-like neon or random colors
  // ─────────────────────────────────────────────────────────
  const cBlack = [17, 24, 39] as const;       // #111827 - Primary text / titles
  const cDarkSlate = [30, 41, 59] as const;   // #1E293B - Header / Table heads
  const cSlate = [71, 85, 105] as const;      // #475569 - Secondary text
  const cMuted = [100, 116, 139] as const;    // #64748B - Micro captions
  const cBorder = [226, 232, 240] as const;   // #E2E8F0 - Clean hairlines
  const cPanelBg = [248, 250, 252] as const;  // #F8FAFC - Light neutral panel fill
  const cGreen = [5, 150, 105] as const;      // #059669 - Subdued corporate emerald
  const cRed = [185, 28, 28] as const;        // #B91C1C - Subdued corporate crimson
  const cAmber = [180, 83, 9] as const;       // #B45309 - Subdued corporate amber

  const now = new Date();
  const formattedDate = now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
  const docRef = `UPT-${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  const workspaceName = user?.workspaceName || 'Enterprise Workspace';
  const authorName = user?.name || user?.email || 'System Administrator';
  const role = user?.role || (user?.isRoot ? 'Root Owner' : 'Operator');

  const checkPageOverflow = (requiredHeight: number) => {
    if (currentY + requiredHeight > pageHeight - 20) {
      doc.addPage();
      currentY = margin + 8;
    }
  };

  // Section Header helper for consistent corporate style
  const drawSectionHeader = (title: string, sectionNumber: string) => {
    checkPageOverflow(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...cDarkSlate);
    doc.text(`${sectionNumber}  ${title.toUpperCase()}`, margin, currentY);

    // Subtle 0.3pt underline rule
    currentY += 2;
    doc.setDrawColor(...cBorder);
    doc.setLineWidth(0.3);
    doc.line(margin, currentY, pageWidth - margin, currentY);
    currentY += 5;
  };

  // ─────────────────────────────────────────────────────────
  // 1. Corporate Document Header & Metadata Box
  // ─────────────────────────────────────────────────────────
  // Top hairline bar
  doc.setDrawColor(...cDarkSlate);
  doc.setLineWidth(0.8);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 6;

  // Title Block (Left)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...cMuted);
  doc.text('TELEMETRY & INFRASTRUCTURE REPORT', margin, currentY);

  currentY += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...cBlack);
  doc.text('System Availability & Health Audit', margin, currentY);

  currentY += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...cSlate);
  doc.text(`Environment: Production  |  Workspace: ${workspaceName}`, margin, currentY);

  // Document Metadata Table (Right-aligned corporate block)
  const metaX = pageWidth - margin - 58;
  const metaY = margin + 4;
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...cMuted);

  doc.text('DOCUMENT REF:', metaX, metaY);
  doc.text('CLASSIFICATION:', metaX, metaY + 4);
  doc.text('AUDIT DATE:', metaX, metaY + 8);
  doc.text('PREPARED BY:', metaX, metaY + 12);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...cBlack);
  doc.text(docRef, metaX + 26, metaY);
  doc.text('INTERNAL USE ONLY', metaX + 26, metaY + 4);
  doc.text(formattedDate, metaX + 26, metaY + 8);
  doc.text(`${authorName} (${role})`, metaX + 26, metaY + 12);

  currentY += 6;
  doc.setDrawColor(...cBorder);
  doc.setLineWidth(0.4);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 6;

  // ─────────────────────────────────────────────────────────
  // 2. Incident Status Callout (Formal Left-Border Style)
  // ─────────────────────────────────────────────────────────
  const hasIncident = data.alertBanner?.hasActiveIncident || data.operationalSummary.down > 0;
  checkPageOverflow(14);

  const calloutHeight = 12;
  doc.setFillColor(...cPanelBg);
  doc.setDrawColor(...cBorder);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, currentY, contentWidth, calloutHeight, 1, 1, 'FD');

  // Left indicator stripe
  const stripeColor = hasIncident ? cRed : cGreen;
  doc.setFillColor(stripeColor[0], stripeColor[1], stripeColor[2]);
  doc.rect(margin, currentY, 2, calloutHeight, 'F');

  if (hasIncident) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...cRed);
    doc.text('INCIDENT NOTIFICATION: SERVICE DISRUPTION DETECTED', margin + 5, currentY + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...cSlate);
    const alertMsg = data.alertBanner?.message || `${data.operationalSummary.down} monitors are failing health checks.`;
    const details = data.alertBanner?.details ? ` - ${data.alertBanner.details}` : '';
    doc.text(`${alertMsg}${details}`, margin + 5, currentY + 8.5);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...cGreen);
    doc.text('STATUS CONFIRMATION: ALL SYSTEMS NORMAL', margin + 5, currentY + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...cSlate);
    doc.text(
      `All ${data.operationalSummary.total} monitored endpoints are operating within normal operational and latency parameters.`,
      margin + 5,
      currentY + 8.5
    );
  }

  currentY += calloutHeight + 7;

  // ─────────────────────────────────────────────────────────
  // 3. Section 1.0: Executive Summary Scorecard (Unified Grid)
  // ─────────────────────────────────────────────────────────
  drawSectionHeader('Executive Infrastructure Scorecard', '1.0');

  const scorecardHeight = 18;
  const colWidth = contentWidth / 4;

  // Scorecard Outer Box
  doc.setFillColor(...cPanelBg);
  doc.setDrawColor(...cBorder);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, currentY, contentWidth, scorecardHeight, 1, 1, 'FD');

  // Vertical Divider lines
  for (let i = 1; i < 4; i++) {
    doc.line(margin + colWidth * i, currentY, margin + colWidth * i, currentY + scorecardHeight);
  }

  interface ScoreItem {
    label: string;
    value: string;
    sub: string;
    highlight?: readonly [number, number, number];
  }

  const activeTotal = data.operationalSummary.total - data.operationalSummary.paused;
  const availabilityRate = activeTotal > 0
    ? `${((data.operationalSummary.up / activeTotal) * 100).toFixed(1)}%`
    : '100.0%';

  const scoreItems: ScoreItem[] = [
    {
      label: 'SYSTEM HEALTH',
      value: `${data.overallHealthScore} / 100`,
      sub: `Rating: ${data.overallHealthStatus}`,
      highlight: data.overallHealthScore >= 90 ? cGreen : data.overallHealthScore >= 70 ? cAmber : cRed,
    },
    {
      label: 'FLEET AVAILABILITY',
      value: availabilityRate,
      sub: `${data.operationalSummary.up} of ${data.operationalSummary.total} Endpoints Up`,
      highlight: cBlack,
    },
    {
      label: 'ACTIVE OUTAGES',
      value: String(data.operationalSummary.down),
      sub: data.operationalSummary.down > 0 ? 'Action Required' : 'Zero Active Faults',
      highlight: data.operationalSummary.down > 0 ? cRed : cGreen,
    },
    {
      label: 'MAINTENANCE / PAUSED',
      value: String(data.operationalSummary.paused),
      sub: 'Suspended Probes',
      highlight: cSlate,
    },
  ];

  scoreItems.forEach((item, idx) => {
    const colX = margin + idx * colWidth + 4;
    // Micro label
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...cMuted);
    doc.text(item.label, colX, currentY + 4.8);

    // Large Metric
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    const valColor = item.highlight || cBlack;
    doc.setTextColor(valColor[0], valColor[1], valColor[2]);
    doc.text(item.value, colX, currentY + 11.5);

    // Micro subtext
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...cSlate);
    doc.text(item.sub, colX, currentY + 15.5);
  });

  currentY += scorecardHeight + 8;

  // ─────────────────────────────────────────────────────────
  // 4. Section 2.0: Project Breakdown Table
  // ─────────────────────────────────────────────────────────
  drawSectionHeader('Project SLA & Probes Inventory', '2.0');

  const projectTableRows = (data.projectSummaries || []).map((proj) => [
    proj.name || 'Default Project',
    String(proj.monitorCount),
    `${proj.uptimePercentage.toFixed(2)}%`,
    proj.statusLevel === 'DOWN' ? 'DEGRADED' : proj.statusLevel === 'PAUSED' ? 'PAUSED' : 'OPERATIONAL',
  ]);

  if (projectTableRows.length === 0) {
    projectTableRows.push(['No projects configured', '0', '100.00%', 'OPERATIONAL']);
  }

  runAutoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [['PROJECT NAME', 'ACTIVE PROBES', 'UPTIME (24H)', 'STATUS']],
    body: projectTableRows,
    theme: 'plain',
    headStyles: {
      fillColor: [...cDarkSlate],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
      cellPadding: { top: 2.2, bottom: 2.2, left: 3, right: 3 },
    },
    bodyStyles: {
      textColor: [...cBlack],
      fontSize: 7.5,
      cellPadding: { top: 2, bottom: 2, left: 3, right: 3 },
    },
    alternateRowStyles: {
      fillColor: [...cPanelBg],
    },
    columnStyles: {
      0: { cellWidth: 'auto', fontStyle: 'bold' },
      1: { cellWidth: 32, halign: 'center' },
      2: { cellWidth: 32, halign: 'right' },
      3: { cellWidth: 35, halign: 'center' },
    },
    didDrawCell: (dataCell: any) => {
      // Draw subtle bottom row borders
      if (dataCell.section === 'body') {
        doc.setDrawColor(...cBorder);
        doc.setLineWidth(0.2);
        doc.line(
          dataCell.cell.x,
          dataCell.cell.y + dataCell.cell.height,
          dataCell.cell.x + dataCell.cell.width,
          dataCell.cell.y + dataCell.cell.height
        );
      }
    },
    didParseCell: (dataCell: any) => {
      if (dataCell.section === 'body' && dataCell.column.index === 3) {
        const val = String(dataCell.cell.raw);
        if (val === 'DEGRADED') {
          dataCell.cell.styles.textColor = [...cRed];
          dataCell.cell.styles.fontStyle = 'bold';
        } else if (val === 'PAUSED') {
          dataCell.cell.styles.textColor = [...cAmber];
        } else {
          dataCell.cell.styles.textColor = [...cGreen];
        }
      }
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  // ─────────────────────────────────────────────────────────
  // 5. Section 3.0: Incidents & Downtime Audit Log
  // ─────────────────────────────────────────────────────────
  drawSectionHeader('Incidents & Outage Audit Log', '3.0');

  const incidentRows = (data.recentIncidents || []).map((inc) => [
    inc.monitorName,
    inc.projectName || 'Default',
    inc.description || 'Health check probe failed',
    inc.status ? inc.status.toUpperCase() : 'ONGOING',
    inc.timestamp ? new Date(inc.timestamp).toISOString().replace('T', ' ').substring(0, 19) : '-',
  ]);

  if (incidentRows.length === 0) {
    incidentRows.push(['No active incidents recorded', '-', 'All health checks passing without exceptions', 'RESOLVED', formattedDate]);
  }

  runAutoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [['ENDPOINT / MONITOR', 'PROJECT GROUP', 'CONDITION / REASON', 'SEVERITY', 'DETECTED (UTC)']],
    body: incidentRows,
    theme: 'plain',
    headStyles: {
      fillColor: [...cDarkSlate],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
      cellPadding: { top: 2.2, bottom: 2.2, left: 3, right: 3 },
    },
    bodyStyles: {
      textColor: [...cBlack],
      fontSize: 7.5,
      cellPadding: { top: 2, bottom: 2, left: 3, right: 3 },
    },
    alternateRowStyles: {
      fillColor: [...cPanelBg],
    },
    columnStyles: {
      0: { cellWidth: 38, fontStyle: 'bold' },
      1: { cellWidth: 30 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 24, halign: 'center' },
      4: { cellWidth: 36, halign: 'right', fontSize: 7 },
    },
    didDrawCell: (dataCell: any) => {
      if (dataCell.section === 'body') {
        doc.setDrawColor(...cBorder);
        doc.setLineWidth(0.2);
        doc.line(
          dataCell.cell.x,
          dataCell.cell.y + dataCell.cell.height,
          dataCell.cell.x + dataCell.cell.width,
          dataCell.cell.y + dataCell.cell.height
        );
      }
    },
    didParseCell: (dataCell: any) => {
      if (dataCell.section === 'body' && dataCell.column.index === 3) {
        const val = String(dataCell.cell.raw);
        if (val === 'ONGOING' || val.includes('DOWN')) {
          dataCell.cell.styles.textColor = [...cRed];
          dataCell.cell.styles.fontStyle = 'bold';
        } else {
          dataCell.cell.styles.textColor = [...cGreen];
        }
      }
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  // ─────────────────────────────────────────────────────────
  // 6. Section 4.0: Latency Distribution & Outliers (24h)
  // ─────────────────────────────────────────────────────────
  drawSectionHeader('Latency Benchmark & Slowest Probes (24H Average)', '4.0');

  const slowestRows = (data.slowestMonitors || []).map((m, idx) => {
    let evaluation = 'Normal (<500ms)';
    if (m.avgResponseTimeMs > 2000) {
      evaluation = 'Degraded (>2000ms)';
    } else if (m.avgResponseTimeMs > 500) {
      evaluation = 'Elevated (>500ms)';
    }

    return [
      `#${idx + 1}`,
      m.monitorName,
      m.projectName || 'Default',
      `${m.avgResponseTimeMs} ms`,
      evaluation,
    ];
  });

  if (slowestRows.length === 0) {
    slowestRows.push(['-', 'No probe telemetry available', '-', '-', 'Nominal']);
  }

  runAutoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [['RANK', 'MONITOR TARGET', 'PROJECT', 'AVG LATENCY', 'EVALUATION']],
    body: slowestRows,
    theme: 'plain',
    headStyles: {
      fillColor: [...cDarkSlate],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
      cellPadding: { top: 2.2, bottom: 2.2, left: 3, right: 3 },
    },
    bodyStyles: {
      textColor: [...cBlack],
      fontSize: 7.5,
      cellPadding: { top: 2, bottom: 2, left: 3, right: 3 },
    },
    alternateRowStyles: {
      fillColor: [...cPanelBg],
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 'auto', fontStyle: 'bold' },
      2: { cellWidth: 38 },
      3: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
      4: { cellWidth: 38, halign: 'center' },
    },
    didDrawCell: (dataCell: any) => {
      if (dataCell.section === 'body') {
        doc.setDrawColor(...cBorder);
        doc.setLineWidth(0.2);
        doc.line(
          dataCell.cell.x,
          dataCell.cell.y + dataCell.cell.height,
          dataCell.cell.x + dataCell.cell.width,
          dataCell.cell.y + dataCell.cell.height
        );
      }
    },
    didParseCell: (dataCell: any) => {
      if (dataCell.section === 'body' && dataCell.column.index === 4) {
        const val = String(dataCell.cell.raw);
        if (val.includes('Degraded')) {
          dataCell.cell.styles.textColor = [...cRed];
          dataCell.cell.styles.fontStyle = 'bold';
        } else if (val.includes('Elevated')) {
          dataCell.cell.styles.textColor = [...cAmber];
        } else {
          dataCell.cell.styles.textColor = [...cGreen];
        }
      }
    },
  });

  // ─────────────────────────────────────────────────────────
  // 7. Formal Document Verification & Page Footers
  // ─────────────────────────────────────────────────────────
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Subtle footer separator hairline
    doc.setDrawColor(...cBorder);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);

    // Left audit text
    doc.setFontSize(6.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...cMuted);
    doc.text(
      `UPTIME MONITOR TELEMETRY ENGINE  |  DOC: ${docRef}  |  CONFIDENTIAL - INTERNAL AUDIT ONLY`,
      margin,
      pageHeight - 7
    );

    // Right page number
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 7,
      { align: 'right' }
    );
  }

  // Trigger download in browser
  const fileDate = now.toISOString().slice(0, 10);
  if (typeof window !== 'undefined') {
    doc.save(`uptime-audit-report-${fileDate}.pdf`);
  }
  return doc;
}
