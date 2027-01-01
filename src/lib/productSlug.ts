/**
 * URL produk memakai slug nama: /product/kecap-manis-botol-600ml
 * URL lama /product/p-8 tetap bekerja sebagai fallback ID.
 */
export function slugifyProductName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

export function productUrlParam(name: string, _id?: string): string {
  return slugifyProductName(name);
}

/** Cari produk dari parameter URL: slug nama, atau ID lama. */
export function findProductByParam<T extends { id: string; name: string }>(
  products: T[],
  param: string,
): T | null {
  return (
    products.find((p) => slugifyProductName(p.name) === param) ||
    products.find((p) => p.id === param) ||
    null
  );
}
