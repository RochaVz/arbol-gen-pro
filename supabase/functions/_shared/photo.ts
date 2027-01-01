import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { S3Client } from 'npm:@aws-sdk/client-s3@3';

export const MAX_ORIGINAL = 10 * 1024 * 1024;
export const MAX_THUMBNAIL = 512 * 1024;
export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

export function photoKey(treeId: string, photoId: string): string {
  return `trees/${treeId}/photos/${photoId}`;
}

export async function identity(req: Request) {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !serviceKey || !anonKey) throw new Error('Supabase configuration missing');
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const client = createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  return { admin, client, userId: data.user.id };
}

export function r2() {
  const account = Deno.env.get('R2_ACCOUNT_ID');
  const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
  const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
  const bucket = Deno.env.get('R2_BUCKET');
  if (!account || !accessKeyId || !secretAccessKey || !bucket) throw new Error('R2 configuration missing');
  return {
    bucket,
    client: new S3Client({
      region: 'auto',
      endpoint: `https://${account}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    }),
  };
}

export function imageType(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v)) return 'image/png';
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (bytes.length >= 12 && ascii(4, 8) === 'ftyp' && /^(heic|heix|hevc|hevx|mif1|msf1)$/.test(ascii(8, 12))) return 'image/heic';
  return null;
}

export function jpegHasMetadata(bytes: Uint8Array): boolean {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return true;
  let offset = 2;
  let inScan = false;
  let seenJfif = false;
  while (offset < bytes.length) {
    if (inScan && bytes[offset] !== 0xff) { offset++; continue; }
    if (bytes[offset] !== 0xff) return true;
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    if (offset >= bytes.length) return true;
    const marker = bytes[offset++];
    if (inScan && (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7))) continue;
    inScan = false;
    if (marker === 0xd9) return offset !== bytes.length;
    if (marker === 0x00 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || offset + 1 >= bytes.length) return true;
    if ((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe) return true;
    if (marker === 0xe0) {
      if (seenJfif || offset + 15 >= bytes.length || bytes[offset] !== 0 || bytes[offset + 1] !== 16 ||
        ![0x4a, 0x46, 0x49, 0x46, 0].every((value, i) => bytes[offset + 2 + i] === value) ||
        bytes[offset + 14] !== 0 || bytes[offset + 15] !== 0) return true;
      seenJfif = true;
    }
    const size = (bytes[offset] << 8) | bytes[offset + 1];
    if (size < 2 || offset + size > bytes.length) return true;
    offset += size;
    if (marker === 0xda) inScan = true;
  }
  return true;
}

export async function boundedBody(req: Request): Promise<Uint8Array<ArrayBuffer>> {
  const max = MAX_ORIGINAL + MAX_THUMBNAIL + 64 * 1024;
  const length = Number(req.headers.get('content-length'));
  if (Number.isFinite(length) && length > max) throw new Error('file_too_large');
  if (!req.body) throw new Error('missing_body');
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      await reader.cancel();
      throw new Error('file_too_large');
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.length; }
  return body;
}
