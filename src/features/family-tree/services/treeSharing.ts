import { db } from '../../../core/db';
import { supabase } from '../../../core/supabase';

export const INVITATION_TOKEN_KEY = 'arbol-gen-pro:pending-invitation';
export const INVITATION_TREE_KEY = 'arbol-gen-pro:joined-invitation-tree';

async function ensureReadyToShare(treeId: string): Promise<void> {
  const [tree, persons, relationships, events, photos, operations] = await Promise.all([
    db.trees.get(treeId),
    db.persons.where('treeId').equals(treeId).toArray(),
    db.relationships.where('treeId').equals(treeId).toArray(),
    db.events.where('treeId').equals(treeId).toArray(),
    db.photos.where('treeId').equals(treeId).toArray(),
    db.syncOutbox.toArray(),
  ]);
  if (!tree || tree.deletedAt) throw new Error('Selecciona un árbol existente.');
  const entities = [tree, ...persons, ...relationships, ...events, ...photos];
  if (entities.some((entity) => entity.localOnly)) {
    throw new Error('Este árbol contiene datos solo locales que no se pueden compartir.');
  }
  const ids = new Set(entities.map((entity) => entity.id));
  if (entities.some((entity) => entity.syncStatus !== 'synced') || operations.some((operation) =>
    operation.status !== 'confirmed' && (ids.has(operation.entityId) || operation.payload?.treeId === treeId)
  )) {
    throw new Error('Sincroniza primero todos los cambios de este árbol y resuelve cualquier error pendiente.');
  }
}

function sharingClient() {
  if (!supabase) throw new Error('La sincronización remota no está configurada.');
  return supabase;
}

export async function createTreeShareLink(treeId: string): Promise<string> {
  const client = sharingClient();
  const { data: session, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (!session.session) throw new Error('Inicia sesión antes de compartir el árbol.');
  await ensureReadyToShare(treeId);
  const { data, error } = await client.rpc('create_tree_share_link', { p_tree_id: treeId });
  if (error) {
    if (error.message.includes('tree_owner_required')) {
      throw new Error('Solo el propietario puede compartir un árbol sincronizado.');
    }
    throw new Error('No se pudo crear el enlace. Comprueba la conexión y la configuración del servidor.');
  }
  if (typeof data !== 'string' || !data) throw new Error('El servidor no devolvió un enlace válido.');
  return `${window.location.origin}/invitar#token=${encodeURIComponent(data)}`;
}

export async function revokeTreeShareLink(treeId: string): Promise<void> {
  const { error } = await sharingClient().rpc('revoke_tree_share_link', { p_tree_id: treeId });
  if (error) {
    if (error.message.includes('tree_owner_required')) throw new Error('Solo el propietario puede revocar el enlace.');
    throw new Error('No se pudo revocar el enlace. Comprueba tu sesión y conexión.');
  }
}

export async function acceptTreeShareLink(token: string): Promise<string> {
  const { data, error } = await sharingClient().rpc('accept_tree_share_link', { p_token: token });
  if (error) {
    if (error.message.includes('invalid_or_revoked_invitation')) throw new Error('La invitación no es válida o fue revocada.');
    if (error.message.includes('membership_inactive_or_read_only')) throw new Error('Tu acceso actual no permite editar este árbol. Contacta al propietario.');
    throw new Error('No se pudo aceptar la invitación. Comprueba tu sesión y conexión.');
  }
  if (typeof data !== 'string' || !data) throw new Error('El servidor no devolvió un árbol válido.');
  return data;
}
