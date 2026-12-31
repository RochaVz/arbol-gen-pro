import { describe, expect, it } from 'vitest';
import { getPersonPhotoUrl } from '../pages/FamilyPage';

describe('FamilyPage person photographs', () => {
  it('returns the complete photo URL for a person', () => {
    const url = 'blob:http://localhost/family-photo';

    expect(getPersonPhotoUrl({ 'person-1': url }, 'person-1')).toBe(url);
  });

  it('returns undefined when the person has no photograph', () => {
    expect(getPersonPhotoUrl({}, 'person-1')).toBeUndefined();
  });
});
