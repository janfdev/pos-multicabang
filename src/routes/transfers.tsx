import { createFileRoute } from '@tanstack/react-router';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { AppSelect } from "@/components/ui/app-select";
import { useState, useEffect } from 'react';
import {
  ArrowLeftRight,
  Send,
  CheckCircle2,
  Plus,
  Building2,
  X,
  AlertTriangle,
  Truck,
  Ban,
  UserCheck,
} from '@/components/icons';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { authStore } from '@/lib/authStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export const Route = createFileRoute('/transfers')({
  component: TransfersPage,
});

interface TransferItem {
  productId: string;
  productName: string;
  qtyRequested: number;
  qtyDispatched: number;
  qtyReceived: number;
}

interface TransferRecord {
  id: string;
  fromOutletId: string;
  toOutletId: string;
  type?: 'RESTOCK' | 'RETURN' | 'REBALANCE';
  status: 'REQUESTED' | 'DISPATCHED' | 'RECEIVED' | 'CANCELLED';
  courierName?: string | null;
  dispatchedBy?: string | null;
  receivedBy?: string | null;
  notes: string;
  items: TransferItem[];
  requestedAt: string;
  dispatchedAt?: string;
  receivedAt?: string;
}

function TransfersPage() {
  const [transfers, setTransfers] = useState<TransferRecord[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Form State
  const [fromOutletId, setFromOutletId] = useState<string>('toko-1');
  const [toOutletId, setToOutletId] = useState<string>('toko-2');
  const [transferType, setTransferType] = useState<'RESTOCK' | 'RETURN' | 'REBALANCE'>('RESTOCK');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [requestQty, setRequestQty] = useState<number>(10);
  const [requestNotes, setRequestNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dispatch Courier Modal State
  const [dispatchModalTransfer, setDispatchModalTransfer] = useState<TransferRecord | null>(null);
  const [courierNameInput, setCourierNameInput] = useState<string>('');
  const [dispatchQtys, setDispatchQtys] = useState<Record<string, number>>({});
  const [isDispatching, setIsDispatching] = useState(false);

  // Reject Modal State
  const [rejectModalTransfer, setRejectModalTransfer] = useState<TransferRecord | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [isRejecting, setIsRejecting] = useState(false);

  // Receive / Partial Damaged Modal State
  const [receiveModalTransfer, setReceiveModalTransfer] = useState<TransferRecord | null>(null);
  const [receiveQtys, setReceiveQtys] = useState<Record<string, number>>({});
  const [receiveNotes, setReceiveNotes] = useState<string>('');
  const [isReceiving, setIsReceiving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [trRes, invRes] = await Promise.all([
        fetch('/api/transfers'),
        fetch('/api/inventory/monitoring'),
      ]);
      if (!trRes.ok || !invRes.ok) throw new Error('HTTP error');
      const [trData, invData] = await Promise.all([trRes.json(), invRes.json()]);
      setTransfers(Array.isArray(trData) ? trData : []);
      setProducts(Array.isArray(invData) ? invData : []);
    } catch {
      setLoadError('Gagal memuat data mutasi stok dari server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const preselect = params.get('requestProductId');
      if (preselect) {
        setSelectedProductId(preselect);
        setIsModalOpen(true);
      }
    }
  }, []);

  const handleOpenDispatchModal = (transfer: TransferRecord) => {
    setDispatchModalTransfer(transfer);
    setCourierNameInput('Kurir Internal Toko');
    const initialQtys: Record<string, number> = {};
    transfer.items.forEach((it) => {
      initialQtys[it.productId] = it.qtyRequested;
    });
    setDispatchQtys(initialQtys);
    setActionError(null);
  };

  const handleConfirmDispatch = async () => {
    if (!dispatchModalTransfer) return;
    setIsDispatching(true);
    setActionError(null);

    try {
      const res = await fetch(`/api/transfers/${dispatchModalTransfer.id}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courierName: courierNameInput.trim() || 'Kurir Internal Toko',
          dispatchedBy: authStore.getUser()?.name || 'Petugas Gudang Toko 1',
          items: dispatchModalTransfer.items.map((it) => ({
            productId: it.productId,
            qtyDispatched: Math.max(1, Number(dispatchQtys[it.productId] ?? it.qtyRequested)),
          })),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setDispatchModalTransfer(null);
        loadData();
      } else {
        setActionError(data.error || 'Gagal mengirim barang.');
      }
    } catch {
      setActionError('Gagal menghubungi server.');
    } finally {
      setIsDispatching(false);
    }
  };

  const handleOpenRejectModal = (transfer: TransferRecord) => {
    setRejectModalTransfer(transfer);
    setRejectReason('');
    setActionError(null);
  };

  const handleConfirmReject = async () => {
    if (!rejectModalTransfer) return;
    if (!rejectReason.trim()) {
      setActionError('Alasan penolakan mutasi wajib diisi.');
      return;
    }
    setIsRejecting(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/transfers/${rejectModalTransfer.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRejectModalTransfer(null);
        setRejectReason('');
        loadData();
      } else {
        setActionError(data.error || 'Gagal menolak permintaan mutasi.');
      }
    } catch {
      setActionError('Gagal menghubungi server.');
    } finally {
      setIsRejecting(false);
    }
  };

  const handleOpenReceiveModal = (transfer: TransferRecord) => {
    setReceiveModalTransfer(transfer);
    const initialQtys: Record<string, number> = {};
    transfer.items.forEach((it) => {
      initialQtys[it.productId] = it.qtyDispatched || it.qtyRequested;
    });
    setReceiveQtys(initialQtys);
    setReceiveNotes('');
    setActionError(null);
  };

  const handleConfirmReceive = async () => {
    if (!receiveModalTransfer) return;
    setIsReceiving(true);
    setActionError(null);

    try {
      const res = await fetch(`/api/transfers/${receiveModalTransfer.id}/receive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receivedBy: authStore.getUser()?.name || 'Petugas Penerima Cabang',
          notes: receiveNotes.trim() || undefined,
          items: receiveModalTransfer.items.map((it) => ({
            productId: it.productId,
            qtyReceived: Math.max(0, Number(receiveQtys[it.productId] ?? it.qtyDispatched ?? it.qtyRequested)),
          })),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setReceiveModalTransfer(null);
        loadData();
      } else {
        setActionError(data.error || 'Gagal memproses penerimaan.');
      }
    } catch {
      setActionError('Gagal menghubungi server.');
    } finally {
      setIsReceiving(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedProductId) {
      setFormError('Harap pilih produk yang ingin dimutasi.');
      return;
    }

    if (requestQty <= 0) {
      setFormError('Jumlah mutasi minimal 1 pcs.');
      return;
    }

    const selectedItem = products.find((p) => p.product.id === selectedProductId);
    if (!selectedItem) {
      setFormError('Data produk tidak ditemukan.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/transfers/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromOutletId,
          toOutletId,
          type: transferType,
          notes: requestNotes.trim() || `${transferType === 'RESTOCK' ? 'Permintaan restock' : 'Retur/Relokasi'} ${selectedItem.product.name}`,
          items: [
            {
              productId: selectedItem.product.id,
              productName: selectedItem.product.name,
              qtyRequested: Number(requestQty),
            },
          ],
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsModalOpen(false);
        setSelectedProductId('');
        setRequestQty(10);
        setRequestNotes('');
        loadData();
      } else {
        setFormError(data.error || 'Gagal mengajukan permintaan transfer.');
      }
    } catch {
      setFormError('Gangguan jaringan saat menghubungi server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredTransfers = transfers.filter((t) => {
    if (statusFilter === 'ALL') return true;
    return t.status === statusFilter;
  });

  const selectedProductData = products.find((p) => p.product.id === selectedProductId);

  const getOutletName = (id: string) => {
    if (id === 'toko-1') return 'Toko 1 (Pusat & Gudang)';
    if (id === 'toko-2') return 'Toko 2 (Cabang Satelit)';
    return id;
  };

  return (
    <DashboardLayout title="Distribusi & Mutasi Stok Antar-Cabang">
      <div className="p-6 space-y-4">
        {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 sm:p-5 rounded-2xl border border-border shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-muted text-foreground">
              <ArrowLeftRight className="size-4" />
            </span>
            <h2 className="text-base font-bold text-foreground tracking-tight">
              Mutasi &amp; Transfer Stok Dua Arah
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Protokol distribusi 3 tahap (Toko 1 &harr; Toko 2): Permintaan &rarr; Pengiriman Berkurir &rarr; Konfirmasi Diterima
          </p>
        </div>

        <Button variant="unstyled" size="unstyled"
          type="button"
          onClick={() => {
            setFormError(null);
            setIsModalOpen(true);
          }}
          className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="size-4" />
          <span>Buat Mutasi / Retur Baru</span>
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="overflow-x-auto scrollbar-none max-w-full py-0.5">
        <div className="flex items-center gap-1.5 p-1 bg-card border border-border rounded-xl text-xs w-fit shrink-0 shadow-xs">
          {[
            { label: 'Semua Status', value: 'ALL' },
            { label: 'Menunggu Pengiriman', value: 'REQUESTED' },
            { label: 'Dalam Perjalanan', value: 'DISPATCHED' },
            { label: 'Selesai Diterima', value: 'RECEIVED' },
            { label: 'Ditolak / Dibatalkan', value: 'CANCELLED' },
          ].map((tab) => (
            <Button variant="unstyled" size="unstyled"
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === tab.value
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-primary-foreground'
              }`}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Transfer List */}
      <div className="space-y-3">
        {loading && transfers.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-32 rounded-2xl bg-muted motion-safe:animate-pulse" />
            ))}
          </div>
        ) : loadError && transfers.length === 0 ? (
          <div className="p-10 text-center space-y-3 bg-card border border-destructive/40 dark:border-destructive/40 rounded-2xl shadow-xs">
            <p className="text-xs font-semibold text-destructive dark:text-destructive">{loadError}</p>
            <Button variant="unstyled" size="unstyled"
              type="button"
              onClick={loadData}
              className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Coba Lagi
            </Button>
          </div>
        ) : filteredTransfers.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted-foreground bg-card border border-border rounded-2xl shadow-xs">
            Tidak ada dokumen mutasi transfer stok dengan filter yang dipilih.
          </div>
        ) : (
          filteredTransfers.map((t) => {
            const isReverse = t.fromOutletId === 'toko-2';
            const typeLabel =
              t.type === 'RETURN'
                ? 'Retur Barang'
                : t.type === 'REBALANCE'
                ? 'Relokasi Stok'
                : 'Restock Pasokan';

            return (
              <div
                key={t.id}
                className="p-4 sm:p-5 bg-card border border-border rounded-2xl shadow-xs space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-foreground">
                        {t.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${
                          isReverse
                            ? 'bg-muted text-foreground border-border'
                            : 'bg-muted text-foreground border-border'
                        }`}
                      >
                        {typeLabel}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">
                        {new Date(t.requestedAt).toLocaleString('id-ID')}
                      </span>
                    </div>

                    <h4 className="font-semibold text-xs text-foreground mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <Building2 className="size-3.5 text-muted-foreground" />
                      <span className="text-foreground font-bold">
                        {getOutletName(t.fromOutletId)}
                      </span>
                      <span className="text-muted-foreground">&rarr;</span>
                      <Building2 className="size-3.5 text-muted-foreground" />
                      <span className="text-foreground font-bold">
                        {getOutletName(t.toOutletId)}
                      </span>
                    </h4>

                    {t.notes && (
                      <p className="text-xs text-muted-foreground mt-1 italic">
                        &ldquo;{t.notes}&rdquo;
                      </p>
                    )}
                  </div>

                  <Badge
                    variant="outline"
                    className={`rounded-full text-xs font-semibold self-start ${
                      t.status === 'REQUESTED'
                        ? 'bg-muted text-foreground border-border'
                        : t.status === 'DISPATCHED'
                        ? 'bg-muted text-foreground border-border'
                        : t.status === 'CANCELLED'
                        ? 'bg-destructive text-destructive dark:text-destructive border-destructive/40'
                        : 'bg-muted text-foreground border-border'
                    }`}
                  >
                    {t.status === 'REQUESTED'
                      ? 'Tahap 1: Menunggu Pengiriman'
                      : t.status === 'DISPATCHED'
                      ? 'Tahap 2: Dalam Pengiriman'
                      : t.status === 'CANCELLED'
                      ? 'Ditolak / Dibatalkan'
                      : 'Tahap 3: Selesai Diverifikasi'}
                  </Badge>
                </div>

                {/* Visual Timeline Tracking */}
                <div className="p-3 bg-muted rounded-xl border border-border text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Stage 1 */}
                    <div className="flex items-start gap-2.5">
                      <div className="size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">
                        1
                      </div>
                      <div>
                        <span className="font-semibold text-xs text-foreground block">
                          Permintaan Diajukan
                        </span>
                        <span className="text-xs text-muted-foreground block font-mono">
                          {new Date(t.requestedAt).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Stage 2 */}
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`size-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          t.dispatchedAt
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        2
                      </div>
                      <div>
                        <span className="font-semibold text-xs text-foreground flex items-center gap-1">
                          <Truck className="size-3 text-muted-foreground" />
                          <span>{t.dispatchedAt ? 'Dikirim via Kurir' : 'Menunggu Pengiriman'}</span>
                        </span>
                        {t.courierName && (
                          <span className="text-xs text-foreground dark:text-muted-foreground font-medium block">
                            Kurir: {t.courierName}
                          </span>
                        )}
                        {t.dispatchedAt && (
                          <span className="text-xs text-muted-foreground font-mono block">
                            {new Date(t.dispatchedAt).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Stage 3 */}
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`size-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          t.receivedAt
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        3
                      </div>
                      <div>
                        <span className="font-semibold text-xs text-foreground flex items-center gap-1">
                          <UserCheck className="size-3 text-muted-foreground" />
                          <span>{t.receivedAt ? 'Diterima & Selesai' : 'Menunggu Penerimaan'}</span>
                        </span>
                        {t.receivedBy && (
                          <span className="text-xs text-foreground dark:text-muted-foreground font-medium block">
                            Oleh: {t.receivedBy}
                          </span>
                        )}
                        {t.receivedAt && (
                          <span className="text-xs text-muted-foreground font-mono block">
                            {new Date(t.receivedAt).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Transfer Items Details */}
                <div className="p-3 bg-muted rounded-xl space-y-2 text-xs border border-border">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                    Rincian Barang yang Dimutasi:
                  </span>
                  <div className="space-y-1.5">
                    {t.items.map((item) => (
                      <div key={item.productId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
                        <span className="font-medium text-foreground">
                          {item.productName}
                        </span>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
                          <span className="text-muted-foreground">
                            Diminta: <strong className="text-foreground font-bold">{item.qtyRequested}</strong>
                          </span>
                          {item.qtyDispatched > 0 && (
                            <span className="text-foreground dark:text-muted-foreground">
                              Dikirim: <strong className="font-bold">{item.qtyDispatched}</strong>
                            </span>
                          )}
                          {(t.status === 'RECEIVED' || item.qtyReceived > 0) && (
                            <span className="text-foreground dark:text-muted-foreground">
                              Diterima: <strong className="font-bold">{item.qtyReceived}</strong>
                            </span>
                          )}
                          {t.status === 'RECEIVED' && item.qtyDispatched > 0 && item.qtyReceived < item.qtyDispatched && (
                            <span className="text-destructive dark:text-destructive">
                              Rusak/Selisih: <strong className="font-bold">{item.qtyDispatched - item.qtyReceived}</strong>
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons based on Role/Step */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-border text-xs">
                  <span className="text-xs text-muted-foreground">
                    {t.status === 'REQUESTED' && `Menunggu pengemasan & kirim dari ${getOutletName(t.fromOutletId)}`}
                    {t.status === 'DISPATCHED' && `Barang sedang dibawa kurir menuju ${getOutletName(t.toOutletId)}`}
                    {t.status === 'RECEIVED' && `Stok resmi dibukukan di ${getOutletName(t.toOutletId)}`}
                    {t.status === 'CANCELLED' && `Permintaan mutasi ditolak / dibatalkan (stok tidak berkurang)`}
                  </span>

                  <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                    {t.status === 'REQUESTED' &&
                      (() => {
                        const user = authStore.getUser();
                        const canApproveSource =
                          user?.role === 'OWNER' ||
                          (user?.role === 'WAREHOUSE' && t.fromOutletId === 'toko-1') ||
                          (user?.role === 'BRANCH_STAFF' && t.fromOutletId === 'toko-2');
                        return canApproveSource ? (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenRejectModal(t)}
                              className="h-8 rounded-lg border-destructive/40 dark:border-destructive/40 text-destructive dark:text-destructive hover:bg-destructive/10 dark:hover:bg-destructive/10 text-xs font-semibold gap-1.5 cursor-pointer"
                            >
                              <Ban className="size-3.5" />
                              <span>Tolak Mutasi</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleOpenDispatchModal(t)}
                              className="h-8 rounded-lg bg-primary hover:bg-primary text-primary-foreground text-xs font-semibold gap-1.5 cursor-pointer"
                            >
                              <Send className="size-3.5" />
                              <span>Kirim Barang &amp; Input Kurir</span>
                            </Button>
                          </>
                        ) : null;
                      })()}

                    {t.status === 'DISPATCHED' &&
                      (() => {
                        const user = authStore.getUser();
                        const canReceive =
                          user?.role === 'OWNER' ||
                          (user?.role === 'BRANCH_STAFF' && t.toOutletId === 'toko-2') ||
                          (user?.role === 'WAREHOUSE' && t.toOutletId === 'toko-1');
                        return canReceive ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleOpenReceiveModal(t)}
                            className="h-8 rounded-lg bg-primary hover:bg-foreground text-primary-foreground text-xs font-semibold gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="size-3.5" />
                            <span>Konfirmasi Terima Barang</span>
                          </Button>
                        ) : null;
                      })()}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Dispatch Modal (Input Courier Name) */}
      {dispatchModalTransfer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Input Kurir Pengiriman">
          <div className="bg-card rounded-2xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 shadow-2xl border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-xl bg-muted text-foreground flex items-center justify-center">
                  <Truck className="size-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-foreground">Kirim Barang (Dispatch)</h3>
                  <p className="text-xs text-muted-foreground font-mono">ID: {dispatchModalTransfer.id}</p>
                </div>
              </div>

              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => setDispatchModalTransfer(null)}
                aria-label="Tutup modal kirim barang"
                className="size-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-muted rounded-xl text-foreground border border-border">
                <span className="block text-xs text-muted-foreground">Rute Pengiriman:</span>
                <span className="font-semibold text-foreground block mt-0.5">
                  {getOutletName(dispatchModalTransfer.fromOutletId)} &rarr; {getOutletName(dispatchModalTransfer.toOutletId)}
                </span>
              </div>

              <div className="space-y-1">
                <Label className="font-semibold text-foreground block">Nama Kurir / Petugas Ekspedisi *</Label>
                <Input
                  type="text"
                  value={courierNameInput}
                  onChange={(e) => setCourierNameInput(e.target.value)}
                  placeholder="Contoh: Budi (Kurir Internal) atau GrabExpress"
                  className="w-full bg-card border border-border rounded-xl p-2.5 text-xs text-foreground font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="font-semibold text-foreground block">
                  Jumlah Dikirim (bisa disesuaikan sesuai stok siap kirim):
                </Label>
                {dispatchModalTransfer.items.map((it) => (
                  <div key={it.productId} className="flex items-center justify-between gap-2 rounded-xl border border-border p-2">
                    <div className="min-w-0">
                      <span className="font-semibold text-foreground block truncate">{it.productName}</span>
                      <span className="text-xs text-muted-foreground">Diminta: {it.qtyRequested}</span>
                    </div>
                    <Input
                      type="number"
                      min={1}
                      aria-label={`Jumlah dikirim untuk ${it.productName}`}
                      value={dispatchQtys[it.productId] ?? it.qtyRequested}
                      onChange={(e) =>
                        setDispatchQtys((prev) => ({ ...prev, [it.productId]: Number(e.target.value) }))
                      }
                      className="w-20 rounded-lg border border-border bg-card px-2 py-1.5 text-right font-mono font-bold text-xs text-foreground tabular-nums"
                    />
                  </div>
                ))}
              </div>

              {actionError && (
                <div className="p-2.5 rounded-xl bg-destructive border border-destructive/40 text-xs text-destructive dark:text-destructive font-semibold">
                  {actionError}
                </div>
              )}

              <p className="text-xs text-muted-foreground">
                Stok pada outlet pengirim akan langsung dipotong setelah Anda menekan tombol di bawah.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button variant="unstyled" size="unstyled"
                  type="button"
                  onClick={() => setDispatchModalTransfer(null)}
                  className="px-3.5 py-2 rounded-xl border border-border font-medium text-muted-foreground hover:bg-muted cursor-pointer"
                >
                  Batal
                </Button>
                <Button variant="unstyled" size="unstyled"
                  type="button"
                  onClick={handleConfirmDispatch}
                  disabled={isDispatching}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary text-primary-foreground font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {isDispatching ? 'Memproses...' : 'Kirim Sekarang'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal (Wajib Alasan) */}
      {rejectModalTransfer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Tolak Permintaan Mutasi">
          <div className="bg-card rounded-2xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 shadow-2xl border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-xl bg-destructive text-destructive flex items-center justify-center">
                  <Ban className="size-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-foreground">Tolak Permintaan Mutasi</h3>
                  <p className="text-xs text-muted-foreground font-mono">ID: {rejectModalTransfer.id}</p>
                </div>
              </div>
              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => setRejectModalTransfer(null)}
                aria-label="Tutup modal tolak mutasi"
                className="size-9 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="space-y-3 text-xs">
              {actionError && (
                <div className="p-2.5 rounded-xl bg-destructive border border-destructive/40 text-xs text-destructive dark:text-destructive font-semibold">
                  {actionError}
                </div>
              )}
              <div className="space-y-1">
                <Label className="font-semibold text-foreground block">
                  Alasan Penolakan (Wajib Diisi) *
                </Label>
                <Input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Contoh: Stok gudang pusat sedang kosong / salah cabang tujuan"
                  className="w-full bg-card border border-border rounded-xl p-2.5 text-xs text-foreground"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Penolakan tidak memotong stok di cabang mana pun dan akan mencatat alasan pada riwayat mutasi.
              </p>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setRejectModalTransfer(null)}>
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isRejecting}
                  onClick={handleConfirmReject}
                  className="cursor-pointer"
                >
                  {isRejecting ? 'Menolak...' : 'Konfirmasi Tolak Mutasi'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receive Modal (Dengan Input Qty Diterima & Selisih Rusak) */}
      {receiveModalTransfer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Konfirmasi Terima Mutasi">
          <div className="bg-card rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 shadow-2xl border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
                  <CheckCircle2 className="size-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-foreground">Konfirmasi Terima Barang</h3>
                  <p className="text-xs text-muted-foreground font-mono">ID: {receiveModalTransfer.id}</p>
                </div>
              </div>
              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => setReceiveModalTransfer(null)}
                aria-label="Tutup modal konfirmasi terima barang"
                className="size-9 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="space-y-3 text-xs">
              {actionError && (
                <div className="p-2.5 rounded-xl bg-destructive border border-destructive/40 text-xs text-destructive dark:text-destructive font-semibold">
                  {actionError}
                </div>
              )}

              <div className="space-y-2">
                <span className="font-semibold text-foreground block">
                  Jumlah Fisik Diterima Baik (selisih otomatis dicatat sbg barang rusak):
                </span>
                {receiveModalTransfer.items.map((it) => {
                  const shipped = it.qtyDispatched || it.qtyRequested;
                  const received = receiveQtys[it.productId] ?? shipped;
                  const damaged = Math.max(0, shipped - received);
                  return (
                    <div key={it.productId} className="rounded-xl border border-border p-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-semibold text-foreground block truncate">{it.productName}</span>
                          <span className="text-xs text-muted-foreground">Dikirim: {shipped}</span>
                        </div>
                        <Input
                          type="number"
                          min={0}
                          max={shipped}
                          aria-label={`Jumlah diterima baik untuk ${it.productName}`}
                          value={received}
                          onChange={(e) =>
                            setReceiveQtys((prev) => ({ ...prev, [it.productId]: Number(e.target.value) }))
                          }
                          className="w-20 rounded-lg border border-border bg-card px-2 py-1.5 text-right font-mono font-bold text-xs text-foreground tabular-nums"
                        />
                      </div>
                      {damaged > 0 && (
                        <p className="text-xs font-semibold text-destructive dark:text-destructive">
                          Selisih {damaged} unit akan dicatat sebagai Barang Rusak (DAMAGED_LOSS) &amp; tidak dikembalikan ke T1.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1">
                <Label className="font-semibold text-foreground block">
                  Catatan Penerimaan / Keterangan Selisih (Opsional)
                </Label>
                <Input
                  type="text"
                  value={receiveNotes}
                  onChange={(e) => setReceiveNotes(e.target.value)}
                  placeholder="Contoh: Diterima lengkap / 1 karung robek di pengiriman"
                  className="w-full bg-card border border-border rounded-xl p-2.5 text-xs text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setReceiveModalTransfer(null)}>
                  Batal
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isReceiving}
                  onClick={handleConfirmReceive}
                  className="bg-primary hover:bg-foreground text-primary-foreground cursor-pointer"
                >
                  {isReceiving ? 'Menyimpan...' : 'Simpan Penerimaan'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Buat Permintaan Mutasi Stok Dua Arah */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Buat Permintaan Mutasi Stok">
          <div className="bg-card rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 shadow-2xl border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-xl bg-muted text-foreground flex items-center justify-center">
                  <ArrowLeftRight className="size-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-foreground">Form Mutasi &amp; Retur Stok</h3>
                  <p className="text-xs text-muted-foreground">Mendukung alur Toko 1 &harr; Toko 2</p>
                </div>
              </div>

              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup formulir mutasi stok"
                className="size-9 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            {formError && (
              <div className="p-3 bg-destructive border border-destructive/40 rounded-xl text-xs text-destructive dark:text-destructive font-semibold flex items-center gap-2">
                <AlertTriangle className="size-4 text-destructive shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateRequest} className="space-y-3.5 text-xs">
              {/* Pilihan Arah Mutasi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="font-semibold text-foreground block">Cabang Asal (Pengirim) *</Label>
                  <AppSelect value={fromOutletId} ariaLabel="Cabang asal" onValueChange={(newFrom) => { setFromOutletId(newFrom); setToOutletId(newFrom === 'toko-1' ? 'toko-2' : 'toko-1'); setTransferType(newFrom === 'toko-1' ? 'RESTOCK' : 'RETURN'); }} options={[{value:'toko-1',label:'Toko 1 (Pusat & Gudang)'},{value:'toko-2',label:'Toko 2 (Cabang Satelit)'}]} className="w-full rounded-xl text-xs font-medium" />
                </div>

                <div className="space-y-1">
                  <Label className="font-semibold text-foreground block">Cabang Tujuan (Penerima) *</Label>
                  <AppSelect value={toOutletId} ariaLabel="Cabang tujuan" onValueChange={(newTo) => { setToOutletId(newTo); setFromOutletId(newTo === 'toko-1' ? 'toko-2' : 'toko-1'); setTransferType(newTo === 'toko-2' ? 'RESTOCK' : 'RETURN'); }} options={[{value:'toko-2',label:'Toko 2 (Cabang Satelit)'},{value:'toko-1',label:'Toko 1 (Pusat & Gudang)'}]} className="w-full rounded-xl text-xs font-medium" />
                </div>
              </div>

              {/* Tipe Mutasi */}
              <div className="space-y-1">
                <Label className="font-semibold text-foreground block">Tipe Mutasi *</Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'RESTOCK', label: 'Restock Pasokan' },
                    { id: 'RETURN', label: 'Retur Cacat/Exp' },
                    { id: 'REBALANCE', label: 'Relokasi Stok' },
                  ].map((t) => (
                    <Button variant="unstyled" size="unstyled"
                      key={t.id}
                      type="button"
                      onClick={() => setTransferType(t.id as any)}
                      className={`p-2 rounded-xl text-center font-semibold text-xs border transition-colors cursor-pointer ${
                        transferType === t.id
                          ? 'bg-primary text-primary-foreground border-zinc-900 dark:border-border shadow-xs'
                          : 'bg-muted text-muted-foreground border-border hover:bg-muted/60'
                      }`}
                    >
                      {t.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="font-semibold text-foreground block">Pilih Barang yang Dimutasi *</Label>
                <AppSelect value={selectedProductId} ariaLabel="Pilih barang yang dimutasi" placeholder="-- Pilih Barang dari Master Katalog --" onValueChange={setSelectedProductId} options={products.map((row) => ({ value: row.product.id, label: `${row.product.name} (${row.product.sku}) — T1: ${row.toko1Stock} | T2: ${row.toko2Stock}` }))} className="w-full rounded-xl text-xs font-medium" />
              </div>

              {/* Live Stock Comparison Card */}
              {selectedProductData && (
                <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-muted border border-border text-xs">
                  <div>
                    <span className="text-xs text-muted-foreground block">Stok Toko 1 (Pusat):</span>
                    <span className="font-mono font-bold text-sm text-foreground block tabular-nums">
                      {selectedProductData.toko1Stock} {selectedProductData.product.unit}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">Stok Toko 2 (Cabang):</span>
                    <span
                      className={`font-mono font-bold text-sm block tabular-nums ${
                        selectedProductData.isToko2Low ? 'text-foreground dark:text-muted-foreground' : 'text-foreground dark:text-muted-foreground'
                      }`}
                    >
                      {selectedProductData.toko2Stock} {selectedProductData.product.unit}
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <Label className="font-semibold text-foreground block">Jumlah yang Dimutasi (Pcs / Unit) *</Label>
                <Input
                  type="number"
                  min="1"
                  value={requestQty}
                  onChange={(e) => setRequestQty(Number(e.target.value))}
                  className="w-full bg-card border border-border rounded-xl p-2.5 text-xs font-mono font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="font-semibold text-foreground block">Catatan / Alasan Mutasi</Label>
                <Input
                  type="text"
                  placeholder="Contoh: Retur kemasan penyok / Restock akhir pekan"
                  value={requestNotes}
                  onChange={(e) => setRequestNotes(e.target.value)}
                  className="w-full bg-card border border-border rounded-xl p-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button variant="unstyled" size="unstyled"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-border font-medium text-muted-foreground hover:bg-muted cursor-pointer"
                >
                  Batal
                </Button>
                <Button variant="unstyled" size="unstyled"
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {isSubmitting ? 'Mengirim Data...' : 'Ajukan Mutasi'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </DashboardLayout>
  );
}
