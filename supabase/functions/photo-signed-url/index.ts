import { GetObjectCommand } from 'npm:@aws-sdk/client-s3@3';
import { getSignedUrl } from 'npm:@aws-sdk/s3-request-presigner@3';
import { cors, identity, json, photoKey, r2 } from '../_shared/photo.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  try {
    const auth = await identity(req);
    if (!auth) return json({ error: 'unauthorized' }, 401);
    let body: { r2Key?: unknown; variant?: unknown };
    try { body = await req.json(); } catch { return json({ error: 'invalid_request' }, 400); }
    if (typeof body.r2Key !== 'string' || body.r2Key.length > 200) return json({ error: 'invalid_request' }, 400);
    if (body.variant !== undefined && body.variant !== 'thumbnail' && body.variant !== 'original') {
      return json({ error: 'invalid_request' }, 400);
    }
    const { data: photo, error } = await auth.client.from('photos')
      .select('id, tree_id, r2_key').eq('r2_key', body.r2Key).is('deleted_at', null).maybeSingle();
    if (error) return json({ error: 'photo_lookup_failed' }, 500);
    if (!photo || photo.r2_key !== photoKey(photo.tree_id, photo.id)) return json({ error: 'not_found' }, 404);
    const storage = r2();
    const expiresIn = 15 * 60;
    const url = await getSignedUrl(storage.client, new GetObjectCommand({
      Bucket: storage.bucket, Key: `${photo.r2_key}/${body.variant === 'original' ? 'original' : 'thumbnail'}`,
    }), { expiresIn });
    return json({ url, expiresAt: Date.now() + expiresIn * 1000 });
  } catch (error) {
    console.error('[photo-signed-url]', error instanceof Error ? error.name : 'unknown_error');
    return json({ error: 'photo_url_failed' }, 500);
  }
});
