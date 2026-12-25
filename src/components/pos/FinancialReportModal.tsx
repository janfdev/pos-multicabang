import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { AppDialog } from '@/components/ui/app-dialog';
import { BarChart3, X, Download, Printer, TrendingUp, DollarSign, Package, Percent } from '@/components/icons';

export function FinancialReportModal({
  isOpen,
  initialOutletId = 'ALL',
  onClose,
}: {
  isOpen: boolean;
  initialOutletId?: string;
  onClose: () => void;
}) {
  const [outletId, setOutletId] = useState(initialOutletId);
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetch(`/api/reports/financial?outletId=${outletId}`)
        .then((res) => res.json())
        .then((data) => {
          setReport(data);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isOpen, outletId]);

  if (!isOpen) return null;

  const handleDownloadCsv = () => {
    if (!report) return;

    const headers = ['Metrik', 'Nilai'];
    const rows = [
      ['Cakupan Cabang', outletId === 'ALL' ? 'Semua Cabang (Konsolidasi)' : outletId.toUpperCase()],
      ['Tanggal Laporan', new Date().toLocaleDateString('id-ID')],
      ['Omzet Penjualan (Gross Revenue)', `Rp ${report.grossRevenue.toLocaleString('id-ID')}`],
      ['Total HPP / Modal', `Rp ${report.totalCost.toLocaleString('id-ID')}`],
      ['Laba Kotor (Gross Profit)', `Rp ${report.grossProfit.toLocaleString('id-ID')}`],
      ['Margin Keuntungan', `${report.grossMarginPct}%`],
      ['Total Transaksi', `${report.totalTransactions}`],
      ['Total Barang Terjual', `${report.totalItemsSold} unit`],
      [],
      ['TOP PRODUK TERLARIS & PALING MENGUNTUNGKAN'],
      ['Nama Produk', 'Qty Terjual', 'Omzet (Rp)', 'HPP (Rp)', 'Laba Kotor (Rp)', 'Margin (%)'],
      ...report.topProducts.map((p: any) => [
        p.name,
        p.qty,
        p.revenue,
        p.cost,
        p.profit,
        `${p.margin}%`,
      ]),
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      rows.map((e) => e.map((cell: any) => `"${cell ?? ''}"`).join(',')).join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `laporan-keuangan-pos-${outletId}-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const formatRupiah = (val: number) => `Rp ${(val || 0).toLocaleString('id-ID')}`;

  return (
    <AppDialog open onClose={onClose} title="Laporan Keuangan">
      {/* Print styles */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #financial-report-print, #financial-report-print * { visibility: visible !important; }
          #financial-report-print {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 10mm !important;
            background: #fff !important;
            color: #000 !important;
          }
        }
      `}</style>

      <div className="bg-card rounded-3xl max-w-2xl w-full shadow-2xl border border-border overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between bg-muted">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-muted text-foreground">
              <BarChart3 className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Laporan Keuangan &amp; Laba Rugi
              </h3>
              <p className="text-xs text-muted-foreground">
                Analisis omzet, HPP, laba kotor, dan margin produk
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Scope Selector */}
            <div className="flex bg-muted p-0.5 rounded-lg text-xs font-bold">
              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => setOutletId('ALL')}
                className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                  outletId === 'ALL'
                    ? 'bg-card bg-muted text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground dark:text-muted-foreground'
                }`}
              >
                Gabungan
              </Button>
              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => setOutletId('toko-1')}
                className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                  outletId === 'toko-1'
                    ? 'bg-card bg-muted text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground dark:text-muted-foreground'
                }`}
              >
                Toko 1
              </Button>
              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => setOutletId('toko-2')}
                className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                  outletId === 'toko-2'
                    ? 'bg-card bg-muted text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground dark:text-muted-foreground'
                }`}
              >
                Toko 2
              </Button>
            </div>

            <Button variant="unstyled" size="unstyled"
              type="button"
              onClick={onClose}
              aria-label="Tutup laporan keuangan"
              className="p-1.5 text-muted-foreground hover:text-foreground dark:text-muted-foreground rounded-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Content Area */}
        <div id="financial-report-print" className="p-5 overflow-y-auto overscroll-contain space-y-4">
          {loading || !report ? (
            <div className="py-12 text-center text-xs text-muted-foreground">Memuat data keuangan...</div>
          ) : (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 bg-muted rounded-2xl border border-border">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                    Omzet Penjualan
                  </span>
                  <p className="font-mono font-bold text-sm text-foreground mt-0.5">
                    {formatRupiah(report.grossRevenue)}
                  </p>
                </div>

                <div className="p-3 bg-muted rounded-2xl border border-border">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                    Total HPP (Modal)
                  </span>
                  <p className="font-mono font-bold text-sm text-foreground mt-0.5">
                    {formatRupiah(report.totalCost)}
                  </p>
                </div>

                <div className="p-3 bg-muted rounded-2xl border border-border">
                  <span className="text-xs font-semibold text-foreground dark:text-muted-foreground uppercase tracking-wider block">
                    Laba Kotor
                  </span>
                  <p className="font-mono font-bold text-sm text-foreground dark:text-muted-foreground mt-0.5">
                    {formatRupiah(report.grossProfit)}
                  </p>
                </div>

                <div className="p-3 bg-muted rounded-2xl border border-border">
                  <span className="text-xs font-semibold text-foreground dark:text-muted-foreground uppercase tracking-wider block">
                    Margin Keuntungan
                  </span>
                  <p className="font-mono font-bold text-sm text-foreground dark:text-muted-foreground mt-0.5">
                    {report.grossMarginPct}%
                  </p>
                </div>
              </div>

              {/* Top Products Table */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <TrendingUp className="size-3.5 text-foreground" />
                    <span>Top 5 Produk Paling Menguntungkan</span>
                  </h4>
                  <span className="text-xs text-muted-foreground font-mono">
                    {report.totalItemsSold} Unit Terjual
                  </span>
                </div>

                <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-2xs">
                  <Table className="w-full text-left text-xs">
                    <TableHeader className="bg-muted border-b border-border text-xs text-muted-foreground font-bold uppercase tracking-wider">
                      <TableRow>
                        <TableHead className="p-2.5 px-3">Nama Produk</TableHead>
                        <TableHead className="p-2.5 text-center">Terjual</TableHead>
                        <TableHead className="p-2.5 text-right">Omzet</TableHead>
                        <TableHead className="p-2.5 text-right">Laba Kotor</TableHead>
                        <TableHead className="p-2.5 text-right pr-3">Margin</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {report.topProducts.map((p: any, idx: number) => (
                        <TableRow key={idx} className="hover:bg-muted/40">
                          <TableCell className="p-2.5 px-3 font-medium text-foreground truncate max-w-[180px]">
                            {p.name}
                          </TableCell>
                          <TableCell className="p-2.5 text-center font-mono">{p.qty}</TableCell>
                          <TableCell className="p-2.5 text-right font-mono font-semibold">
                            {formatRupiah(p.revenue)}
                          </TableCell>
                          <TableCell className="p-2.5 text-right font-mono font-bold text-foreground dark:text-muted-foreground">
                            {formatRupiah(p.profit)}
                          </TableCell>
                          <TableCell className="p-2.5 text-right pr-3 font-mono text-xs font-bold text-foreground dark:text-muted-foreground">
                            {p.margin}%
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border bg-card flex gap-2">
          <Button variant="unstyled" size="unstyled"
            type="button"
            onClick={handleDownloadCsv}
            disabled={!report}
            className="flex-1 py-2.5 px-3 rounded-xl border border-border text-foreground font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-muted cursor-pointer disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>Download CSV (Excel)</span>
          </Button>

          <Button variant="unstyled" size="unstyled"
            type="button"
            onClick={handlePrint}
            disabled={!report}
            className="flex-1 py-2.5 px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Printer className="size-3.5" />
            <span>Cetak Laporan (PDF)</span>
          </Button>
        </div>
      </div>
    </AppDialog>
  );
}
