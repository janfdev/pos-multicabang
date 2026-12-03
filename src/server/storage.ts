import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'node:crypto';

const rawEndpoint =
  process.env.ENDPOINT_URL ||
  process.env.S3_ENDPOINT ||
  process.env.DAHONO_S3_ENDPOINT ||
  'https://s3.dahono.com/bkt-2a45ca39de27ab13';

function parseS3Endpoint(input: string) {
  try {
    const parsed = new URL(input);
    const baseEndpoint = `${parsed.protocol}//${parsed.host}`;
    const bucketFromPath = parsed.pathname.replace(/^\/+|\/+$/g, '');
    return { baseEndpoint, bucketFromPath };
  } catch {
    return { baseEndpoint: 'https://s3.dahono.com', bucketFromPath: '' };
  }
}

const { baseEndpoint, bucketFromPath } = parseS3Endpoint(rawEndpoint);

export const S3_ENDPOINT = baseEndpoint;
export const S3_BUCKET =
  process.env.S3_BUCKET ||
  process.env.DAHONO_S3_BUCKET ||
  bucketFromPath ||
  'bkt-2a45ca39de27ab13';
export const S3_REGION =
  process.env.S3_REGION || process.env.DAHONO_S3_REGION || 'us-east-1';

export const PRODUCT_IMAGE_PREFIX = 'pos-multicabang/products';

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

function getCredentials() {
  const accessKeyId =
    process.env.ACCESS_KEY ||
    process.env.S3_ACCESS_KEY_ID ||
    process.env.DAHONO_S3_ACCESS_KEY ||
    '';
  const secretAccessKey =
    process.env.SECRET_KEY ||
    process.env.S3_SECRET_ACCESS_KEY ||
    process.env.DAHONO_S3_SECRET_KEY ||
    '';
  return { accessKeyId, secretAccessKey };
}

export function isS3Configured(): boolean {
  const { accessKeyId, secretAccessKey } = getCredentials();
  return Boolean(accessKeyId.trim() && secretAccessKey.trim() && S3_BUCKET);
}

let cachedClient: S3Client | null = null;

export function getS3Client(): S3Client {
  if (cachedClient) return cachedClient;
  const credentials = getCredentials();
  cachedClient = new S3Client({
    endpoint: S3_ENDPOINT,
    region: S3_REGION,
    credentials,
    forcePathStyle: true,
  });
  return cachedClient;
}

export function validateProductImageFile(
  contentType: string,
  sizeBytes: number
): { valid: true; ext: string } | { valid: false; error: string } {
  const normalizedType = contentType.toLowerCase().split(';')[0].trim();
  const ext = ALLOWED_IMAGE_TYPES[normalizedType];
  if (!ext) {
    return {
      valid: false,
      error: 'Format gambar tidak didukung. Gunakan JPG, PNG, WebP, atau GIF.',
    };
  }
  if (sizeBytes <= 0) {
    return { valid: false, error: 'File gambar kosong.' };
  }
  if (sizeBytes > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Ukuran gambar maksimal 5 MB.',
    };
  }
  return { valid: true, ext };
}

export function buildProductImageKey(filenameOrId: string, ext: string): string {
  const safeBase = filenameOrId
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'product';
  return `${PRODUCT_IMAGE_PREFIX}/${safeBase}-${randomUUID().slice(0, 8)}.${ext}`;
}

export async function uploadProductImage(
  key: string,
  buffer: Buffer | Uint8Array,
  contentType: string
) {
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );
  return {
    key,
    bucket: S3_BUCKET,
    url: `${S3_ENDPOINT}/${S3_BUCKET}/${key}`,
    proxyUrl: `/api/products/image?key=${encodeURIComponent(key)}`,
  };
}

export async function getProductImageObject(key: string) {
  const client = getS3Client();
  return client.send(
    new GetObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
    })
  );
}

export async function deleteProductImage(key: string) {
  const client = getS3Client();
  return client.send(
    new DeleteObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
    })
  );
}
