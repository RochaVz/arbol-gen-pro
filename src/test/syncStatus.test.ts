import { describe, expect, it } from 'vitest';
import { describeSyncStatus } from '../shared/hooks/useSyncStatus';

const counts = {
  pending: 0,
  inFlight: 0,
  failed: 0,
  blocked: 0,
  confirmed: 0,
  total: 0,
};

describe('friendly sync status', () => {
  it('does not claim synchronization succeeded while offline', () => {
    const status = describeSyncStatus(
      'offline',
      { ...counts, pending: 2, total: 2 },
      false,
    );
    expect(status.label).toBe('Guardado en este equipo');
    expect(status.detail).toContain('esperan');
  });

  it('reports pending, conflict and failure states separately', () => {
    expect(describeSyncStatus('pending', { ...counts, pending: 3, total: 3 }, true).label)
      .toContain('esperando');
    expect(describeSyncStatus('conflict', { ...counts, blocked: 1, total: 1 }, true).tone)
      .toBe('warning');
    expect(describeSyncStatus('error', { ...counts, failed: 1, total: 1 }, true).label)
      .toBe('No se pudo sincronizar');
  });

  it('confirms success only when there are no pending, failed or blocked operations', () => {
    expect(describeSyncStatus('synced', counts, true).tone).toBe('success');
  });

  it('explains when a relationship was held back for data integrity', () => {
    const status = describeSyncStatus(
      'error',
      { ...counts, failed: 1, invalidRelationships: 1, total: 1 },
      true,
    );
    expect(status.detail).toContain('Corrige el vínculo');
  });
});
