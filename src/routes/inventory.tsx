import { createFileRoute, Link } from '@tanstack/react-router';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useState, useEffect, useMemo } from 'react';
import {
  PackageSearch,
  AlertTriangle,
  CheckCircle2,
  Search,
  ArrowRight,
  Filter,
  Boxes,
  Building2,
  Store,
  Layers,
  Send,
  Package,
  ClipboardCheck,
  ImagePlus,
  Plus,
} from '@/components/icons';
import { outletStore, OutletId, OUTLET_CONFIG } from '@/lib/outletStore';
import { authStore } from '@/lib/authStore';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { StockOpnameModal } from '@/components/inventory/StockOpnameModal';
import { ProductImageUploadModal } from '@/components/inventory/ProductImageUploadModal';
import { AdminProductModal } from '@/components/inventory/AdminProductModal';
import { DatePicker } from '@/components/ui/date-picker';
import { Badge } from '@/components/ui/badge';
import { TableSkeleton } from "@/components/ui/loading-skeletons";

export const Route = createFileRoute('/inventory')({
  component: InventoryPage,
});

type InventoryViewScope = 'ACTIVE_STORE' | 'TOKO_1' | 'TOKO_2' | 'MATRIX' | 'STOCK_CARD';

function InventoryPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [movementDate, setMovementDate] = useState<string>('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [isOpnameModalOpen, setIsOpnameModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [uploadTargetProduct, setUploadTargetProduct] = useState<{
    id: string;
    sku: string;
    name: string;
    image?: string;
  } | null>(null);
  const [activeOutlet, setActiveOutlet] = useState<OutletId>(outletStore.getOutlet());
  const [currentUser, setCurrentUser] = useState(() => authStore.getUser());

  // Initial view scope: default to ACTIVE_STORE or the user's assigned store
  const [scope, setScope] = useState<InventoryViewScope>(() => {
    if (currentUser?.outletId === 'toko-1') return 'TOKO_1';
    if (currentUser?.outletId === 'toko-2') return 'TOKO_2';
    if (currentUser?.outletId === 'ALL') return 'MATRIX';
    return 'ACTIVE_STORE';
  });

  useEffect(() => {
    const unsubOutlet = outletStore.subscribe((id) => setActiveOutlet(id));
    const unsubAuth = authStore.subscribe((u) => setCurrentUser(u));
    authStore.initSession();
    return () => {
      unsubOutlet();
      unsubAuth();
    };
  }, []);

  const loadMonitoring = () => {
    setLoading(true);
    setLoadError(null);
    fetch('/api/inventory/monitoring')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((d) => {
        setData(Array.isArray(d) ? d : []);
        setLoading(false);
      })
      .catch(() => {
        setLoadError('Gagal memuat data stok inventaris dari server. Silakan coba lagi.');
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!currentUser) return;
    loadMonitoring();
    fetch('/api/admin/categories')
      .then((res) => (res.ok ? res.json() : []))
      .then((cats) => {
        if (Array.isArray(cats)) setCategories(cats.map((c: any) => c.name));
      })
      .catch(() => {});
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || scope !== 'STOCK_CARD') return;
    setMovementsLoading(true);
    const outletParam = currentUser.outletId === 'ALL' ? '' : `?outletId=${currentUser.outletId}`;
    fetch(`/api/inventory/movements${outletParam}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        setMovements(Array.isArray(rows) ? rows : []);
        setMovementsLoading(false);
      })
      .catch(() => setMovementsLoading(false));
  }, [currentUser, scope]);

  // Filtered rows
  const filteredData = useMemo(() => {
    return data.filter((row) => {
      const matchSearch =
        row.product.name.toLowerCase().includes(search.toLowerCase()) ||
        row.product.sku.toLowerCase().includes(search.toLowerCase()) ||
        row.product.category.toLowerCase().includes(search.toLowerCase());

      // If viewing Toko 2 or active store is Toko 2, low stock means isToko2Low
      const isTargetLow = scope === 'TOKO_1' ? row.isToko1Low : row.isToko2Low;
      const matchAlert = onlyLowStock ? isTargetLow : true;
      return matchSearch && matchAlert;
    });
  }, [data, search, onlyLowStock, scope]);

  const targetOutletId: OutletId =
    scope === 'TOKO_1' ? 'toko-1' : scope === 'TOKO_2' ? 'toko-2' : activeOutlet;
  const targetOutletInfo = OUTLET_CONFIG[targetOutletId];

  const lowStockCountToko2 = data.filter((d) => d.isToko2Low).length;
  const totalSkuCount = data.length;

  return (
    <DashboardLayout title="Manajemen Stok & Inventaris">
      <div className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 sm:p-5 rounded-2xl border border-border shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`p-1.5 rounded-lg ${
                targetOutletId === 'toko-1'
                  ? 'bg-muted text-foreground'
                  : 'bg-muted text-foreground'
              }`}
            >
              <Boxes className="size-4" />
            </span>
            <h2 className="text-base font-bold text-foreground tracking-tight">
              Data Stok &amp; Inventaris — {scope === 'MATRIX' ? 'Semua Cabang (Matriks)' : targetOutletInfo.name}
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {scope === 'TOKO_1' && 'Data stok fisik yang berada di Gudang Toko 1 (Pusat & Distribusi)'}
            {scope === 'TOKO_2' && 'Data stok fisik yang berada di rak display Toko 2 (Cabang Satelit)'}
            {scope === 'ACTIVE_STORE' && `Data stok yang disinkronkan khusus untuk toko aktif Anda (${targetOutletInfo.shortName})`}
            {scope === 'MATRIX' && 'Perbandingan langsung ketersediaan stok antara Toko 1 (Gudang) dan Toko 2 (Cabang)'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {currentUser?.role === 'OWNER' && (
            <Button variant="unstyled" size="unstyled"
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setIsProductModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-xs cursor-pointer transition-all hover:opacity-90"
            >
              <Plus className="size-3.5" />
              <span>Tambah Produk</span>
            </Button>
          )}
          <Button variant="unstyled" size="unstyled"
            type="button"
            onClick={() => setIsOpnameModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary text-primary-foreground text-xs font-bold shadow-xs cursor-pointer transition-all"
          >
            <ClipboardCheck className="size-3.5" />
            <span>Stock Opname</span>
          </Button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted border border-border text-foreground text-xs font-medium">
            <span className="font-mono font-bold text-foreground">{totalSkuCount}</span> Total SKU
          </span>

          {lowStockCountToko2 > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary border border-border text-primary-foreground text-xs font-semibold">
              <AlertTriangle className="size-3.5 text-primary-foreground" />
              <span>{lowStockCountToko2} Menipis di Toko 2</span>
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Scope Selector */}
        <div className="overflow-x-auto max-w-full scrollbar-none py-0.5">
          <div className="flex items-center gap-1 p-1 bg-muted rounded-xl border border-border text-xs font-semibold w-fit shrink-0 shadow-xs">
            <Button variant="unstyled" size="unstyled"
              type="button"
              onClick={() => setScope('ACTIVE_STORE')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                scope === 'ACTIVE_STORE'
                  ? 'bg-card text-zinc-950 dark:text-white shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Store className="size-3.5" />
              <span>Toko Aktif ({targetOutletInfo.shortName})</span>
            </Button>

            <Button variant="unstyled" size="unstyled"
              type="button"
              onClick={() => setScope('TOKO_1')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                scope === 'TOKO_1'
                  ? 'bg-card text-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Building2 className="size-3.5" />
              <span>Hanya Toko 1 (Gudang)</span>
            </Button>

            <Button variant="unstyled" size="unstyled"
              type="button"
              onClick={() => setScope('TOKO_2')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                scope === 'TOKO_2'
                  ? 'bg-card text-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Store className="size-3.5" />
              <span>Hanya Toko 2 (Cabang)</span>
            </Button>

            <Button variant="unstyled" size="unstyled"
              type="button"
              onClick={() => setScope('MATRIX')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                scope === 'MATRIX'
                  ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-primary-foreground'
              }`}
            >
              <Layers className="size-3.5" />
              <span>Matriks Lengkap (T1 &amp; T2)</span>
            </Button>

            <Button variant="unstyled" size="unstyled"
              type="button"
              onClick={() => setScope('STOCK_CARD')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                scope === 'STOCK_CARD'
                  ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-primary-foreground'
              }`}
            >
              <ClipboardCheck className="size-3.5" />
              <span>Kartu Stok</span>
            </Button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Cari SKU, nama produk, kategori..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-card border border-border rounded-xl pl-10 pr-4 py-2 text-xs font-medium text-foreground placeholder:text-muted-foreground dark:placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors shadow-xs"
            />
          </div>

          <Button variant="unstyled" size="unstyled"
            type="button"
            onClick={() => setOnlyLowStock(!onlyLowStock)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              onlyLowStock
                ? 'bg-primary border-border text-primary-foreground shadow-xs'
                : 'bg-card border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            <Filter className="size-3.5" />
            <span>Stok Kritis Saja</span>
          </Button>

          {scope === 'STOCK_CARD' && (
            <DatePicker
              value={movementDate}
              onChange={setMovementDate}
              placeholder="Tanggal Mutasi"
              ariaLabel="Filter Tanggal Kartu Stok"
            />
          )}
        </div>
      </div>

      {scope === 'STOCK_CARD' ? (
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <Table className="w-full text-left text-xs">
              <TableHeader className="bg-muted border-b border-border text-xs text-muted-foreground font-semibold uppercase tracking-wider">
                <TableRow>
                  <TableHead className="p-3.5 px-4">Waktu</TableHead>
                  <TableHead className="p-3.5">Gerai &amp; Produk</TableHead>
                  <TableHead className="p-3.5">Sumber / Referensi</TableHead>
                  <TableHead className="p-3.5 text-right">Sebelum</TableHead>
                  <TableHead className="p-3.5 text-right">Perubahan</TableHead>
                  <TableHead className="p-3.5 text-right">Sesudah</TableHead>
                  <TableHead className="p-3.5 px-4">Pelaku &amp; Alasan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                {movementsLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="p-4">
                      <TableSkeleton rows={4} cols={7} />
                    </TableCell>
                  </TableRow>
                ) : movements.filter((m) => !movementDate || String(m.createdAt).slice(0, 10) === movementDate).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="p-10 text-center text-muted-foreground">
                      Belum ada riwayat pergerakan stok yang tercatat pada filter ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  movements
                    .filter((m) => !movementDate || String(m.createdAt).slice(0, 10) === movementDate)
                    .map((m) => (
                    <TableRow key={m.id} className="hover:bg-muted/40">
                      <TableCell className="p-3.5 px-4 font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleString('id-ID')}
                      </TableCell>
                      <TableCell className="p-3.5">
                        <div className="font-semibold text-foreground">{m.productName}</div>
                        <div className="text-xs font-mono text-muted-foreground uppercase">{m.outletId}</div>
                      </TableCell>
                      <TableCell className="p-3.5">
                        <Badge variant="secondary" className="rounded-md text-xs font-bold">
                          {m.source}
                        </Badge>
                        <div className="text-xs font-mono text-muted-foreground mt-0.5">{m.referenceId}</div>
                      </TableCell>
                      <TableCell className="p-3.5 text-right font-mono tabular-nums text-muted-foreground">{m.beforeQty}</TableCell>
                      <TableCell
                        className={`p-3.5 text-right font-mono font-bold tabular-nums ${
                          m.deltaQty >= 0 ? 'text-foreground' : 'text-destructive'
                        }`}
                      >
                        {m.deltaQty >= 0 ? `+${m.deltaQty}` : m.deltaQty}
                      </TableCell>
                      <TableCell className="p-3.5 text-right font-mono font-bold tabular-nums text-foreground">
                        {m.afterQty}
                      </TableCell>
                      <TableCell className="p-3.5 px-4">
                        <div className="font-semibold text-foreground">{m.actorName}</div>
                        <div className="text-xs text-muted-foreground">{m.reason}</div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <Table className="w-full text-left text-xs">
            <TableHeader className="bg-muted border-b border-border text-xs text-muted-foreground font-semibold uppercase tracking-wider">
              <TableRow>
                <TableHead className="p-3.5 px-4">Kode &amp; Nama Barang</TableHead>
                <TableHead className="p-3.5">Kategori</TableHead>
                <TableHead className="p-3.5">Harga Jual</TableHead>

                {/* Scope-dependent column headers */}
                {scope === 'TOKO_1' ? (
                  <>
                    <TableHead className="p-3.5 text-center">Stok Toko 1 (Gudang)</TableHead>
                    <TableHead className="p-3.5 text-center">Status Gudang Pusat</TableHead>
                    <TableHead className="p-3.5 text-center">Stok Cabang T2</TableHead>
                    <TableHead className="p-3.5 text-right px-4">Tindakan Logistik</TableHead>
                  </>
                ) : scope === 'TOKO_2' ? (
                  <>
                    <TableHead className="p-3.5 text-center">Stok Toko 2 (Cabang)</TableHead>
                    <TableHead className="p-3.5 text-center">Batas Minimum</TableHead>
                    <TableHead className="p-3.5 text-center">Kesiapan Stok Cabang</TableHead>
                    <TableHead className="p-3.5 text-center">Stok di Pusat</TableHead>
                    <TableHead className="p-3.5 text-right px-4">Aksi Pasokan</TableHead>
                  </>
                ) : scope === 'ACTIVE_STORE' ? (
                  <>
                    <TableHead className="p-3.5 text-center">
                      Stok Fisik {targetOutletInfo.shortName}
                    </TableHead>
                    <TableHead className="p-3.5 text-center">Batas Minimum</TableHead>
                    <TableHead className="p-3.5 text-center">Status Ketersediaan</TableHead>
                    <TableHead className="p-3.5 text-right px-4">Aksi</TableHead>
                  </>
                ) : (
                  <>
                    <TableHead className="p-3.5 text-center">Stok Toko 1 (Gudang)</TableHead>
                    <TableHead className="p-3.5 text-center">Stok Toko 2 (Cabang)</TableHead>
                    <TableHead className="p-3.5 text-center">Status Toko 2</TableHead>
                    <TableHead className="p-3.5 text-right px-4">Aksi Suplai</TableHead>
                  </>
                )}
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {loading && data.length === 0 ? (
                [1, 2, 3, 4, 5].map((idx) => (
                  <TableRow key={idx}>
                    <TableCell colSpan={7} className="p-3.5 px-4">
                      <div className="h-9 w-full rounded-xl bg-muted motion-safe:animate-pulse" />
                    </TableCell>
                  </TableRow>
                ))
              ) : loadError && data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="p-10 text-center space-y-3">
                    <p className="text-xs font-semibold text-destructive">{loadError}</p>
                    <Button variant="unstyled" size="unstyled"
                      type="button"
                      onClick={loadMonitoring}
                      className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
                    >
                      Coba Lagi
                    </Button>
                  </TableCell>
                </TableRow>
              ) : filteredData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="p-12 text-center text-xs text-muted-foreground">
                    Tidak ada barang yang cocok dengan kriteria filter pencarian.
                  </TableCell>
                </TableRow>
              ) : (
                filteredData.map((row) => {
                  const isT2Low = row.isToko2Low;
                  const isCurrentToko1 = targetOutletId === 'toko-1';
                  const activeStock = isCurrentToko1 ? row.toko1Stock : row.toko2Stock;
                  const isCurrentLow = isCurrentToko1 ? row.isToko1Low : row.isToko2Low;

                  return (
                    <TableRow
                      key={row.product.id}
                      className="hover:bg-muted/40 transition-colors"
                    >
                      <TableCell className="p-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <Button variant="unstyled" size="unstyled"
                            type="button"
                            onClick={() => setUploadTargetProduct(row.product)}
                            title="Upload / Ganti Foto Produk (S3)"
                            className="relative group size-9 rounded-lg border border-border overflow-hidden shrink-0 bg-muted cursor-pointer"
                          >
                            {row.product.image ? (
                              <img
                                src={row.product.image}
                                alt={row.product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="size-4 text-muted-foreground m-auto" />
                            )}
                            <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <ImagePlus className="size-3.5" />
                            </span>
                          </Button>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs text-muted-foreground">
                                {row.product.sku}
                              </span>
                              {row.product.allowDecimal && (
                                <span className="rounded bg-primary px-1 py-0.2 text-xs font-bold text-primary-foreground">
                                  CURAH
                                </span>
                              )}
                              {currentUser?.role === 'OWNER' && (
                                <Button variant="unstyled" size="unstyled"
                                  type="button"
                                  onClick={() => {
                                    setEditingProduct({
                                      ...row.product,
                                      minAlert: row.minAlertQty,
                                    });
                                    setIsProductModalOpen(true);
                                  }}
                                  className="text-xs font-semibold text-muted-foreground hover:text-foreground underline cursor-pointer"
                                >
                                  Edit Master
                                </Button>
                              )}
                            </div>
                            <strong className="font-semibold text-foreground text-xs block">
                              {row.product.name}
                            </strong>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="p-3.5 text-muted-foreground font-medium">
                        <span className="px-2 py-0.5 rounded-md bg-muted text-xs text-muted-foreground font-medium">
                          {row.product.category}
                        </span>
                      </TableCell>
                      <TableCell className="p-3.5 font-mono font-semibold text-foreground tabular-nums">
                        Rp {row.product.sellingPrice.toLocaleString('id-ID')}
                      </TableCell>

                      {/* Scope-dependent columns */}
                      {scope === 'TOKO_1' ? (
                        <>
                          <TableCell className="p-3.5 text-center">
                            <span className="inline-block px-2.5 py-1 rounded-lg bg-muted text-foreground font-mono font-bold tabular-nums">
                              {row.toko1Stock} {row.product.unit}
                            </span>
                          </TableCell>
                          <TableCell className="p-3.5 text-center">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-foreground border border-border">
                              <CheckCircle2 className="size-3" />
                              <span>Gudang Siap</span>
                            </span>
                          </TableCell>
                          <TableCell className="p-3.5 text-center font-mono text-muted-foreground">
                            {row.toko2Stock} {row.product.unit}
                            {isT2Low && (
                              <span className="block text-xs text-foreground font-bold">Minta Tambah</span>
                            )}
                          </TableCell>
                          <TableCell className="p-3.5 text-right px-4">
                            <Link
                              to="/transfers"
                              search={{ requestProductId: row.product.id } as any}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary hover:bg-primary text-primary-foreground transition-colors"
                            >
                              <span>Kirim ke T2</span>
                              <ArrowRight className="size-3" />
                            </Link>
                          </TableCell>
                        </>
                      ) : scope === 'TOKO_2' ? (
                        <>
                          <TableCell className="p-3.5 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg font-mono font-bold tabular-nums ${
                                isT2Low
                                  ? 'bg-muted text-foreground border border-border'
                                  : 'bg-muted text-foreground border border-border'
                              }`}
                            >
                              {row.toko2Stock} {row.product.unit}
                            </span>
                          </TableCell>
                          <TableCell className="p-3.5 text-center font-mono text-muted-foreground">
                            {row.minAlertQty} {row.product.unit}
                          </TableCell>
                          <TableCell className="p-3.5 text-center">
                            {isT2Low ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-foreground border border-border">
                                <AlertTriangle className="size-3" />
                                <span>Menipis</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-foreground border border-border">
                                <CheckCircle2 className="size-3" />
                                <span>Aman</span>
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="p-3.5 text-center font-mono text-muted-foreground">
                            {row.toko1Stock} {row.product.unit}
                          </TableCell>
                          <TableCell className="p-3.5 text-right px-4">
                            <Link
                              to="/transfers"
                              search={{ requestProductId: row.product.id } as any}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                isT2Low
                                  ? 'bg-primary hover:bg-primary text-primary-foreground shadow-xs'
                                  : 'bg-muted text-foreground hover:bg-muted'
                              }`}
                            >
                              <span>Minta Tambah</span>
                              <ArrowRight className="size-3" />
                            </Link>
                          </TableCell>
                        </>
                      ) : scope === 'ACTIVE_STORE' ? (
                        <>
                          <TableCell className="p-3.5 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg font-mono font-bold tabular-nums ${
                                isCurrentLow
                                  ? 'bg-muted text-foreground border border-border'
                                  : 'bg-muted text-foreground'
                              }`}
                            >
                              {activeStock} {row.product.unit}
                            </span>
                          </TableCell>
                          <TableCell className="p-3.5 text-center font-mono text-muted-foreground">
                            {row.minAlertQty} {row.product.unit}
                          </TableCell>
                          <TableCell className="p-3.5 text-center">
                            {isCurrentLow ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-foreground border border-border">
                                <AlertTriangle className="size-3" />
                                <span>Perlu Restock</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-foreground border border-border">
                                <CheckCircle2 className="size-3" />
                                <span>Stok Tersedia</span>
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="p-3.5 text-right px-4">
                            <Link
                              to="/transfers"
                              search={{ requestProductId: row.product.id } as any}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                            >
                              <span>Mutasi</span>
                              <ArrowRight className="size-3" />
                            </Link>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell className="p-3.5 text-center">
                            <span className="inline-block px-2.5 py-1 rounded-lg bg-muted text-foreground font-mono font-bold tabular-nums">
                              {row.toko1Stock} {row.product.unit}
                            </span>
                          </TableCell>
                          <TableCell className="p-3.5 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg font-mono font-bold tabular-nums ${
                                isT2Low
                                  ? 'bg-muted text-foreground border border-border'
                                  : 'bg-muted text-foreground border border-border'
                              }`}
                            >
                              {row.toko2Stock} {row.product.unit}
                            </span>
                          </TableCell>
                          <TableCell className="p-3.5 text-center">
                            {isT2Low ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-foreground border border-border">
                                <AlertTriangle className="size-3 text-foreground" />
                                <span>Minta Tambah</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-foreground border border-border">
                                <CheckCircle2 className="size-3 text-foreground" />
                                <span>Aman</span>
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="p-3.5 text-right px-4">
                            <Link
                              to="/transfers"
                              search={{ requestProductId: row.product.id } as any}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                                isT2Low
                                  ? 'bg-primary hover:bg-primary text-primary-foreground shadow-xs'
                                  : 'bg-muted hover:bg-muted text-foreground'
                              }`}
                            >
                              <span>Minta Suplai</span>
                              <ArrowRight className="size-3" />
                            </Link>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      )}
      </div>

      {/* Stock Opname Modal */}
      <StockOpnameModal
        isOpen={isOpnameModalOpen}
        onClose={() => setIsOpnameModalOpen(false)}
        products={data}
        activeOutletId={targetOutletId === 'toko-1' ? 'toko-1' : 'toko-2'}
        onOpnameSuccess={() => {
          fetch('/api/inventory/monitoring')
            .then((res) => res.json())
            .then((d) => setData(d))
            .catch(() => {});
        }}
      />

      {/* S3 Product Image Upload Modal */}
      <ProductImageUploadModal
        isOpen={Boolean(uploadTargetProduct)}
        product={uploadTargetProduct}
        onClose={() => setUploadTargetProduct(null)}
        onUploaded={(productId, newUrl) => {
          setData((prev) =>
            prev.map((row) =>
              row.product.id === productId
                ? { ...row, product: { ...row.product, image: newUrl } }
                : row
            )
          );
        }}
      />

      {/* Admin Product Master CRUD Modal */}
      <AdminProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        editingProduct={editingProduct}
        categories={categories}
        onSaved={loadMonitoring}
      />
    </DashboardLayout>
  );
}
