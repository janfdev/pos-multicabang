# Struktur Folder & Konvensi UI

## Prinsip
- Package by feature dulu, layer di dalam fitur (screaming architecture).
- Dependensi mengarah ke dalam: routes → components fitur → components/ui → lib.
- Komponen UI tidak tahu aturan bisnis; fitur tidak mengimpor library ikon langsung.

## Peta folder
- `src/routes/` — halaman TanStack Router, tipis: komposisi + state halaman.
- `src/components/<fitur>/` — komponen fitur: `dashboard/`, `inventory/`, `layout/`, `pos/`, `shop/`.
- `src/components/ui/` — primitif shadcn/ui (button, dialog, select, tabs, ...).
- `src/components/ui/hairline/` — komponen Hairline UI hasil install shadcn CLI.
- `src/components/ui/app-select.tsx` — komposisi Select aplikasi; pengganti `<select>` native.
- `src/components/icons.ts` — lapisan ikon tunggal (Iconoir). Semua impor ikon dari sini.
- `src/lib/` — utilitas murni, store auth, helper tanpa UI.
- `src/server/` — API Hono; `src/db/` — skema, seed, service database.
- `tests/` — test per tiket/fitur, nama mengikuti area yang diuji.

## Konvensi
- Ikon: `import { Search } from "@/components/icons"` — jangan impor iconoir/lucide langsung.
- Select: pakai `AppSelect`, bukan `<select>` native.
- Tanggal: Hairline `DateRangePicker` untuk rentang, shadcn `DatePicker` untuk satu tanggal; jangan `input type="date"`.
- Warna: token semantik (`bg-card`, `text-muted-foreground`), kontras WCAG AA.
- Angka rupiah: integer, `font-mono tabular-nums`.
- Komponen baru: fitur masuk folder fiturnya; primitif generik masuk `components/ui`.
