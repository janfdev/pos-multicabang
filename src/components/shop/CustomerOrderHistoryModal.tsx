import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AppDialog } from '@/components/ui/app-dialog';
import { motion } from 'motion/react';
import {
  X,
  Search,
  Phone,
  Clock,
  MessageCircle,
  RotateCcw,
  Store,
  Truck,
  Package,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
} from '@/components/icons';
import { cartStore } from '@/lib/cartStore';
import { playBeep } from '@/lib/audio';

interface OnlineOrderItem {
  productId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

interface CustomerOrder {
  id: string;
  orderNumber?: string;
  officialWhatsapp?: string;
  whatsappUrl?: string;
  outletId: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: 'PICKUP' | 'DELIVERY';
  deliveryAddress: string | null;
  status: 'PENDING' | 'PROCESSING' | 'READY' | 'COMPLETED' | 'CANCELLED';
  subtotal?: number;
  deliveryFee?: number;
  totalAmount: number;
  notes?: string;
  items: OnlineOrderItem[];
  createdAt: string;
}

interface CustomerOrderHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReorderComplete: () => void;
  formatRupiah: (val: number) => string;
}

const STATUS_META: Record<string, { label: string; badgeClass: string }> = {
  PENDING: {
    label: 'Menunggu Konfirmasi',
    badgeClass: 'bg-muted text-foreground border-border',
  },
  PROCESSING: {
    label: 'Sedang Diproses',
    badgeClass: 'bg-muted text-foreground border-border',
  },
  READY: {
    label: 'Siap Diambil / Dikirim',
    badgeClass: 'bg-muted text-foreground border-border',
  },
  COMPLETED: {
    label: 'Selesai',
    badgeClass: 'bg-muted text-foreground border-border',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    badgeClass: 'bg-destructive text-destructive-foreground border-destructive/40',
  },
};

export function CustomerOrderHistoryModal({
  isOpen,
  onClose,
  onReorderComplete,
  formatRupiah,
}: CustomerOrderHistoryModalProps) {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [reorderLoadingId, setReorderLoadingId] = useState<string | null>(null);
  const [reorderWarnings, setReorderWarnings] = useState<string[]>([]);
  const [reorderSuccessMsg, setReorderSuccessMsg] = useState<string | null>(null);

  const loadMine = async () => {
    setLoading(true); setFetchError(null); setSearched(true);
    try {
      const res = await fetch('/api/online-orders/my', { credentials: 'include' });
      if (!res.ok) { setOrders([]); setFetchError('Silakan login sebagai pelanggan untuk melihat riwayat pesanan Anda.'); return; }
      const mine = await res.json();
      setOrders(Array.isArray(mine) ? mine : []);
    } catch { setOrders([]); setFetchError('Gagal memuat riwayat pesanan.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (isOpen) { setReorderWarnings([]); setReorderSuccessMsg(null); loadMine(); } }, [isOpen]);

  const handleReorder = async (order: CustomerOrder) => {
    setReorderLoadingId(order.id);
    setReorderWarnings([]);
    setReorderSuccessMsg(null);
    try {
      const res = await fetch(`/api/online-orders/${order.id}/reorder`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        setReorderWarnings([data.error || 'Gagal memvalidasi ulang pesanan.']);
        return;
      }

      const availableItems = (data.items || []).filter((it: any) => !it.outOfStock && it.adjustedQty > 0);
      if (availableItems.length === 0) {
        setReorderWarnings(
          data.warnings?.length
            ? data.warnings
            : ['Seluruh produk dalam pesanan ini sedang habis stoknya.']
        );
        return;
      }

      cartStore.clearCart();
      for (const it of availableItems) {
        for (let i = 0; i < it.adjustedQty; i++) {
          cartStore.addItem({
            id: it.productId,
            name: it.productName,
            sellingPrice: it.currentUnitPrice,
            unit: it.unit || 'PCS',
            stock: it.availableQty,
            image: it.image || '',
            outletId: it.outletId,
            outletName: it.outletName,
          });
        }
      }

      playBeep(1300, 0.1);
      if (data.warnings?.length) {
        setReorderWarnings(data.warnings);
        setReorderSuccessMsg(`${availableItems.length} produk berhasil dimasukkan ke keranjang dengan penyesuaian stok/harga.`);
      } else {
        onClose();
        onReorderComplete();
      }
    } catch {
      setReorderWarnings(['Terjadi kesalahan jaringan saat memvalidasi stok ulang.']);
    } finally {
      setReorderLoadingId(null);
    }
  };

  const buildWhatsAppFollowUp = (order: CustomerOrder) => {
    if (order.whatsappUrl) return order.whatsappUrl;
    const storePhone =
      order.officialWhatsapp || (order.outletId === 'toko-1' ? '6281122334401' : '6281122334402');
    const outletName = order.outletId === 'toko-1' ? 'Toko 1 (Pusat & Gudang)' : 'Toko 2 (Cabang Satelit)';
    const statusLabel = STATUS_META[order.status]?.label || order.status;
    const msg =
      `Halo Admin ${outletName}, saya ingin menanyakan status pesanan saya:\n\n` +
      `No. Pesanan: *${order.orderNumber || order.id}*\n` +
      `Nama: ${order.customerName}\n` +
      `Status Terakhir: *${statusLabel}*\n` +
      `Total: *${formatRupiah(order.totalAmount)}*\n\n` +
      `Terima kasih.`;
    return `https://wa.me/${storePhone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <AppDialog open={isOpen} onClose={onClose} title="Riwayat Pesanan Saya">

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-lg max-h-[85vh] bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
                  <ClipboardList className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    Lacak &amp; Riwayat Pesanan Saya
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Cek status pesanan, chat WhatsApp toko, atau pesan ulang 1-klik
                  </p>
                </div>
              </div>
              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={onClose}
                aria-label="Tutup riwayat pesanan"
                className="size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {/* Reorder Warnings / Feedback */}
              {reorderWarnings.length > 0 && (
                <div className="p-3 rounded-xl bg-muted border border-border space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <AlertTriangle className="size-3.5 shrink-0" />
                    <span>Catatan Validasi Ulang Stok &amp; Harga:</span>
                  </div>
                  <ul className="list-disc pl-5 text-xs text-foreground space-y-0.5">
                    {reorderWarnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                  {reorderSuccessMsg && (
                    <div className="pt-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                        <CheckCircle2 className="size-3.5" />
                        {reorderSuccessMsg}
                      </span>
                      <Button variant="unstyled" size="unstyled"
                        type="button"
                        onClick={() => {
                          onClose();
                          onReorderComplete();
                        }}
                        className="px-3 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer shrink-0"
                      >
                        Buka Keranjang
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {!searched ? (
                <div className="py-10 text-center space-y-2">
                  <Clock className="size-8 text-muted-foreground mx-auto" />
                  <p className="text-xs font-semibold text-muted-foreground">
                    Memuat pesanan akun Anda
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Riwayat hanya menampilkan pesanan milik akun yang login
                  </p>
                </div>
              ) : loading ? (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  Memuat riwayat pesanan...
                </div>
              ) : fetchError ? (
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/40 text-center space-y-2.5">
                  <AlertTriangle className="size-6 text-destructive mx-auto" />
                  <p className="text-xs font-semibold text-destructive">{fetchError}</p>
                  <Button variant="unstyled" size="unstyled"
                    type="button"
                    onClick={loadMine}
                    className="px-3.5 py-1.5 rounded-xl bg-destructive hover:bg-destructive text-primary-foreground text-xs font-bold cursor-pointer"
                  >
                    Coba Lagi
                  </Button>
                </div>
              ) : orders.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <Package className="size-8 text-muted-foreground mx-auto" />
                  <p className="text-xs font-semibold text-muted-foreground">
                    Belum ada pesanan pada akun ini
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Pesanan baru akan muncul di sini setelah checkout.
                  </p>
                </div>
              ) : (
                orders.map((order) => {
                  const meta = STATUS_META[order.status] || STATUS_META.PENDING;
                  const outletLabel =
                    order.outletId === 'toko-1' ? 'Toko 1 (Pusat & Gudang)' : 'Toko 2 (Cabang Satelit)';
                  return (
                    <div
                      key={order.id}
                      className="p-3.5 rounded-2xl border border-border bg-card/80 space-y-2.5 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-extrabold text-foreground">
                              {order.orderNumber || order.id}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${meta.badgeClass}`}>
                              {meta.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                            <span className="inline-flex items-center gap-1">
                              <Store className="size-3" />
                              {outletLabel}
                            </span>
                            <span>&bull;</span>
                            <span className="inline-flex items-center gap-1">
                              <Truck className="size-3" />
                              {order.fulfillmentType === 'DELIVERY' ? 'Kirim Kurir' : 'Ambil di Toko'}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {new Date(order.createdAt).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      {/* Items */}
                      <div className="bg-muted rounded-xl p-2.5 space-y-1">
                        {order.items.map((it, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs">
                            <span className="text-foreground truncate pr-2">
                              {it.qty}x {it.productName}
                            </span>
                            <span className="font-mono font-semibold text-foreground shrink-0">
                              {formatRupiah(it.subtotal)}
                            </span>
                          </div>
                        ))}
                        <div className="pt-1.5 mt-1 border-t border-border flex items-center justify-between text-xs font-bold">
                          <span className="text-muted-foreground">Total Bayar</span>
                          <span className="font-mono text-foreground">
                            {formatRupiah(order.totalAmount)}
                          </span>
                        </div>
                      </div>

                      {/* Actions: Chat Ulang & Re-Order */}
                      <div className="flex items-center gap-2 pt-0.5">
                        <a
                          href={buildWhatsAppFollowUp(order)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-2 px-3 rounded-xl border border-border bg-primary hover:bg-muted text-foreground text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <MessageCircle className="size-3.5" />
                          <span>Chat Ulang WA</span>
                        </a>
                        <Button variant="unstyled" size="unstyled"
                          type="button"
                          onClick={() => handleReorder(order)}
                          disabled={reorderLoadingId === order.id}
                          className="flex-1 py-2 px-3 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <RotateCcw className="size-3.5" />
                          <span>{reorderLoadingId === order.id ? 'Validasi...' : 'Pesan Lagi'}</span>
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </AppDialog>
  );
}
