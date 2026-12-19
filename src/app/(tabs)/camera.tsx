import { Redirect } from 'expo-router';

import { FIRST_UPLOAD_TARGET } from '@/lib/constants';
import { useWardrobeStore } from '@/stores/wardrobe';

/** Center tab: first-build upload until target, then daily outfit log flow. */
export default function CameraTabRedirect() {
  const uploaded = useWardrobeStore((s) => s.uploadedCount());
  if (uploaded < FIRST_UPLOAD_TARGET) {
    return <Redirect href="/upload/first" />;
  }
  return <Redirect href="/upload/daily" />;
}
