import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AppSelect } from "@/components/ui/app-select";
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  ShoppingBag,
  Trash2,
  AlertCircle,
  Building2,
  Receipt,
  RotateCcw,
  Plus,
  Minus,
  Camera,
  Printer,
  Wallet,
  Store,
  ArrowLeft,
  LayoutDashboard,
  Package,
  QrCode,
  Bell,
} from '@/components/icons';
import { outletStore, OutletId, OUTLET_CONFIG } from '@/lib/outletStore';
import { authStore, UserProfile } from '@/lib/authStore';
import { playBeep } from '@/lib/audio';
import { shiftStore, ShiftSession } from '@/lib/shiftStore';
import { useOnlineOrderAlerts } from '@/lib/useOnlineOrderAlerts';
import { ThermalReceiptModal, ThermalReceiptData } from '@/components/pos/ThermalReceiptModal';
import { ShiftModal } from '@/components/pos/ShiftModal';
import { BarcodeScannerModal } from '@/components/pos/BarcodeScannerModal';
import { MidtransQrisModal } from '@/components/pos/MidtransQrisModal';
import { PosReturnModal } from '@/components/pos/PosReturnModal';
import { FALLBACK_PRODUCT_IMAGES, INITIAL_SEMBAKO_PRODUCTS } from '@/routes/shop';
import { ThemeSwitch } from '@/components/ui/theme-switch';

export const Route = createFileRoute('/pos')({
  component: PosPage,
});

const font = {
  fontFamily: "var(--font-geist-sans), Geist, Inter, system-ui, sans-serif",
} as const;

interface CartItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
  maxStock: number;
  image?: string;
  unitName?: string;
  allowDecimal?: boolean;
  units?: Array<{ id?: string; unitName: string; conversionToBase: number; sellingPrice: number }>;
}

function PosPage() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(authStore.getUser());
  const [sessionChecked, setSessionChecked] = useState<boolean>(() => authStore.isSessionChecked());
  const [activeOutlet, setActiveOutlet] = useState<OutletId>(() => {
    const user = authStore.getUser();
    if (user?.outletId === 'toko-1' || user?.outletId === 'toko-2') {
      return user.outletId;
    }
    return outletStore.getOutlet();
  });
  const [products, setProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('Semua');
  const [cart, setCart] = useState<CartItem[]>([]);
  const attemptKeyRef = useRef<string>('');
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [posPaymentMethod, setPosPaymentMethod] = useState<'CASH' | 'QRIS'>('CASH');
  const [midtransModalData, setMidtransModalData] = useState<{
    isOpen: boolean;
    orderId: string | null;
    grossAmount: number;
    expiresAt?: string | null;
    qrString?: string | null;
    mode?: 'live_sandbox' | 'simulation';
    simulationSignature?: string | null;
  } | null>(null);
  const [lastOrder, setLastOrder] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [thermalModalOrder, setThermalModalOrder] = useState<ThermalReceiptData | null>(null);
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [isScannerModalOpen, setIsScannerModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isPullModalOpen, setIsPullModalOpen] = useState(false);
  const [pullableOrders, setPullableOrders] = useState<any[]>([]);
  const [pullLoading, setPullLoading] = useState(false);
  const [pulledOnlineOrder, setPulledOnlineOrder] = useState<{
    id: string;
    orderNumber: string;
    customerName: string;
    deliveryFee: number;
  } | null>(null);
  const [currentShift, setCurrentShift] = useState<ShiftSession | null>(() =>
    shiftStore.getActiveShift(activeOutlet)
  );
  const { pendingCount: pendingOnlineCount } = useOnlineOrderAlerts(activeOutlet);

  useEffect(() => {
    const unsubOutlet = outletStore.subscribe((id) => {
      setActiveOutlet(id);
      setCart([]);
      setLastOrder(null);
      setErrorMessage(null);
      setCurrentShift(shiftStore.getActiveShift(id));
    });
    const unsubAuth = authStore.subscribe((u) => {
      setCurrentUser(u);
      if (u?.outletId === 'toko-1' || u?.outletId === 'toko-2') {
        setActiveOutlet(u.outletId);
        outletStore.setOutlet(u.outletId);
      }
    });
    const unsubSession = authStore.subscribeSessionChecked((checked) => setSessionChecked(checked));
    authStore.initSession();
    return () => {
      unsubOutlet();
      unsubAuth();
      unsubSession();
    };
  }, []);

  useEffect(() => {
    if (sessionChecked && !currentUser) {
      navigate({ to: '/login', replace: true });
    }
  }, [sessionChecked, currentUser, navigate]);

  useEffect(() => {
    // Generate a fresh idempotency key whenever cart contents change
    attemptKeyRef.current =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;
  }, [cart]);

  const loadProducts = useCallback(
    (signal?: AbortSignal) => {
      if (!currentUser) return;
      fetch(`/api/products?outletId=${activeOutlet}&q=${encodeURIComponent(search)}`, { signal })
        .then((res) => res.json())
        .then((data) => {
          if (!signal?.aborted) {
            setProducts(Array.isArray(data) ? data : []);
          }
        })
        .catch((err) => {
          if (err?.name !== 'AbortError') {
            // Keep existing catalog silently on transient failure
          }
        });
    },
    [activeOutlet, search, currentUser]
  );

  useEffect(() => {
    if (!sessionChecked || !currentUser) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loadProducts(controller.signal);
    }, search ? 150 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadProducts, sessionChecked, currentUser, search]);

  const normalizedSearch = search.trim().toLowerCase();
  const categoryCounts = products.reduce<Record<string, number>>((acc, p) => {
    const c = p.category || 'Lainnya';
    acc[c] = (acc[c] || 0) + 1;
    return acc;
  }, {});
  const categoryChips = ['Semua', ...Object.keys(categoryCounts).sort()];
  const visibleProducts = (normalizedSearch
    ? products.filter(
        (p) =>
          p.name?.toLowerCase().includes(normalizedSearch) ||
          p.sku?.toLowerCase().includes(normalizedSearch) ||
          p.barcode?.toLowerCase().includes(normalizedSearch) ||
          p.category?.toLowerCase().includes(normalizedSearch)
      )
    : products
  ).filter((p) => activeCategory === 'Semua' || (p.category || 'Lainnya') === activeCategory);

  const addToCart = useCallback((prod: any) => {
    const available = prod.stock ?? 0;
    if (available <= 0) {
      setErrorMessage(`Stok "${prod.name}" habis di outlet ini.`);
      return;
    }

    setErrorMessage(null);
    playBeep(1400, 0.06);
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === prod.id);
      if (existing) {
        if (existing.qty >= available) {
          setErrorMessage(`Maksimal ${available} item untuk "${prod.name}" sesuai stok outlet.`);
          return prev;
        }
        return prev.map((item) =>
          item.productId === prod.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          price: prod.sellingPrice,
          qty: 1,
          maxStock: available,
          image: prod.image || FALLBACK_PRODUCT_IMAGES[prod.id],
          unitName: prod.unit,
          allowDecimal: Boolean(prod.allowDecimal),
          units: Array.isArray(prod.units) ? prod.units : [],
        },
      ];
    });
  }, []);

  // Hardware USB Barcode Scanner Gun Listener
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      const now = Date.now();
      if (now - lastKeyTime > 120) {
        buffer = '';
      }
      lastKeyTime = now;

      if (e.key === 'Enter') {
        if (buffer.length >= 3) {
          const matched = products.find(
            (p) =>
              (p.barcode && p.barcode.toLowerCase() === buffer.toLowerCase()) ||
              (p.sku && p.sku.toLowerCase() === buffer.toLowerCase())
          );
          if (matched) {
            addToCart(matched);
          }
        }
        buffer = '';
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [products, addToCart]);

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === id) {
            const newQty = item.qty + delta;
            if (newQty > item.maxStock) {
              setErrorMessage(`Maksimal stok tercapai (${item.maxStock})`);
              return item;
            }
            return { ...item, qty: newQty };
          }
          return item;
        })
        .filter((item) => item.qty > 0)
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== id));
  };

  const openPullModal = async () => {
    setIsPullModalOpen(true);
    setPullLoading(true);
    try {
      const res = await fetch(`/api/pos/pullable-online-orders?outletId=${activeOutlet}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const list = await res.json();
        setPullableOrders(Array.isArray(list) ? list : []);
      }
    } finally {
      setPullLoading(false);
    }
  };

  const handleSelectPullOrder = (ord: any) => {
    const mappedItems: CartItem[] = (ord.items || []).map((it: any) => {
      const matchedProd = products.find((p) => p.id === it.productId);
      return {
        productId: it.productId,
        name: it.productName || matchedProd?.name || it.productId,
        price: matchedProd?.sellingPrice ?? it.unitPrice,
        qty: it.qty,
        maxStock: matchedProd?.stock ?? it.qty + 50,
        image: matchedProd?.image || FALLBACK_PRODUCT_IMAGES[it.productId],
        unitName: it.unitName || matchedProd?.unit,
        allowDecimal: Boolean(matchedProd?.allowDecimal),
        units: Array.isArray(matchedProd?.units) ? matchedProd.units : [],
      };
    });
    setCart(mappedItems);
    setPulledOnlineOrder({
      id: ord.id,
      orderNumber: ord.orderNumber || `#SMB-${ord.id.slice(-6).toUpperCase()}`,
      customerName: ord.customerName || 'Pelanggan Online',
      deliveryFee: ord.deliveryFee || 0,
    });
    setIsPullModalOpen(false);
    setErrorMessage(null);
  };

  const itemsSubtotal = Math.round(cart.reduce((acc, item) => acc + item.price * item.qty, 0));
  const pulledDeliveryFee = pulledOnlineOrder?.deliveryFee || 0;
  const totalAmount = itemsSubtotal + pulledDeliveryFee;
  const change = Math.max(0, cashReceived - totalAmount);
  const currentOutletInfo = OUTLET_CONFIG[activeOutlet];

  const handleQuickCash = (amount: number) => {
    setCashReceived(amount);
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    // Midtrans Sandbox Flow
    if (posPaymentMethod === 'QRIS') {
      try {
        const res = await fetch('/api/pos/midtrans/charge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            outletId: activeOutlet,
            onlineOrderId: pulledOnlineOrder?.id,
            items: cart.map((it) => ({
              productId: it.productId,
              qty: it.qty,
              unitName: it.unitName,
            })),
            cashierName: currentUser?.name || 'Kasir',
          }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setMidtransModalData({
            isOpen: true,
            orderId: data.orderId,
            grossAmount: data.grossAmount,
            expiresAt: data.expiresAt || null,
            qrString: data.qrString || null,
            mode: data.mode || 'simulation',
            simulationSignature: data.simulationSignature || null,
          });
        } else {
          setErrorMessage(data.error || 'Gagal membuat tagihan QRIS Midtrans Sandbox.');
        }
      } catch {
        setErrorMessage('Terjadi gangguan jaringan saat menghubungi gateway Midtrans.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Cash Payment Flow — reuse stable attemptKeyRef across retries of same cart
    if (!attemptKeyRef.current) {
      attemptKeyRef.current =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
    }
    const idempotencyKey = attemptKeyRef.current;
    try {
      const res = await fetch('/api/pos/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          idempotencyKey,
          outletId: activeOutlet,
          onlineOrderId: pulledOnlineOrder?.id,
          items: cart.map((it) => ({
            productId: it.productId,
            qty: it.qty,
            unitName: it.unitName,
          })),
          paymentMethod: 'CASH',
          cashReceived: cashReceived || totalAmount,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        playBeep(1200, 0.12);
        setLastOrder(data.order);
        shiftStore.recordTransaction(activeOutlet, 'CASH', data.order.totalAmount);
        setCurrentShift(shiftStore.getActiveShift(activeOutlet));
        setThermalModalOrder({
          ...data.order,
          outletAddress: currentOutletInfo.address,
          cashierName: currentUser?.name || 'Kasir',
        });
        setCart([]);
        setPulledOnlineOrder(null);
        setCashReceived(0);
        loadProducts();
      } else {
        setErrorMessage(data.error || 'Gagal memproses transaksi.');
      }
    } catch {
      setErrorMessage('Terjadi gangguan jaringan saat memproses transaksi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!sessionChecked || !currentUser) {
    return (
      <div style={font} className="min-h-dvh bg-muted dark:bg-black font-sans flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="size-10 rounded-2xl bg-muted motion-safe:animate-pulse" />
          <p className="text-xs font-semibold text-muted-foreground">
            {sessionChecked ? 'Mengalihkan ke halaman login...' : 'Memverifikasi sesi kasir POS...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={font} className="min-h-screen bg-muted dark:bg-black font-sans p-4 sm:p-6 space-y-4">
      {/* Top Header Bar matching BagUI */}
      <div className="flex items-center justify-between bg-card border border-border rounded-2xl p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="p-2 rounded-xl border border-border hover:bg-muted text-foreground transition-colors cursor-pointer"
            title="Kembali ke Dashboard BagUI"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <img src="/brand-logo.svg" alt="POS Logo" className="size-9 rounded-xl shadow-2xs shrink-0" />
          <div>
            <h1 className="font-extrabold text-base text-foreground tracking-tight flex items-center gap-2">
              <span>Terminal Kasir POS</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-muted text-foreground border border-border">
                Live POS
              </span>
            </h1>
            <p className="text-xs text-muted-foreground">
              Transaksi kasir langsung, cetak struk thermal 58mm/80mm &amp; scan barcode
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <ThemeSwitch compact />
          {/* Live Online Order Alert Pill */}
          <Link
            to="/online-orders"
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all ${
              pendingOnlineCount > 0
                ? 'bg-destructive border-destructive text-white hover:bg-destructive/90'
                : 'bg-card border-border text-muted-foreground hover:bg-muted'
            }`}
            title="Lihat antrean pesanan online masuk di cabang ini"
          >
            <Bell className={`size-3.5 ${pendingOnlineCount > 0 ? 'animate-bounce' : ''}`} />
            <span className="hidden md:inline">Pesanan Online</span>
            {pendingOnlineCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-destructive text-primary-foreground text-xs font-mono font-bold">
                {pendingOnlineCount}
              </span>
            )}
          </Link>

          {/* Riwayat & Retur POS Button (F-13) */}
          <Button variant="unstyled" size="unstyled"
            type="button"
            onClick={() => setIsReturnModalOpen(true)}
            className="px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
            title="Riwayat transaksi POS, cetak ulang struk & retur barang"
          >
            <RotateCcw className="size-3.5" />
            <span className="hidden md:inline">Riwayat &amp; Retur</span>
          </Button>

          {/* Shift Button */}
          <Button variant="unstyled" size="unstyled"
            type="button"
            onClick={() => setIsShiftModalOpen(true)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer ${
              currentShift
                ? 'bg-muted dark:bg-muted border-border dark:border-border text-foreground dark:text-muted-foreground'
                : 'bg-muted border-border text-foreground'
            }`}
          >
            <Wallet className="size-3.5" />
            <span>{currentShift ? `Shift Aktif (${currentShift.totalTransactions} Trx)` : 'Buka Shift Kasir'}</span>
            <span className={`size-2 rounded-full ${currentShift ? 'bg-primary animate-pulse' : 'bg-primary'}`} />
          </Button>

          <Link
            to="/dashboard"
            className="px-3 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center gap-1.5 shadow-2xs"
          >
            <LayoutDashboard className="size-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
        </div>
      </div>

      {/* Outlet Banner */}
      <div
        className={`border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs transition-colors ${
          activeOutlet === 'toko-1'
            ? 'bg-card border-border'
            : 'bg-card border-border'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`size-10 rounded-xl flex items-center justify-center font-bold text-primary-foreground shrink-0 shadow-xs ${
              activeOutlet === 'toko-1' ? 'bg-primary' : 'bg-primary'
            }`}
          >
            {activeOutlet === 'toko-1' ? <Building2 className="size-5" /> : <Store className="size-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-foreground">
                {currentOutletInfo.name}
              </span>
              <span
                className={`text-xs font-mono px-2 py-0.5 rounded-full font-bold ${
                  activeOutlet === 'toko-1'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-primary text-primary-foreground'
                }`}
              >
                {activeOutlet === 'toko-1' ? 'Stok Fisik Gudang Pusat' : 'Stok Fisik Rak Cabang'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
              <span>{currentOutletInfo.address}</span>
              {currentUser && (
                <>
                  <span>&bull;</span>
                  <span className="font-semibold text-foreground">
                    Kasir: {currentUser.name}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Switch Branch Buttons (Owner only; branch staff locked to assigned outlet) */}
          {(!currentUser || currentUser.outletId === 'ALL') ? (
            <>
              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => outletStore.setOutlet('toko-1')}
                className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  activeOutlet === 'toko-1'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground border border-border'
                }`}
              >
                Toko 1 (Gudang)
              </Button>
              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => outletStore.setOutlet('toko-2')}
                className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  activeOutlet === 'toko-2'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground border border-border'
                }`}
              >
                Toko 2 (Cabang)
              </Button>
            </>
          ) : (
            <span className="px-3 py-1 rounded-xl text-xs font-bold bg-card/80 border border-border text-foreground">
              Cabang Terkunci: {activeOutlet === 'toko-1' ? 'Toko 1' : 'Toko 2'}
            </span>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="p-3 bg-destructive/10 dark:bg-destructive/10 border border-destructive/40 dark:border-destructive/40 rounded-xl text-xs flex items-center gap-2 text-destructive dark:text-destructive font-bold">
          <AlertCircle className="size-4 shrink-0 text-destructive dark:text-destructive" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Product Catalog & Search */}
        <div className="lg:col-span-8 space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                placeholder={`Cari stok barang di ${currentOutletInfo.shortName} (beras, minyak, kecap)...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-card border border-border rounded-xl pl-10 pr-4 py-2.5 text-base sm:text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border font-medium shadow-2xs"
              />
            </div>

            <Button variant="unstyled" size="unstyled"
              type="button"
              onClick={() => setIsScannerModalOpen(true)}
              className="px-3.5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer shrink-0"
              title="Pindai barcode via kamera atau scanner gun USB"
            >
              <Camera className="size-4" />
              <span className="hidden sm:inline">Scan Barcode</span>
            </Button>
          </div>

          
          {/* Chip kategori ala CHILI POS */}
          <div className="flex gap-2 overflow-x-auto scrollbar-none pb-0.5" role="tablist" aria-label="Kategori produk">
            {categoryChips.map((c) => {
              const count = c === 'Semua' ? products.length : categoryCounts[c];
              const active = activeCategory === c;
              return (
                <Button variant="unstyled" size="unstyled" key={c} type="button" role="tab" aria-selected={active} onClick={() => setActiveCategory(c)}
                  className={`min-h-11 shrink-0 rounded-2xl border px-4 py-2 text-left cursor-pointer transition-colors ${active ? 'border-2 border-foreground bg-card' : 'border-border bg-card hover:bg-muted'}`}>
                  <span className="block text-xs font-extrabold text-foreground">{c}</span>
                  <span className="block text-xs text-muted-foreground">{count} item</span>
                </Button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {visibleProducts.map((p) => {
              const isOutOfStock = p.stock <= 0;
              const otherBranchStock = activeOutlet === 'toko-2' ? p.t1Stock : p.t2Stock;
              const imgUrl = p.image || FALLBACK_PRODUCT_IMAGES[p.id];
              const inCartQty = cart.find((it) => it.productId === p.id)?.qty || 0;

              return (
                <div
                  key={p.id}
                  onClick={() => !isOutOfStock && addToCart(p)}
                  className={`group p-3 bg-card rounded-2xl flex flex-col justify-between transition-all select-none ${inCartQty > 0 ? 'border-2 border-foreground' : 'border border-border'} ${
                    isOutOfStock
                      ? 'opacity-50 cursor-not-allowed bg-background'
                      : 'hover:border-foreground/30 hover:shadow-sm cursor-pointer active:scale-[0.98]'
                  }`}
                >
                  <div>
                    {/* Product Image Thumbnail */}
                    <div className="relative aspect-4/3 w-full rounded-xl overflow-hidden bg-muted mb-2">
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={p.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <Package className="size-6" />
                        </div>
                      )}
                      {p.category && (
                        <span className="absolute bottom-1.5 left-1.5 text-xs font-semibold px-1.5 py-0.5 rounded-md bg-black/60 text-white backdrop-blur-xs">
                          {p.category}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-muted-foreground font-semibold">{p.sku}</span>
                        <span className="text-muted-foreground">{p.unit}</span>
                      </div>
                      <h3 className="font-bold text-xs text-foreground line-clamp-2 leading-tight">
                        {p.name}
                      </h3>
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-border space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-extrabold text-sm text-foreground tabular-nums">
                        Rp {p.sellingPrice.toLocaleString('id-ID')}
                      </span>
                      {!isOutOfStock && (inCartQty > 0 ? (
                        <span className="inline-flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button variant="unstyled" size="unstyled" type="button" aria-label={`Kurangi ${p.name}`} onClick={() => updateQty(p.id, -1)} className="size-8 rounded-full border border-border bg-card text-foreground font-bold cursor-pointer">−</Button>
                          <b className="tabular-nums text-foreground">{inCartQty}</b>
                          <Button variant="unstyled" size="unstyled" type="button" aria-label={`Tambah ${p.name}`} onClick={() => addToCart(p)} className="size-8 rounded-full bg-primary text-primary-foreground font-bold cursor-pointer">+</Button>
                        </span>
                      ) : (
                        <span className="rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground">Tambah</span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Stok Cabang:</span>
                      <span
                        className={`font-mono font-bold px-1.5 py-0.5 rounded-md ${
                          isOutOfStock
                            ? 'bg-destructive text-destructive dark:text-destructive'
                            : p.isLow
                            ? 'bg-muted text-foreground font-black'
                            : 'bg-muted text-foreground'
                        }`}
                      >
                        {p.stock} {p.unit}
                      </span>
                    </div>

                    {isOutOfStock && (
                      <p className="text-xs text-muted-foreground pt-0.5 italic">
                        Stok di {activeOutlet === 'toko-2' ? 'Toko 1 (Gudang)' : 'Toko 2 (Cabang)'}: {otherBranchStock} {p.unit}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Cart & Checkout Panel */}
        <div className="lg:col-span-4 space-y-3 lg:sticky lg:top-4">
          <div className="p-4 bg-card border border-border rounded-2xl shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <ShoppingBag className="size-4 text-foreground dark:text-muted-foreground" />
                <h3 className="font-bold text-xs text-foreground">
                  Keranjang Kasir ({cart.length} Item)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="unstyled" size="unstyled"
                  type="button"
                  onClick={openPullModal}
                  className="px-2.5 py-1 rounded-lg bg-muted text-foreground border border-border text-xs font-bold hover:bg-accent cursor-pointer"
                >
                  Tarik Pesanan #SMB
                </Button>
                {cart.length > 0 && (
                  <Button variant="unstyled" size="unstyled"
                    type="button"
                    onClick={() => {
                      setCart([]);
                      setPulledOnlineOrder(null);
                    }}
                    className="text-xs text-destructive dark:text-destructive hover:underline cursor-pointer flex items-center gap-1 font-semibold"
                  >
                    <Trash2 className="size-3" />
                    <span>Reset</span>
                  </Button>
                )}
              </div>
            </div>

            {pulledOnlineOrder && (
              <div className="rounded-xl bg-muted dark:bg-muted border border-border dark:border-border px-3 py-2 text-xs flex items-center justify-between">
                <span>
                  Terhubung ke <strong className="font-mono">{pulledOnlineOrder.orderNumber}</strong> ({pulledOnlineOrder.customerName})
                </span>
                <Button variant="unstyled" size="unstyled"
                  type="button"
                  onClick={() => setPulledOnlineOrder(null)}
                  className="text-destructive font-semibold underline cursor-pointer"
                >
                  Lepas
                </Button>
              </div>
            )}

            {/* Cart Items List */}
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground space-y-1">
                  <p>Keranjang masih kosong.</p>
                  <p className="text-xs">Klik produk di sebelah kiri atau scan barcode.</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between text-xs p-2 rounded-xl bg-muted border border-border"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="size-9 rounded-lg object-cover shrink-0 border border-border"
                        />
                      ) : (
                        <div className="size-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                          <Package className="size-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate">{item.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          Rp {item.price.toLocaleString('id-ID')} &times; {item.qty} {item.unitName || ''}
                        </p>
                        {item.units && item.units.length > 0 && (
                          <AppSelect value={item.unitName || ''} ariaLabel="Satuan" onValueChange={(nextUnit) => { const unitDef = item.units?.find((u) => u.unitName === nextUnit); setCart((prev) => prev.map((it) => it.productId === item.productId ? { ...it, unitName: nextUnit, price: unitDef ? unitDef.sellingPrice : it.price } : it)); }} options={(item.units || []).map((u) => ({ value: u.unitName, label: `${u.unitName} (Rp ${u.sellingPrice.toLocaleString('id-ID')})` }))} className="mt-1 h-7 rounded-md px-1.5 text-xs font-mono" />
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button variant="unstyled" size="unstyled"
                        type="button"
                        aria-label={`Kurangi jumlah ${item.name}`}
                        onClick={() => updateQty(item.productId, item.allowDecimal ? -0.25 : -1)}
                        className="size-10 rounded-lg bg-card border border-border flex items-center justify-center hover:bg-muted cursor-pointer font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Minus className="size-3.5" aria-hidden="true" />
                      </Button>
                      <span className="font-mono font-bold text-xs min-w-8 text-center text-foreground tabular-nums">
                        {item.qty}
                      </span>
                      <Button variant="unstyled" size="unstyled"
                        type="button"
                        aria-label={`Tambah jumlah ${item.name}`}
                        onClick={() => updateQty(item.productId, item.allowDecimal ? 0.25 : 1)}
                        className="size-10 rounded-lg bg-card border border-border flex items-center justify-center hover:bg-muted cursor-pointer font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button variant="unstyled" size="unstyled"
                        type="button"
                        aria-label={`Hapus ${item.name} dari keranjang`}
                        onClick={() => removeFromCart(item.productId)}
                        className="size-10 rounded-lg text-destructive dark:text-destructive hover:bg-destructive/10 dark:hover:bg-destructive/10 flex items-center justify-center cursor-pointer ml-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Total Calculation */}
            <div className="pt-2 border-t border-border space-y-1 text-xs">
              <div className="flex justify-between font-bold text-muted-foreground">
                <span>Subtotal:</span>
                <span className="font-mono">Rp {itemsSubtotal.toLocaleString('id-ID')}</span>
              </div>
              {pulledDeliveryFee > 0 && (
                <div className="flex justify-between font-semibold text-muted-foreground">
                  <span>Ongkos Kirim Pesanan Online:</span>
                  <span className="font-mono">Rp {pulledDeliveryFee.toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="flex items-center justify-between rounded-2xl bg-muted px-4 py-3">
                <span className="font-bold text-foreground">Total</span>
                <span className="font-mono font-extrabold text-xl text-foreground tabular-nums">
                  Rp {totalAmount.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Payment Method Switcher */}
            <div className="space-y-1.5 pt-1">
              <Label className="text-xs font-bold text-muted-foreground block">
                Metode Pembayaran Kasir
              </Label>
              <div className="grid grid-cols-2 gap-1.5">
                <Button variant="unstyled" size="unstyled"
                  type="button"
                  onClick={() => setPosPaymentMethod('CASH')}
                  className={`min-h-10 p-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    posPaymentMethod === 'CASH'
                      ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                      : 'bg-card text-foreground border-border'
                  }`}
                >
                  <Wallet className="size-3.5" />
                  <span>Uang Tunai</span>
                </Button>
                <Button variant="unstyled" size="unstyled"
                  type="button"
                  onClick={() => setPosPaymentMethod('QRIS')}
                  className={`min-h-10 p-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    posPaymentMethod === 'QRIS'
                      ? 'bg-primary text-primary-foreground border-border shadow-2xs'
                      : 'bg-card text-foreground border-border'
                  }`}
                >
                  <QrCode className="size-3.5" />
                  <span>QRIS Sandbox</span>
                </Button>
              </div>
            </div>

            {/* Cash Input Section (Only for Cash mode) */}
            {posPaymentMethod === 'CASH' ? (
              <>
                {totalAmount > 0 && (
                  <div className="flex gap-1.5 pt-0.5">
                    <Button variant="unstyled" size="unstyled"
                      type="button"
                      onClick={() => handleQuickCash(totalAmount)}
                      className="px-2 py-0.5 rounded-md bg-muted hover:bg-muted text-xs font-bold text-foreground cursor-pointer"
                    >
                      Uang Pas
                    </Button>
                    {[50000, 100000, 200000].map((amt) => (
                      <Button variant="unstyled" size="unstyled"
                        key={amt}
                        type="button"
                        onClick={() => handleQuickCash(amt)}
                        className="px-2 py-0.5 rounded-md bg-muted hover:bg-muted text-xs font-mono font-bold text-foreground cursor-pointer"
                      >
                        {(amt / 1000)}k
                      </Button>
                    ))}
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-muted-foreground block">
                    Uang Tunai Diterima (Rp)
                  </Label>
                  <Input
                    type="number"
                    value={cashReceived || ''}
                    onChange={(e) => setCashReceived(Number(e.target.value))}
                    placeholder={`Contoh: ${totalAmount}`}
                    className="w-full bg-muted border border-border rounded-xl p-2.5 text-base sm:text-xs text-foreground font-mono font-bold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border"
                  />
                </div>

                {cashReceived > 0 && (
                  <div className="flex justify-between text-xs font-bold p-2.5 rounded-xl bg-muted border border-border text-foreground">
                    <span>Kembalian:</span>
                    <span className="tabular-nums font-black font-mono text-foreground dark:text-muted-foreground">
                      Rp {change.toLocaleString('id-ID')}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="p-3 rounded-xl bg-muted border border-border text-foreground text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <QrCode className="size-3.5" />
                  <span>Midtrans Sandbox Gateway</span>
                </div>
                <p className="text-xs opacity-90">
                  QR dinamis akan dibuat otomatis. Stok baru terpotong saat webhook resmi settlement diterima.
                </p>
              </div>
            )}

            <Button variant="unstyled" size="unstyled"
              type="button"
              disabled={cart.length === 0 || isSubmitting}
              onClick={handleCheckout}
              className="w-full min-h-12 py-3.5 rounded-2xl text-sm bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs shadow-xs disabled:opacity-40 transition-colors cursor-pointer enabled:active:scale-[0.96]"
            >
              {isSubmitting
                ? 'Memproses Transaksi...'
                : `Bayar Rp ${totalAmount.toLocaleString('id-ID')}`}
            </Button>
          </div>

          {/* Struk Digital Ringkas */}
          {lastOrder && (
            <div className="p-4 bg-muted dark:bg-muted border border-border dark:border-border rounded-2xl text-xs space-y-2.5">
              <div className="flex items-center justify-between border-b border-border dark:border-border pb-2">
                <div className="flex items-center gap-1.5 font-black text-foreground dark:text-muted-foreground">
                  <Receipt className="size-4 text-foreground dark:text-muted-foreground" />
                  <span>Struk Digital Kasir</span>
                </div>
                <span className="font-mono text-xs text-foreground dark:text-muted-foreground font-bold">
                  {lastOrder.id}
                </span>
              </div>

              <div className="text-xs text-foreground dark:text-muted-foreground space-y-0.5">
                <p className="font-bold">{lastOrder.outletName}</p>
                <p className="text-xs text-foreground dark:text-muted-foreground font-mono">
                  {new Date(lastOrder.createdAt).toLocaleString('id-ID')}
                </p>
              </div>

              <div className="space-y-1 py-1 text-xs">
                {lastOrder.items.map((it: any) => (
                  <div key={it.productId} className="flex justify-between">
                    <span className="text-foreground font-medium">{it.productName} x{it.qty}</span>
                    <span className="font-mono font-bold text-foreground">
                      Rp {it.subtotal.toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-border dark:border-border pt-1.5 flex justify-between font-black text-xs text-foreground dark:text-muted-foreground">
                <span>Total:</span>
                <span className="font-mono">Rp {lastOrder.totalAmount.toLocaleString('id-ID')}</span>
              </div>

              <div className="flex justify-between text-xs text-foreground dark:text-muted-foreground font-mono">
                <span>
                  {lastOrder.paymentMethod === 'CASH' ? 'Tunai' : 'QRIS Midtrans'}: Rp{' '}
                  {(lastOrder.cashReceived ?? lastOrder.totalAmount).toLocaleString('id-ID')}
                </span>
                <span>Kembali: Rp {(lastOrder.cashChange ?? 0).toLocaleString('id-ID')}</span>
              </div>

              <div className="flex gap-2 pt-1">
                <Button variant="unstyled" size="unstyled"
                  type="button"
                  onClick={() => {
                    setThermalModalOrder({
                      ...lastOrder,
                      outletAddress: currentOutletInfo.address,
                      cashierName: currentUser?.name || 'Kasir',
                    });
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-98"
                >
                  <Printer className="size-3.5" />
                  <span>Cetak Struk Thermal</span>
                </Button>

                <Button variant="unstyled" size="unstyled"
                  type="button"
                  onClick={() => setLastOrder(null)}
                  className="py-2 px-3 rounded-xl bg-primary hover:bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Selesai</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Thermal Receipt Print Modal */}
      <ThermalReceiptModal
        order={thermalModalOrder}
        onClose={() => setThermalModalOrder(null)}
      />

      {/* Cashier Shift Modal */}
      <ShiftModal
        isOpen={isShiftModalOpen}
        outletId={activeOutlet}
        outletName={currentOutletInfo.name}
        cashierName={currentUser?.name || 'Kasir Toko'}
        onClose={() => setIsShiftModalOpen(false)}
        onShiftChanged={(sh) => setCurrentShift(sh)}
      />

      {/* Barcode Scanner Camera Modal */}
      <BarcodeScannerModal
        isOpen={isScannerModalOpen}
        products={products}
        onScanSuccess={(prod) => addToCart(prod)}
        onClose={() => setIsScannerModalOpen(false)}
      />

      {/* Midtrans Sandbox QRIS Digital Payment Modal */}
      <MidtransQrisModal
        isOpen={Boolean(midtransModalData?.isOpen)}
        orderId={midtransModalData?.orderId || null}
        grossAmount={midtransModalData?.grossAmount || 0}
        expiresAt={midtransModalData?.expiresAt || null}
        qrString={midtransModalData?.qrString || null}
        mode={midtransModalData?.mode || 'simulation'}
        simulationSignature={midtransModalData?.simulationSignature || null}
        outletName={currentOutletInfo.name}
        cashierName={currentUser?.name || 'Kasir'}
        onSuccess={(order) => {
          playBeep(1200, 0.12);
          setLastOrder(order);
          shiftStore.recordTransaction(activeOutlet, 'QRIS', order.totalAmount);
          setCurrentShift(shiftStore.getActiveShift(activeOutlet));
          setThermalModalOrder({
            ...order,
            outletAddress: currentOutletInfo.address,
            cashierName: currentUser?.name || 'Kasir',
          });
          setCart([]);
          setPulledOnlineOrder(null);
          setCashReceived(0);
          setMidtransModalData(null);
          loadProducts();
        }}
        onClose={() => {
          setMidtransModalData(null);
          setPosPaymentMethod('CASH');
        }}
      />

      {/* POS Transaction History & Void / Return Modal (F-13) */}
      <PosReturnModal
        isOpen={isReturnModalOpen}
        onClose={() => setIsReturnModalOpen(false)}
        activeOutlet={activeOutlet}
        cashierName={currentUser?.name || 'Kasir Toko'}
        onStockRestored={() => loadProducts()}
        onPrintReceipt={(order) => {
          setIsReturnModalOpen(false);
          setThermalModalOrder({
            ...order,
            cashReceived: order.cashReceived ?? order.totalAmount,
            cashChange: order.cashChange ?? 0,
            outletAddress: currentOutletInfo.address,
            cashierName: currentUser?.name || 'Kasir Toko',
          });
        }}
      />
      {/* Pull Online Order Modal (#SMB) */}
      {isPullModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">
                Tarik Pesanan Online ({OUTLET_CONFIG[activeOutlet].shortName})
              </h3>
              <Button variant="unstyled" size="unstyled"
                type="button"
                onClick={() => setIsPullModalOpen(false)}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Tutup
              </Button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
              {pullLoading ? (
                <p className="py-6 text-center text-muted-foreground">Memuat daftar pesanan...</p>
              ) : pullableOrders.length === 0 ? (
                <p className="py-6 text-center text-muted-foreground">
                  Tidak ada pesanan online aktif yang menunggu pelunasan di gerai ini.
                </p>
              ) : (
                pullableOrders.map((ord) => (
                  <Button variant="unstyled" size="unstyled"
                    key={ord.id}
                    type="button"
                    onClick={() => handleSelectPullOrder(ord)}
                    className="w-full text-left rounded-xl border border-border p-3 hover:border-border transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-foreground dark:text-muted-foreground">
                        {ord.orderNumber || `#SMB-${ord.id.slice(-6).toUpperCase()}`}
                      </span>
                      <span className="font-mono font-bold">
                        Rp {Number(ord.totalAmount).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <p className="font-semibold text-foreground">
                      {ord.customerName} &bull; {ord.fulfillmentType}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(ord.items || []).map((i: any) => `${i.productName} x${i.qty}`).join(', ')}
                    </p>
                  </Button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
