// Supported report output formats for GET /reports/* exports.
export enum ReportFormat {
  PDF = 'pdf', // branded table layout via pdfkit
  XLSX = 'xlsx',
  CSV = 'csv', // default for tabular exports
}
