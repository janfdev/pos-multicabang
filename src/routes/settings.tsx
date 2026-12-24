import { createFileRoute } from "@tanstack/react-router";
import { AppSelect } from "@/components/ui/app-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useState, useEffect, useCallback } from "react";
import {
  Users,
  Store,
  Shield,
  Plus,
  CheckCircle2,
  XCircle,
  Edit3,
  MapPin,
  Phone,
  RefreshCw,
  AlertTriangle,
  X,
} from '@/components/icons';
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { authStore } from "@/lib/authStore";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

interface AdminRole {
  id: string;
  code: string;
  name: string;
  description: string;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "WAREHOUSE" | "CASHIER" | "BRANCH_STAFF" | "CUSTOMER";
  roleLabel: string;
  outletId: string | null;
  outletName: string;
  phone?: string | null;
  isActive: boolean;
}

interface AdminOutlet {
  id: string;
  name: string;
  code: string;
  address: string;
  phone?: string | null;
  officialWhatsapp?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  maxDeliveryRadiusKm?: number;
  isPusat?: boolean;
}

const ROLE_BADGE_MAP: Record<string, string> = {
  OWNER: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800",
  WAREHOUSE: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  CASHIER: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  BRANCH_STAFF: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  CUSTOMER: "bg-muted text-foreground bg-card text-foreground border-border",
};

function SettingsPage() {
  const [currentUser, setCurrentUser] = useState(() => authStore.getUser());
  const [activeTab, setActiveTab] = useState<"users" | "outlets" | "categories">("users");
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [outlets, setOutlets] = useState<AdminOutlet[]>([]);
  const [categories, setCategories] = useState<Array<{id:string;name:string;slug:string}>>([]);
  const [newCategory, setNewCategory] = useState("");
  const [editingCategory, setEditingCategory] = useState<{id:string;name:string}|null>(null);
  const [deletingCategoryId, setDeletingCategoryId] = useState<string|null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create User Modal State
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<AdminUser["role"]>("CASHIER");
  const [newOutletId, setNewOutletId] = useState<string>("toko-2");
  const [newPhone, setNewPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Edit Outlet Modal State
  const [editingOutlet, setEditingOutlet] = useState<AdminOutlet | null>(null);
  const [outletAddress, setOutletAddress] = useState("");
  const [outletWhatsapp, setOutletWhatsapp] = useState("");
  const [outletLat, setOutletLat] = useState("");
  const [outletLng, setOutletLng] = useState("");
  const [outletRadius, setOutletRadius] = useState("5");

  useEffect(() => {
    const unsub = authStore.subscribe((u) => setCurrentUser(u));
    return () => unsub();
  }, []);

  const loadData = useCallback(async () => {
    if (!currentUser || currentUser.role !== "OWNER") {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [rRes, uRes, oRes, cRes] = await Promise.all([
        fetch("/api/admin/roles", { credentials: "include" }),
        fetch("/api/admin/users", { credentials: "include" }),
        fetch("/api/admin/outlets", { credentials: "include" }),
        fetch("/api/admin/categories", { credentials: "include" }),
      ]);
      if (!rRes.ok || !uRes.ok || !oRes.ok) {
        throw new Error("Gagal memuat data pengguna dan gerai dari server.");
      }
      const [rData, uData, oData, cData] = await Promise.all([rRes.json(), uRes.json(), oRes.json(), cRes.ok ? cRes.json() : []]);
      setRoles(Array.isArray(rData) ? rData : []);
      setUsers(Array.isArray(uData) ? uData : []);
      setOutlets(Array.isArray(oData) ? oData : []);
      setCategories(Array.isArray(cData) ? cData : []);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat pengaturan.");
    } finally {
      setLoading(false);
    }
  }, [currentUser]);


  const handleCategory = async (method: string, id: string | null, name?: string) => {
    const res = await fetch(id ? `/api/admin/categories/${id}` : "/api/admin/categories", {
      method, credentials: "include", headers: { "Content-Type": "application/json" },
      body: name !== undefined ? JSON.stringify({ name }) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Operasi kategori gagal."); return; }
    setNotice("Kategori tersimpan."); setNewCategory(""); loadData();
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          password: newPassword,
          role: newRole,
          outletId: newRole === "CASHIER" ? newOutletId : undefined,
          phone: newPhone || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah pengguna.");
      setShowCreateUser(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewPhone("");
      setNotice(`Pengguna "${data.user.name}" berhasil ditambahkan.`);
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Gagal menyimpan pengguna.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (target: AdminUser) => {
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui status akun.");
      setNotice(
        `Akun ${data.user.name} sekarang ${data.user.isActive ? "Aktif" : "Dinonaktifkan"}.`
      );
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Gagal memperbarui status akun.");
    }
  };

  const openEditOutlet = (outlet: AdminOutlet) => {
    setEditingOutlet(outlet);
    setOutletAddress(outlet.address || "");
    setOutletWhatsapp(outlet.officialWhatsapp || outlet.phone || "");
    setOutletLat(outlet.latitude != null ? String(outlet.latitude) : "-6.72");
    setOutletLng(outlet.longitude != null ? String(outlet.longitude) : "108.55");
    setOutletRadius(String(outlet.maxDeliveryRadiusKm ?? 5));
  };

  const handleSaveOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOutlet) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/outlets/${editingOutlet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          address: outletAddress,
          officialWhatsapp: outletWhatsapp,
          latitude: Number(outletLat),
          longitude: Number(outletLng),
          maxDeliveryRadiusKm: Number(outletRadius),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui gerai.");
      setEditingOutlet(null);
      setNotice(`Gerai "${data.outlet.name}" berhasil diperbarui.`);
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Gagal memperbarui gerai.");
    } finally {
      setSubmitting(false);
    }
  };

  if (currentUser && currentUser.role !== "OWNER") {
    return (
      <DashboardLayout title="Pengaturan RBAC & Gerai">
        <div className="p-6 max-w-2xl mx-auto">
          <div className="rounded-2xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-6 flex items-start gap-3">
            <AlertTriangle className="size-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Akses Dibatasi untuk Pemilik / Admin
              </h2>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                Hanya peran Pemilik/Admin (OWNER) yang dapat mengelola akun pengguna, peran RBAC, dan koordinat gerai.
              </p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Pengaturan Pengguna & Gerai (RBAC)"
      actions={
        activeTab === "users" ? (
          <button
            type="button"
            onClick={() => setShowCreateUser(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-3.5 py-2 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus size={14} />
            Tambah Pengguna
          </button>
        ) : undefined
      }
    >
      <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
        {notice && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={14} />
              {notice}
            </span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Tutup pemberitahuan" className="cursor-pointer opacity-70 hover:opacity-100 size-7 flex items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs font-semibold text-red-700 dark:text-red-300">
            <span className="flex items-center gap-2">
              <AlertTriangle size={14} />
              {error}
            </span>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1 rounded-lg border border-red-300 dark:border-red-800 px-2.5 py-1 text-xs font-bold hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer"
            >
              <RefreshCw size={12} /> Coba Lagi
            </button>
          </div>
        )}

        {/* Role Overview Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {roles.map((r) => (
            <Card key={r.id} className="rounded-xl p-3 gap-1 shadow-none">
              <div className="flex items-center gap-1.5">
                <Shield size={13} className="text-muted-foreground" />
                <span className="text-xs font-bold text-foreground">{r.name}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{r.description}</p>
            </Card>
          ))}
        </div>

        {/* Sub-navigation Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "users" | "outlets" | "categories")}>
          <TabsList className="rounded-xl">
            <TabsTrigger value="users" className="gap-1.5 rounded-lg text-xs font-semibold cursor-pointer">
              <Users size={14} /> Daftar Pengguna ({users.length})
            </TabsTrigger>
            <TabsTrigger value="outlets" className="gap-1.5 rounded-lg text-xs font-semibold cursor-pointer">
              <Store size={14} /> Gerai &amp; Koordinat ({outlets.length})
            </TabsTrigger>
            <TabsTrigger value="categories" className="gap-1.5 rounded-lg text-xs font-semibold cursor-pointer">
              Kategori Produk ({categories.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {loading ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-xs text-muted-foreground">
            Memuat data pengguna dan konfigurasi gerai...
          </div>
        ) : activeTab === "users" ? (
          <div className="rounded-2xl border border-border bg-card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-xs font-bold uppercase tracking-wider text-muted-foreground bg-background">
                  <th className="py-3 px-4">Nama &amp; Email</th>
                  <th className="py-3 px-4">Peran</th>
                  <th className="py-3 px-4">Penempatan Gerai</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-muted-foreground">
                      Belum ada pengguna terdaftar.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/40">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">{u.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{u.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant="outline"
                          className={`rounded-md text-xs font-bold ${
                            ROLE_BADGE_MAP[u.role] || ROLE_BADGE_MAP.CUSTOMER
                          }`}
                        >
                          {u.role}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-foreground">{u.outletName}</td>
                      <td className="py-3 px-4">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 size={13} /> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                            <XCircle size={13} /> Nonaktif
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Switch
                            size="sm"
                            checked={u.isActive}
                            disabled={u.id === currentUser?.id}
                            onCheckedChange={() => handleToggleActive(u)}
                            aria-label={`Ubah status aktif ${u.name}`}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={u.id === currentUser?.id}
                            onClick={() => handleToggleActive(u)}
                            className="cursor-pointer"
                          >
                            {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : activeTab === "categories" ? (
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newCategory.trim()) handleCategory("POST", null, newCategory.trim()); }}>
              <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Nama kategori baru" aria-label="Nama kategori baru" className="flex-1 rounded-xl border border-border bg-transparent px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
              <Button type="submit" size="sm" className="cursor-pointer">Tambah Kategori</Button>
            </form>
            <ul className="divide-y divide-border">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2 text-xs">
                  <span className="font-semibold text-foreground">{c.name} <span className="text-muted-foreground font-mono">({c.slug})</span></span>
                  <span className="flex gap-2">
                      <Button size="xs" variant="outline" className="cursor-pointer" onClick={() => setEditingCategory({ id: c.id, name: c.name })}>Ubah</Button>
                      <Button size="xs" variant="outline" className="cursor-pointer" onClick={() => setDeletingCategoryId(c.id)}>Hapus</Button>
                    </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {outlets.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                      {o.id} • {o.isPusat ? "PUSAT & GUDANG" : "CABANG"}
                    </span>
                    <h3 className="text-sm font-bold text-foreground mt-0.5">{o.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditOutlet(o)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                  >
                    <Edit3 size={12} /> Ubah
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">{o.address}</p>
                <div className="flex flex-wrap gap-3 pt-1 text-xs text-muted-foreground font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Phone size={12} className="text-emerald-600" /> WA: {o.officialWhatsapp || "-"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} className="text-blue-600" /> {o.latitude ?? "-"}, {o.longitude ?? "-"} (max{" "}
                    {o.maxDeliveryRadiusKm ?? 5} km)
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>


      {/* Dialog Ubah Kategori (shadcn) */}
      <Dialog open={editingCategory !== null} onOpenChange={(open) => { if (!open) setEditingCategory(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Kategori</DialogTitle>
            <DialogDescription>Ganti nama kategori produk.</DialogDescription>
          </DialogHeader>
          <input value={editingCategory?.name ?? ""} onChange={(e) => editingCategory && setEditingCategory({ ...editingCategory, name: e.target.value })} aria-label="Nama kategori" className="w-full rounded-xl border border-border bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          <DialogFooter>
            <Button variant="outline" className="cursor-pointer" onClick={() => setEditingCategory(null)}>Batal</Button>
            <Button className="cursor-pointer" onClick={() => { if (editingCategory?.name.trim()) { handleCategory("PUT", editingCategory.id, editingCategory.name.trim()); setEditingCategory(null); } }}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Hapus Kategori (shadcn) */}
      <Dialog open={deletingCategoryId !== null} onOpenChange={(open) => { if (!open) setDeletingCategoryId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Kategori?</DialogTitle>
            <DialogDescription>Kategori akan dihapus dari daftar master. Produk yang sudah memakai kategori ini tidak ikut terhapus.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="cursor-pointer" onClick={() => setDeletingCategoryId(null)}>Batal</Button>
            <Button variant="destructive" className="cursor-pointer" onClick={() => { if (deletingCategoryId) { handleCategory("DELETE", deletingCategoryId); setDeletingCategoryId(null); } }}>Ya, Hapus</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create User Modal */}
      {showCreateUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-md rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">Tambah Pengguna Baru</h3>
              <button type="button" onClick={() => setShowCreateUser(false)} aria-label="Tutup modal tambah pengguna" className="size-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-foreground">Nama Lengkap</span>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-xl border border-border bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-zinc-900 dark:focus:border-border"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-foreground">Email</span>
                <input
                  required
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full rounded-xl border border-border bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-zinc-900 dark:focus:border-border"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-foreground">Password</span>
                <input
                  required
                  minLength={6}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-zinc-900 dark:focus:border-border"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-foreground">Peran RBAC</span>
                <AppSelect value={newRole} ariaLabel="Peran RBAC" onValueChange={(v) => setNewRole(v as AdminUser["role"])} options={[{value:"OWNER",label:"Pemilik / Admin (OWNER)"},{value:"WAREHOUSE",label:"Gudang Toko 1 (WAREHOUSE)"},{value:"CASHIER",label:"Kasir POS (CASHIER)"},{value:"BRANCH_STAFF",label:"Petugas Toko 2 (BRANCH_STAFF)"},{value:"CUSTOMER",label:"Pelanggan Online (CUSTOMER)"}]} className="w-full rounded-xl" />
              </label>
              {newRole === "CASHIER" && (
                <label className="block space-y-1">
                  <span className="font-semibold text-foreground">Gerai Penempatan Kasir</span>
                  <AppSelect value={newOutletId} ariaLabel="Gerai penempatan kasir" onValueChange={setNewOutletId} options={[{value:"toko-1",label:"Toko 1 (Pusat & Gudang)"},{value:"toko-2",label:"Toko 2 (Cabang Satelit)"}]} className="w-full rounded-xl" />
                </label>
              )}
              <label className="block space-y-1">
                <span className="font-semibold text-foreground">No. WhatsApp / HP (Opsional)</span>
                <input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full rounded-xl border border-border bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateUser(false)}
                className="rounded-xl border border-border px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Menyimpan..." : "Simpan Pengguna"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Outlet Modal */}
      {editingOutlet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveOutlet}
            className="w-full max-w-md rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">
                Ubah Gerai: {editingOutlet.name}
              </h3>
              <button type="button" onClick={() => setEditingOutlet(null)} aria-label="Tutup modal ubah gerai" className="size-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-foreground">Alamat Lengkap</span>
                <input
                  required
                  value={outletAddress}
                  onChange={(e) => setOutletAddress(e.target.value)}
                  className="w-full rounded-xl border border-border bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-foreground">WhatsApp Resmi (format 628...)</span>
                <input
                  required
                  value={outletWhatsapp}
                  onChange={(e) => setOutletWhatsapp(e.target.value)}
                  className="w-full rounded-xl border border-border bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring font-mono"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="font-semibold text-foreground">Latitude</span>
                  <input
                    required
                    type="number"
                    step="any"
                    value={outletLat}
                    onChange={(e) => setOutletLat(e.target.value)}
                    className="w-full rounded-xl border border-border bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-foreground">Longitude</span>
                  <input
                    required
                    type="number"
                    step="any"
                    value={outletLng}
                    onChange={(e) => setOutletLng(e.target.value)}
                    className="w-full rounded-xl border border-border bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring font-mono"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-foreground">Radius Delivery Maksimal (km)</span>
                <input
                  required
                  type="number"
                  step="0.5"
                  min={1}
                  max={50}
                  value={outletRadius}
                  onChange={(e) => setOutletRadius(e.target.value)}
                  className="w-full rounded-xl border border-border bg-transparent px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring font-mono"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOutlet(null)}
                className="rounded-xl border border-border px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Menyimpan..." : "Simpan Gerai"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
