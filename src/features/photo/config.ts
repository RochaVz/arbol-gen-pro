export function sharedPhotosEnabled(): boolean {
  return import.meta.env.VITE_SHARED_PHOTOS_ENABLED === 'true';
}
