import { Skeleton } from "@/components/ui/skeleton";

/** Skeleton kartu statistik (KPI) — bentuk sama dengan StatsCards. */
export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 px-6 pt-5 sm:grid-cols-2 lg:grid-cols-4"
      aria-busy="true"
      aria-label="Memuat statistik"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-border bg-card p-4.5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-3.5 rounded-full" />
          </div>
          <Skeleton className="mt-3 h-7 w-32" />
          <Skeleton className="mt-2.5 h-5 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton area chart. */
export function ChartSkeleton({ height = 260 }: { height?: number }) {
  return (
    <div className="px-6 pt-5" aria-busy="true" aria-label="Memuat grafik">
      <div className="rounded-2xl border border-border bg-card p-4.5">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="mt-2 h-3 w-72 max-w-full" />
        <Skeleton className="mt-4 w-full" style={{ height }} />
      </div>
    </div>
  );
}

/** Skeleton tabel: header + baris. */
export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4.5" aria-busy="true" aria-label="Memuat tabel">
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={`h-${i}`} className="h-3.5 w-3/4" />
        ))}
        {Array.from({ length: rows * cols }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    </div>
  );
}

/** Skeleton daftar kartu (pesanan, mutasi, pengguna). */
export function ListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat daftar">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-40 max-w-[60%]" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="mt-2.5 h-3.5 w-64 max-w-full" />
          <Skeleton className="mt-2 h-3.5 w-48 max-w-[80%]" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton grid produk (etalase/POS). */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4"
      aria-busy="true"
      aria-label="Memuat produk"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-border bg-card p-3">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="mt-3 h-3.5 w-3/4" />
          <Skeleton className="mt-2 h-3.5 w-1/2" />
          <Skeleton className="mt-3 h-8 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}
