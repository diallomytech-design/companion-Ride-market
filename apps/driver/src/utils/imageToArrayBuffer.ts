import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';

// Reads a local image URI (from expo-image-picker) into an ArrayBuffer
// suitable for Supabase Storage upload. Uploading a React Native Blob
// directly (via `fetch(uri).blob()`) is unreliable — see the comment on
// uploadProfilePicture in packages/shared for why this is necessary.
export async function imageToArrayBuffer(uri: string): Promise<ArrayBuffer> {
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  return decode(base64);
}
