// The browser's picker returns a temporary blob URL. Persist bytes in IndexedDB
// so a refresh never leaves a stale URL in the community snapshot.
async function transaction<T>(
  mode: IDBTransactionMode,
  action: (files: IDBObjectStore) => IDBRequest<T>,
) {
  return new Promise<T>((resolve, reject) => {
    const opening = indexedDB.open('formbrio-media', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('files');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      try {
        const tx = db.transaction('files', mode);
        const request = action(tx.objectStore('files'));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}
export async function persistLocalMedia(uri: string, name: string) {
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Cannot read this file. Choose another.');
  const blob = await response.blob();
  await transaction('readwrite', (files) => files.put(blob, name));
}
export async function readLocalMedia(name: string) {
  const blob: unknown = await transaction('readonly', (files) => files.get(name));
  if (!(blob instanceof Blob)) throw new Error('Media no longer on this device.');
  return URL.createObjectURL(blob);
}
export async function removeLocalMedia(name: string) {
  await transaction('readwrite', (files) => files.delete(name));
}
export async function clearLocalMedia() {
  await transaction('readwrite', (files) => files.clear());
}
