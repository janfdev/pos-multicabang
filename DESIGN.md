# DESIGN.md — Sistem Desain POS Multi-Cabang

Satu sumber kebenaran tampilan. Semua halaman, komponen, dan prompt
Antigravity wajib mengikuti dokumen ini. Bila kode dan dokumen berbeda,
dokumen yang menang — perbaiki kodenya.
Diperbarui 24 Des 2026 atas keputusan Rizqi: hitam–putih saja.

## 1. Warna: hitam–putih saja

- UI hanya **hitam, putih, dan abu netral** (token shadcn: `background`,
  `foreground`, `card`, `muted`, `muted-foreground`, `border`, `primary`,
  `secondary`, `accent`). Light: latar putih teks hitam. Dark: sebaliknya.
  Primary hitam di light, putih di dark.
- **Dilarang** warna dekoratif (emerald, blue, amber, rose, violet, indigo)
  untuk tombol, badge, ikon, teks, border, gradien, dan fokus ring.
- Pengecualian seminimal mungkin:
  1. **Chart** boleh berwarna, palet seri konsisten.
  2. Token `destructive` (merah) hanya error/hapus/gagal. Sukses dan
     peringatan dibedakan ikon + teks + bobot, bukan hijau/kuning.
  3. Gambar produk dan QR apa adanya.
- Status tidak pernah dibedakan warna saja: selalu label teks/ikon.
- Diterapkan 24 Des 2026: seluruh kelas warna dekoratif di luar chart
  dimigrasi ke token netral/destructive (grep = 0 kecuali legenda/seri
  chart). Loading memakai skeleton (`loading-skeletons.tsx`): kartu KPI,
  chart, tabel, daftar, grid produk — bukan teks "Memuat..." atau angka 0.

## 2. Komponen: shadcn + Hairline

- Primitif **shadcn/ui** di `src/components/ui/`; **Hairline UI** di
  `src/components/ui/hairline/` (date-range-picker terpasang).
- **Dialog** shadcn untuk semua modal/konfirmasi. Dilarang modal
  `fixed inset-0` manual, `window.prompt`, `window.confirm`.
- **Select**: `AppSelect`. Dilarang `<select>` native.
- **Tanggal**: Hairline `DateRangePicker` (rentang), shadcn `DatePicker`
  (satu tanggal). Dilarang `input type="date"`.
- Komposisi bukan fork: perluas via `className`/varian.

## 3. Ikon: Iconoir

- Semua ikon **Iconoir** lewat `src/components/icons.ts`.
- Dilarang impor `lucide-react`/`iconoir-react` langsung di komponen.
- 12–14px inline, 16px tombol, 20px+ navigasi; `aria-label` tombol ikon.

## 4. Tipografi & angka

- Satu keluarga font UI; isi 12–14px, teks penting tidak di bawah 12px.
- Rupiah integer format `id-ID`, `font-mono tabular-nums`.
- Kontras WCAG AA: teks ≥4,5:1, UI ≥3:1, light dan dark.

## 5. Layout & struktur

- Package by feature: `src/routes/` tipis, `src/components/<fitur>/`,
  primitif `src/components/ui/`, utilitas `src/lib/`.
  Detail: `docs/STRUKTUR-FOLDER-DAN-UI.md`.
- Radius xl kartu/modal, lg kontrol; border token; bayangan seperlunya.
- Target sentuh ≥40px, fokus keyboard terlihat, 360px tanpa overflow.
- Loading = skeleton, kosong = pesan + aksi, error = alert + coba lagi.

## 6. Checklist sebelum merge UI

- [ ] Tanpa warna dekoratif baru di luar chart/destructive
- [ ] Tanpa `<select>` native, `input type="date"`, modal manual,
      `window.prompt/confirm`
- [ ] Ikon dari `@/components/icons`
- [ ] Light + dark + 360px dicek visual
- [ ] `bun test` + typecheck hijau

<!-- redeploy trigger 2026-12-25: textarea present, local build verified -->

<!-- deploy: inventory session subscribe fix b22e944 -->
