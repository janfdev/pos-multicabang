export function isSwaggerEnabled(): boolean {
  if (process.env.ENABLE_SWAGGER === 'true') return true;
  if (process.env.ENABLE_SWAGGER === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

export function buildOpenApiSpec(serverUrl: string) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'POS Multi-Cabang & Toko Online Sembako API',
      version: '1.0.0',
      description:
        'REST API terintegrasi untuk Point of Sale (POS), Midtrans Sandbox Payment Gateway, Manajemen Persediaan Multi-Cabang (Toko 1 Pusat & Toko 2 Cabang), Mutasi 3-Tahap, Stock Opname, dan Pemesanan Sembako Online.',
    },
    servers: [
      {
        url: serverUrl,
        description: 'Active API Server',
      },
    ],
    tags: [
      { name: 'Health', description: 'Status kesehatan server' },
      { name: 'Outlets & Products', description: 'Master cabang & katalog produk terisolasi' },
      { name: 'Inventory & Opname', description: 'Monitoring stok menipis & audit stock opname' },
      { name: 'POS & Midtrans', description: 'Transaksi kasir tunai, QRIS Sandbox, dan retur/void' },
      { name: 'Transfers', description: 'Mutasi stok 3-tahap antar-cabang' },
      { name: 'Online Orders', description: 'Toko online, ongkir, notifikasi kasir & re-order' },
      { name: 'Analytics & Reports', description: 'Dashboard KPI & laporan laba rugi' },
    ],
    paths: {
      '/api/health': {
        get: {
          tags: ['Health'],
          summary: 'Health check API',
          responses: { '200': { description: 'Server sehat' } },
        },
      },
      '/api/outlets': {
        get: {
          tags: ['Outlets & Products'],
          summary: 'Daftar seluruh cabang (Toko 1 & Toko 2)',
          responses: { '200': { description: 'Daftar outlet' } },
        },
      },
      '/api/products': {
        get: {
          tags: ['Outlets & Products'],
          summary: 'Katalog produk & stok per outlet',
          parameters: [
            { name: 'outletId', in: 'query', schema: { type: 'string', enum: ['toko-1', 'toko-2'] } },
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Cari nama, SKU, barcode, atau kategori' },
          ],
          responses: { '200': { description: 'Daftar produk beserta stok outlet' } },
        },
      },
      '/api/products/upload-image': {
        post: {
          tags: ['Outlets & Products'],
          summary: 'Upload foto produk ke S3-compatible storage (s3.dahono.com)',
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file'],
                  properties: {
                    file: { type: 'string', format: 'binary' },
                    productId: { type: 'string', example: 'p-1' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Gambar berhasil diunggah ke S3' },
            '400': { description: 'Format/ukuran file tidak valid' },
            '503': { description: 'Kredensial S3 belum dikonfigurasi' },
          },
        },
      },
      '/api/inventory/monitoring': {
        get: {
          tags: ['Inventory & Opname'],
          summary: 'Matriks monitoring stok lintas cabang & alert stok menipis',
          responses: { '200': { description: 'Data monitoring inventaris' } },
        },
      },
      '/api/inventory/stock-opname': {
        post: {
          tags: ['Inventory & Opname'],
          summary: 'Catat hasil hitung fisik (Stock Opname) dengan alasan wajib',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['outletId', 'productId', 'actualStock', 'reason'],
                  properties: {
                    outletId: { type: 'string', example: 'toko-2' },
                    productId: { type: 'string', example: 'p-1' },
                    actualStock: { type: 'integer', example: 10 },
                    reason: { type: 'string', example: 'Penyesuaian hitung fisik bulanan' },
                    adjustedBy: { type: 'string', example: 'Agus Setiawan' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Penyesuaian berhasil dicatat' },
            '400': { description: 'Alasan kosong atau stok tidak valid' },
          },
        },
      },
      '/api/inventory/stock-opname/audit': {
        get: {
          tags: ['Inventory & Opname'],
          summary: 'Riwayat log audit stock opname',
          parameters: [{ name: 'outletId', in: 'query', schema: { type: 'string' } }],
          responses: { '200': { description: 'Daftar log audit opname' } },
        },
      },
      '/api/pos/checkout': {
        post: {
          tags: ['POS & Midtrans'],
          summary: 'Checkout transaksi kasir POS (Tunai) & potong stok atomik',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['outletId', 'items'],
                  properties: {
                    outletId: { type: 'string', example: 'toko-1' },
                    paymentMethod: { type: 'string', example: 'CASH' },
                    cashReceived: { type: 'integer', example: 100000 },
                    items: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          productId: { type: 'string', example: 'p-1' },
                          qty: { type: 'integer', example: 1 },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Transaksi selesai & struk dibuat' },
            '400': { description: 'Stok tidak mencukupi atau keranjang kosong' },
          },
        },
      },
      '/api/pos/orders': {
        get: {
          tags: ['POS & Midtrans'],
          summary: 'Riwayat transaksi kasir POS per cabang',
          parameters: [{ name: 'outletId', in: 'query', schema: { type: 'string' } }],
          responses: { '200': { description: 'Daftar transaksi POS' } },
        },
      },
      '/api/pos/orders/{id}/void': {
        post: {
          tags: ['POS & Midtrans'],
          summary: 'Pembatalan / Retur transaksi POS dengan rollback stok atomik (F-13)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['reason'],
                  properties: {
                    reason: { type: 'string', example: 'Kemasan rusak / salah input kasir' },
                    voidedBy: { type: 'string', example: 'Fajar Ramadhan' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Transaksi diretur & stok dikembalikan' } },
        },
      },
      '/api/pos/midtrans/charge': {
        post: {
          tags: ['POS & Midtrans'],
          summary: 'Buat tagihan QRIS Midtrans Sandbox (status pending, stok belum dipotong)',
          responses: { '200': { description: 'QR string & orderId dibuat' } },
        },
      },
      '/api/pos/midtrans/webhook': {
        post: {
          tags: ['POS & Midtrans'],
          summary: 'Callback webhook Midtrans (idempoten, potong stok saat settlement)',
          responses: { '200': { description: 'Webhook diproses' } },
        },
      },
      '/api/pos/midtrans/status/{orderId}': {
        get: {
          tags: ['POS & Midtrans'],
          summary: 'Cek status pembayaran QRIS Midtrans',
          parameters: [{ name: 'orderId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Status transaksi QRIS' } },
        },
      },
      '/api/transfers': {
        get: {
          tags: ['Transfers'],
          summary: 'Daftar seluruh dokumen mutasi stok antar-cabang',
          responses: { '200': { description: 'Daftar mutasi' } },
        },
      },
      '/api/transfers/request': {
        post: {
          tags: ['Transfers'],
          summary: 'Tahap 1: Pengajuan permintaan mutasi stok',
          responses: { '200': { description: 'Dokumen mutasi REQUESTED dibuat' } },
        },
      },
      '/api/transfers/{id}/dispatch': {
        post: {
          tags: ['Transfers'],
          summary: 'Tahap 2: Pengiriman barang oleh gudang asal (potong stok asal)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Status berubah ke DISPATCHED' } },
        },
      },
      '/api/transfers/{id}/receive': {
        post: {
          tags: ['Transfers'],
          summary: 'Tahap 3: Konfirmasi penerimaan di cabang tujuan (tambah stok tujuan)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Status berubah ke RECEIVED' } },
        },
      },
      '/api/online-orders': {
        get: {
          tags: ['Online Orders'],
          summary: 'Daftar pesanan online (filter cabang, status, atau nomor WhatsApp)',
          parameters: [
            { name: 'outletId', in: 'query', schema: { type: 'string' } },
            { name: 'status', in: 'query', schema: { type: 'string' } },
            { name: 'phone', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Daftar pesanan online' } },
        },
        post: {
          tags: ['Online Orders'],
          summary: 'Buat pesanan online baru (validasi min Rp30rb & ongkir delivery)',
          responses: { '200': { description: 'Pesanan PENDING dibuat' } },
        },
      },
      '/api/online-orders/pending-count': {
        get: {
          tags: ['Online Orders'],
          summary: 'Jumlah antrean pesanan PENDING untuk notifikasi real-time kasir',
          parameters: [{ name: 'outletId', in: 'query', schema: { type: 'string' } }],
          responses: { '200': { description: 'Jumlah & ringkasan pesanan terbaru' } },
        },
      },
      '/api/online-orders/{id}/reorder': {
        get: {
          tags: ['Online Orders'],
          summary: 'Validasi stok & harga terkini untuk fitur 1-klik Pesan Lagi (F-22)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Daftar item tervalidasi beserta peringatan stok' } },
        },
      },
      '/api/online-orders/{id}/status': {
        patch: {
          tags: ['Online Orders'],
          summary: 'Perbarui status pesanan online (potong/rollback stok otomatis)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Status diperbarui' } },
        },
      },
      '/api/analytics/dashboard': {
        get: {
          tags: ['Analytics & Reports'],
          summary: 'KPI real-time gabungan HQ, Toko 1, dan Toko 2',
          responses: { '200': { description: 'Data KPI & tren penjualan' } },
        },
      },
      '/api/analytics/financial-report': {
        get: {
          tags: ['Analytics & Reports'],
          summary: 'Laporan omzet, HPP, laba kotor, dan margin per produk',
          parameters: [{ name: 'outletId', in: 'query', schema: { type: 'string' } }],
          responses: { '200': { description: 'Laporan keuangan lengkap' } },
        },
      },
    },
  };
}

export function renderSwaggerHtml(specUrl = '/api/openapi.json'): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>API Docs — POS Multi-Cabang</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
  <style>
    body { margin: 0; background: #fafafa; }
    .swagger-ui .topbar { display: none; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '${specUrl}',
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [SwaggerUIBundle.presets.apis],
      });
    };
  </script>
</body>
</html>`;
}
