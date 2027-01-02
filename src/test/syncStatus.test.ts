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
  it('does not claim remote synchronization while offline', () => {
    const status = describeSyncStatus(
      'offline',
      { ...counts, pending: 2, total: 2 },
      false,
    );
    expect(status.label).toBe('Guardado en este equipo');
    expect(status.label).toBe('Guardado en este equipo');
    expect(status.detail).toContain('Sin conexión');
  });
});
