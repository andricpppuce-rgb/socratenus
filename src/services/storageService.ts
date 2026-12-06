import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { storage } from '../firebase';

export interface UploadedCloudFile {
  storagePath: string;
  downloadUrl: string;
  fileName: string;
  fileSizeBytes: number;
  fileSizeLabel: string;
  mimeType: string;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file';
}

export function uploadDocumentToCloud(
  userId: string,
  docId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedCloudFile> {
  return new Promise((resolve, reject) => {
    const safeName = sanitizeFileName(file.name);
    const storagePath = `users/${userId}/documents/${docId}/${safeName}`;
    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          resolve({
            storagePath,
            downloadUrl,
            fileName: file.name,
            fileSizeBytes: file.size,
            fileSizeLabel: formatBytes(file.size),
            mimeType: file.type || 'application/octet-stream',
          });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function uploadMediaDataUrlToCloud(
  userId: string,
  kind: 'avatar' | 'cover',
  dataUrl: string
): Promise<{ downloadUrl: string; storagePath: string; bytes: number }> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const storagePath = `users/${userId}/media/${kind}-${Date.now()}.jpg`;
  const storageRef = ref(storage, storagePath);
  const task = uploadBytesResumable(storageRef, blob, {
    contentType: blob.type || 'image/jpeg',
  });
  await new Promise<void>((resolve, reject) => {
    task.on('state_changed', undefined, reject, () => resolve());
  });
  const downloadUrl = await getDownloadURL(task.snapshot.ref);
  return {
    downloadUrl,
    storagePath,
    bytes: blob.size,
  };
}

export async function deleteCloudFile(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    // Ignore already-deleted objects
    console.warn('Cloud file cleanup skipped:', err);
  }
}
