// CSV, XLSX, and PDF export from normalized report rows.
import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { ReportFormat } from './enums/report-format.enum';

export interface ExportResult {
  buffer: Buffer;
  contentType: string;
  filename: string;
}

const BRAND = {
  primary: '#991b1b',
  primaryDark: '#7f1d1d',
  headerText: '#ffffff',
  rowAlt: '#f5f5f4',
  border: '#d6d3d1',
  muted: '#78716c',
};

const COLUMN_LABELS: Record<string, string> = {
  serialNumber: 'Serial number',
  location: 'Location',
  type: 'Type',
  size: 'Size',
  installationDate: 'Installation date',
  expiryDate: 'Expiry date',
  status: 'Status',
  daysUntilExpiry: 'Days until expiry',
  actionDate: 'Action date',
  actionTaken: 'Action taken',
  conditionsNoted: 'Conditions noted',
};

@Injectable()
export class ExportService {
  async export(
    title: string,
    rows: Record<string, unknown>[],
    format: ReportFormat,
  ): Promise<ExportResult> {
    const prepared = this.prepareRows(rows);
    switch (format) {
      case ReportFormat.PDF:
        return this.toPdf(title, prepared);
      case ReportFormat.XLSX:
        return this.toXlsx(title, prepared);
      case ReportFormat.CSV:
      default:
        return this.toCsv(title, prepared);
    }
  }

  private humanizeTitle(slug: string): string {
    return slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  private labelColumn(key: string): string {
    return (
      COLUMN_LABELS[key] ??
      key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (s) => s.toUpperCase())
        .trim()
    );
  }

  private formatCellValue(value: unknown): string {
    if (value === null || value === undefined) return '—';
    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    const str = String(value);
    if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
      return str.slice(0, 10);
    }
    return str;
  }

  private prepareRows(rows: Record<string, unknown>[]) {
    if (!rows.length) {
      return { columns: [] as string[], data: [] as Record<string, string>[] };
    }
    const columns = Object.keys(rows[0]);
    const data = rows.map((row) => {
      const out: Record<string, string> = {};
      for (const col of columns) {
        out[col] = this.formatCellValue(row[col]);
      }
      return out;
    });
    return { columns, data };
  }

  private async toCsv(
    title: string,
    prepared: { columns: string[]; data: Record<string, string>[] },
  ): Promise<ExportResult> {
    const { columns, data } = prepared;
    const displayTitle = this.humanizeTitle(title);
    const generated = new Date().toLocaleString();

    const lines = [
      `Report,${this.escapeCsv(displayTitle)}`,
      `Generated,${this.escapeCsv(generated)}`,
      `Records,${data.length}`,
      '',
    ];

    if (!data.length) {
      lines.push(this.escapeCsv('No records found for this report.'));
    } else {
      const headerLabels = columns.map((c) => this.labelColumn(c));
      lines.push(headerLabels.map((h) => this.escapeCsv(h)).join(','));
      lines.push(
        ...data.map((row) =>
          columns.map((col) => this.escapeCsv(row[col] ?? '')).join(','),
        ),
      );
    }

    const bom = '\uFEFF';
    return {
      buffer: Buffer.from(bom + lines.join('\n'), 'utf-8'),
      contentType: 'text/csv; charset=utf-8',
      filename: `${title}.csv`,
    };
  }

  private escapeCsv(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  private async toXlsx(
    title: string,
    prepared: { columns: string[]; data: Record<string, string>[] },
  ): Promise<ExportResult> {
    const { columns, data } = prepared;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'FEMS';
    workbook.created = new Date();

    const sheetName = this.humanizeTitle(title).slice(0, 31);
    const sheet = workbook.addWorksheet(sheetName);
    const colCount = Math.max(columns.length, 1);

    sheet.mergeCells(1, 1, 1, colCount);
    const titleCell = sheet.getCell(1, 1);
    titleCell.value = `FEMS — ${this.humanizeTitle(title)}`;
    titleCell.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF991B1B' },
    };
    titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
    sheet.getRow(1).height = 28;

    sheet.mergeCells(2, 1, 2, colCount);
    const metaCell = sheet.getCell(2, 1);
    metaCell.value = `Generated: ${new Date().toLocaleString()}  •  Records: ${data.length}`;
    metaCell.font = { size: 10, color: { argb: 'FF57534E' } };
    sheet.getRow(2).height = 20;

    if (!data.length) {
      sheet.getCell(4, 1).value = 'No records found for this report.';
      sheet.getCell(4, 1).font = { italic: true, color: { argb: 'FF78716C' } };
    } else {
      const headerRowIndex = 4;
      const headerLabels = columns.map((c) => this.labelColumn(c));
      sheet.addRow([]);
      sheet.addRow(headerLabels);

      const headerRow = sheet.getRow(headerRowIndex);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF7F1D1D' },
      };
      headerRow.height = 22;

      for (const row of data) {
        const added = sheet.addRow(columns.map((col) => row[col] ?? ''));
        added.alignment = { vertical: 'top', wrapText: true };
      }

      sheet.columns.forEach((column, index) => {
        let max = headerLabels[index]?.length ?? 10;
        column.eachCell?.({ includeEmpty: false }, (cell) => {
          const len = String(cell.value ?? '').length;
          if (len > max) max = len;
        });
        column.width = Math.min(Math.max(max + 2, 12), 52);
      });

      sheet.views = [{ state: 'frozen', ySplit: headerRowIndex }];
      sheet.autoFilter = {
        from: { row: headerRowIndex, column: 1 },
        to: { row: headerRowIndex, column: columns.length },
      };
    }

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    return {
      buffer,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `${title}.xlsx`,
    };
  }

  private computeColumnWidths(
    columns: string[],
    data: Record<string, string>[],
    pageWidth: number,
  ): number[] {
    const headerLabels = columns.map((c) => this.labelColumn(c));
    const weights = columns.map((col, i) => {
      let maxLen = headerLabels[i].length;
      for (const row of data) {
        maxLen = Math.max(maxLen, (row[col] ?? '').length);
      }
      const longText = ['actionTaken', 'conditionsNoted', 'location'].includes(col);
      return Math.min(maxLen, longText ? 80 : 36) + (longText ? 14 : 6);
    });
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    return weights.map((w) => (w / total) * pageWidth);
  }

  private measureWrappedHeight(
    doc: InstanceType<typeof PDFDocument>,
    text: string,
    width: number,
    fontSize: number,
  ): number {
    doc.fontSize(fontSize);
    return doc.heightOfString(text || '—', { width: width - 8 }) + 10;
  }

  private async toPdf(
    title: string,
    prepared: { columns: string[]; data: Record<string, string>[] },
  ): Promise<ExportResult> {
    const { columns, data } = prepared;
    const displayTitle = this.humanizeTitle(title);
    const isLandscape = columns.length > 4;
    const doc = new PDFDocument({
      margin: 40,
      size: 'A4',
      layout: isLandscape ? 'landscape' : 'portrait',
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));

    const finished = new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const headerLabels = columns.map((c) => this.labelColumn(c));
    const colWidths =
      columns.length > 0
        ? this.computeColumnWidths(columns, data, pageWidth)
        : [pageWidth];

    const drawPageHeader = () => {
      const top = doc.page.margins.top;
      doc.save();
      doc.rect(doc.page.margins.left, top, pageWidth, 36).fill(BRAND.primary);
      doc.fillColor(BRAND.headerText).fontSize(14).font('Helvetica-Bold');
      doc.text(`FEMS — ${displayTitle}`, doc.page.margins.left + 12, top + 10, {
        width: pageWidth - 24,
      });
      doc.restore();
      doc.fillColor('#1c1917').font('Helvetica').fontSize(9);
      doc.text(
        `Generated ${new Date().toLocaleString()}  •  ${data.length} record(s)`,
        doc.page.margins.left,
        top + 44,
      );
      doc.y = top + 62;
    };

    const drawTableHeader = (y: number) => {
      const headerHeight = 24;
      doc.save();
      doc.rect(doc.page.margins.left, y, pageWidth, headerHeight).fill(BRAND.primaryDark);
      doc.fillColor(BRAND.headerText).font('Helvetica-Bold').fontSize(8);

      let x = doc.page.margins.left;
      headerLabels.forEach((label, i) => {
        doc.text(label, x + 4, y + 7, {
          width: colWidths[i] - 8,
          lineBreak: false,
        });
        x += colWidths[i];
      });
      doc.restore();
      return y + headerHeight;
    };

    const drawRow = (row: Record<string, string>, y: number, rowIndex: number) => {
      const cellHeights = columns.map((col, i) =>
        this.measureWrappedHeight(doc, row[col] ?? '—', colWidths[i], 8),
      );
      const rowHeight = Math.max(...cellHeights, 22);

      if (rowIndex % 2 === 1) {
        doc.save();
        doc.rect(doc.page.margins.left, y, pageWidth, rowHeight).fill(BRAND.rowAlt);
        doc.restore();
      }

      doc.strokeColor(BRAND.border).lineWidth(0.5);
      let x = doc.page.margins.left;
      for (let i = 0; i <= columns.length; i++) {
        doc.moveTo(x, y).lineTo(x, y + rowHeight).stroke();
        if (i < columns.length) x += colWidths[i];
      }
      doc.moveTo(doc.page.margins.left, y + rowHeight)
        .lineTo(doc.page.margins.left + pageWidth, y + rowHeight)
        .stroke();

      doc.fillColor('#1c1917').font('Helvetica').fontSize(8);
      x = doc.page.margins.left;
      columns.forEach((col, i) => {
        doc.text(row[col] ?? '—', x + 4, y + 5, {
          width: colWidths[i] - 8,
          align: 'left',
        });
        x += colWidths[i];
      });

      return y + rowHeight;
    };

    drawPageHeader();

    if (!data.length) {
      doc.moveDown(0.5);
      doc.fontSize(11).fillColor(BRAND.muted).text('No records found for this report.');
    } else {
      let y = drawTableHeader(doc.y + 6);

      data.forEach((row, rowIndex) => {
        const previewHeight = Math.max(
          ...columns.map((col, i) =>
            this.measureWrappedHeight(doc, row[col] ?? '—', colWidths[i], 8),
          ),
          22,
        );

        if (y + previewHeight > doc.page.height - doc.page.margins.bottom - 36) {
          doc.addPage();
          drawPageHeader();
          y = drawTableHeader(doc.y + 6);
        }

        y = drawRow(row, y, rowIndex);
      });
    }

    const pageCount = doc.bufferedPageRange().count;
    for (let i = 0; i < pageCount; i++) {
      doc.switchToPage(i);
      doc.fontSize(8).fillColor(BRAND.muted).text(
        `Fire Extinguisher Management System  •  Page ${i + 1} of ${pageCount}`,
        doc.page.margins.left,
        doc.page.height - 30,
        { align: 'center', width: pageWidth },
      );
    }

    doc.end();
    const buffer = await finished;

    return {
      buffer,
      contentType: 'application/pdf',
      filename: `${title}.pdf`,
    };
  }
}
