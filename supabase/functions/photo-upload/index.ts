import { HeadObjectCommand, PutObjectCommand } from 'npm:@aws-sdk/client-s3@3';
import { boundedBody, cors, identity, imageType, jpegHasMetadata, json, MAX_ORIGINAL, MAX_THUMBNAIL, photoKey, r2 } from '../_shared/photo.ts';

async function digest(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  try {
    const auth = await identity(req);
    if (!auth) return json({ error: 'unauthorized' }, 401);
    let form: FormData;
    try {
      const body = await boundedBody(req);
      form = await new Request(req.url, {
        method: 'POST',
        headers: { 'Content-Type': req.headers.get('Content-Type') ?? '' },
        body,
      }).formData();
    } catch {
      return json({ error: 'invalid_or_oversized_upload' }, 400);
    }
    const photoId = form.get('photoId');
    const original = form.get('original');
    const thumbnail = form.get('thumbnail');
    if (typeof photoId !== 'string' || !/^[0-9a-f-]{36}$/i.test(photoId) ||
      !(original instanceof File) || !(thumbnail instanceof File)) return json({ error: 'invalid_upload' }, 400);

    const { data: photo, error: photoError } = await auth.client.from('photos')
      .select('id, tree_id, mime_type, size_bytes, size, r2_key, deleted_at')
      .eq('id', photoId).is('deleted_at', null).maybeSingle();
    if (photoError) return json({ error: 'photo_lookup_failed' }, 500);
    if (!photo) return json({ error: 'not_found' }, 404);
    const { data: shared, error: sharedError } = await auth.client.rpc('shared_photo_tree_ids').eq('tree_id', photo.tree_id);
    if (sharedError) return json({ error: 'permission_check_failed' }, 500);
    if (!shared?.length) return json({ error: 'shared_tree_write_required' }, 403);

    const key = photoKey(photo.tree_id, photo.id);
    if (photo.r2_key) {
      if (photo.r2_key !== key) return json({ error: 'unsupported_existing_photo' }, 409);
      return json({ r2Key: key });
    }
    if (original.size < 1 || original.size > MAX_ORIGINAL || thumbnail.size < 1 || thumbnail.size > MAX_THUMBNAIL ||
      original.size !== Number(photo.size_bytes ?? photo.size)) return json({ error: 'invalid_size' }, 400);
    const originalBytes = new Uint8Array(await original.arrayBuffer());
    const thumbnailBytes = new Uint8Array(await thumbnail.arrayBuffer());
    const originalType = imageType(originalBytes);
    if (!originalType || originalType !== photo.mime_type ||
      imageType(thumbnailBytes) !== 'image/jpeg' || jpegHasMetadata(thumbnailBytes)) {
      return json({ error: 'invalid_image' }, 400);
    }
    const originalHash = await digest(originalBytes);
    const storage = r2();
    async function putOnce(path: string, bytes: Uint8Array, contentType: string) {
      try {
        await storage.client.send(new PutObjectCommand({
          Bucket: storage.bucket, Key: path, Body: bytes, ContentType: contentType,
          IfNoneMatch: '*', Metadata: { 'original-sha256': originalHash },
        }));
      } catch (error) {
        if (!(error && typeof error === 'object' && '$metadata' in error &&
          (error.$metadata as { httpStatusCode?: number }).httpStatusCode === 412)) throw error;
        const head = await storage.client.send(new HeadObjectCommand({ Bucket: storage.bucket, Key: path }));
        if (head.Metadata?.['original-sha256'] !== originalHash) throw new Error('existing_photo_differs');
      }
    }
    await putOnce(`${key}/original`, originalBytes, originalType);
    await putOnce(`${key}/thumbnail`, thumbnailBytes, 'image/jpeg');
    return json({ r2Key: key });
  } catch (error) {
    console.error('[photo-upload]', error instanceof Error ? error.name : 'unknown_error');
    return json({ error: 'upload_failed' }, 500);
  }
});
