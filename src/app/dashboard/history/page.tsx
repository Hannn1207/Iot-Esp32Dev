'use client';

import React, { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Search, Calendar, FileDown, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';

interface TelemetryRecord {
  id: string;
  deviceId: string;
  temperature: number;
  sound: number;
  status: 'Normal' | 'Warning' | 'Danger';
  createdAt: string;
}

interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function HistoryPage() {
  const [records, setRecords] = useState<TelemetryRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  // Query States
  const [search, setSearch] = useState('');
  const [searchText, setSearchText] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState<string | null>(null);

  // Fetch paginated history records
  const fetchRecords = async (currentPage: number, currentSearch: string, start: string, end: string) => {
    setIsLoading(true);
    try {
      let url = `/api/monitoring/history?page=${currentPage}&limit=10`;
      if (currentSearch) url += `&search=${encodeURIComponent(currentSearch)}`;
      if (start) url += `&startDate=${start}`;
      if (end) url += `&endDate=${end}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setRecords(data.records);
        setPagination(data.pagination);
      }
    } catch (err) {
      console.error('[History] Failed to load history logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords(page, search, startDate, endDate);
  }, [page, search, startDate, endDate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchText);
  };

  const handleReset = () => {
    setSearch('');
    setSearchText('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  // Helper: Status badge color picker
  const getBadgeVariant = (status: string) => {
    if (status === 'Danger') return 'danger';
    if (status === 'Warning') return 'warning';
    return 'success';
  };

  // Export Logic
  const handleExport = async (format: 'csv' | 'excel') => {
    setIsExporting(format);
    try {
      // Fetch all records match current filter (no pagination limit)
      let url = `/api/monitoring/history?export=true`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (startDate) url += `&startDate=${startDate}`;
      if (endDate) url += `&endDate=${endDate}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to retrieve full history logs');

      const data = await res.json();
      const allRecords: TelemetryRecord[] = data.records;

      if (format === 'csv') {
        // Build CSV string
        const csvHeaders = 'ID,Device ID,Temperature (C),Sound (dB),Status,Timestamp\r\n';
        const csvRows = allRecords
          .map(
            (r) =>
              `"${r.id}","${r.deviceId}",${r.temperature},${r.sound},"${r.status}","${r.createdAt}"`
          )
          .join('\r\n');
        
        const blob = new Blob([csvHeaders + csvRows], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', `telemetry_export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Build Excel-compatible XML spreadsheet template
        const excelRows = allRecords
          .map(
            (r) => `
            <tr>
              <td>${r.id}</td>
              <td>${r.deviceId}</td>
              <td>${r.temperature}</td>
              <td>${r.sound}</td>
              <td>${r.status}</td>
              <td>${r.createdAt}</td>
            </tr>`
          )
          .join('');

        const excelTemplate = `
          <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
          <head>
            <!--[if gte mso 9]>
            <xml>
              <x:ExcelWorkbook>
                <x:ExcelWorksheets>
                  <x:ExcelWorksheet>
                    <x:Name>Telemetry logs</x:Name>
                    <x:WorksheetOptions>
                      <x:DisplayGridlines/>
                    </x:WorksheetOptions>
                  </x:ExcelWorksheet>
                </x:ExcelWorksheets>
              </x:ExcelWorkbook>
            </xml>
            <![endif]-->
            <style>
              th { background-color: #1e2530; color: #ffffff; font-weight: bold; }
              td, th { border: 1px solid #2c3645; padding: 5px; font-family: sans-serif; text-align: left; }
            </style>
          </head>
          <body>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Device ID</th>
                  <th>Temperature (&deg;C)</th>
                  <th>Sound (dB)</th>
                  <th>Status</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                ${excelRows}
              </tbody>
            </table>
          </body>
          </html>
        `;

        const blob = new Blob([excelTemplate], { type: 'application/vnd.ms-excel' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', `telemetry_export_${new Date().toISOString().split('T')[0]}.xls`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      console.error('[Export Error] Failed to export telemetry logs:', err);
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <>
      <Header title="Monitoring History Logs" />

      {/* Main Page scroll body */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-4 sm:space-y-6">
        {/* Filters and exports card */}
        <Card className="border-industrial-border/80 bg-industrial-card/45">
          <CardHeader className="pb-4 border-b border-industrial-border">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-sm font-bold uppercase text-industrial-text tracking-wider">
                  Query Filters & Action Controls
                </CardTitle>
                <CardDescription>
                  Refine the database records or export telemetry logs.
                </CardDescription>
              </div>

              {/* Exports Button Container */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleExport('csv')}
                  disabled={isExporting !== null || isLoading}
                  className="gap-2 cursor-pointer border-industrial-border text-industrial-muted hover:text-industrial-text"
                >
                  {isExporting === 'csv' ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />}
                  Export CSV
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleExport('excel')}
                  disabled={isExporting !== null || isLoading}
                  className="gap-2 cursor-pointer border-industrial-border text-industrial-muted hover:text-industrial-text"
                >
                  {isExporting === 'excel' ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />}
                  Export Excel (XLS)
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              {/* Search text input */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-industrial-muted uppercase tracking-wider">
                  Search keyword
                </label>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-industrial-muted" />
                  <Input
                    placeholder="Search Device / Status..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    className="pl-9 h-9"
                  />
                </div>
              </div>

              {/* Start Date selection */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-industrial-muted uppercase tracking-wider flex items-center gap-1">
                  <Calendar size={12} />
                  Start Date
                </label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9"
                />
              </div>

              {/* End Date selection */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-industrial-muted uppercase tracking-wider flex items-center gap-1">
                  <Calendar size={12} />
                  End Date
                </label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-9"
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-2">
                <Button type="submit" size="sm" className="flex-1 h-9 cursor-pointer">
                  Apply Filter
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleReset}
                  className="h-9 border-industrial-border text-industrial-muted cursor-pointer hover:bg-industrial-border"
                >
                  Reset
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Datatable card container */}
        <Card className="border-industrial-border/80 bg-industrial-card/45">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-industrial-muted">
                <Loader2 size={32} className="animate-spin text-industrial-blue" />
                <span className="text-xs uppercase tracking-wider">Retrieving telemetry records...</span>
              </div>
            ) : records.length === 0 ? (
              <div className="flex items-center justify-center py-16 text-xs text-industrial-muted uppercase">
                No telemetry logs found matching current query parameters.
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Device ID</TableHead>
                      <TableHead>Temperature</TableHead>
                      <TableHead>Noise Level</TableHead>
                      <TableHead>Status Level</TableHead>
                      <TableHead>Timestamp</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-mono text-xs text-industrial-muted truncate max-w-[120px]">
                          {record.id}
                        </TableCell>
                        <TableCell className="font-semibold text-industrial-text">
                          {record.deviceId}
                        </TableCell>
                        <TableCell className="font-mono">
                          {record.temperature.toFixed(1)} °C
                        </TableCell>
                        <TableCell className="font-mono">
                          {record.sound.toFixed(0)} dB
                        </TableCell>
                        <TableCell>
                          <Badge variant={getBadgeVariant(record.status)}>
                            {record.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-industrial-muted">
                          {new Date(record.createdAt).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Table Footer Pagination */}
                <div className="flex items-center justify-between px-6 py-4 border-t border-industrial-border bg-industrial-card/10">
                  <span className="text-xs text-industrial-muted">
                    Total: <strong className="text-industrial-text">{pagination.total}</strong> records
                  </span>

                  <div className="flex items-center gap-4">
                    <span className="text-xs text-industrial-muted font-medium">
                      Halaman <strong className="text-industrial-text">{pagination.page}</strong> dari{' '}
                      <strong className="text-industrial-text">{pagination.totalPages}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="p-2 border-industrial-border cursor-pointer text-industrial-muted disabled:opacity-30"
                      >
                        <ArrowLeft size={14} />
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                        disabled={page === pagination.totalPages}
                        className="p-2 border-industrial-border cursor-pointer text-industrial-muted disabled:opacity-30"
                      >
                        <ArrowRight size={14} />
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </>
  );
}
