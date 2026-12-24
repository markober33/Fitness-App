// Keep large files out of AsyncStorage. Store only a relative file name in
// the profile so native sandbox paths can move between OS launches.
import { Directory, File, Paths } from 'expo-file-system';

function folder() {
  return new Directory(Paths.document, 'community-media');
}
function mediaFile(name: string) {
  if (!/^[a-zA-Z0-9-]+\.(jpg|mp4|mov|webm)$/.test(name))
    throw new Error('Invalid media reference.');
  return new File(folder(), name);
}
export async function persistLocalMedia(uri: string, name: string) {
  const dir = folder();
  if (!dir.exists) dir.create();
  new File(uri).copy(mediaFile(name));
}
export async function readLocalMedia(name: string) {
  const file = mediaFile(name);
  if (!file.exists) throw new Error('Media no longer on this device.');
  return file.uri;
}
export async function removeLocalMedia(name: string) {
  const file = mediaFile(name);
  if (file.exists) file.delete();
}
export async function clearLocalMedia() {
  const dir = folder();
  if (dir.exists) dir.delete();
}
