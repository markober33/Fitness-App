import { Platform } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { cloud, getAccount } from './index';
import type { AthleteProfile } from './database';
import { readAttachment, type CommunityAction, type CommunityData } from '../community/types';

const bucket = 'post-media';
const formats = new Map([
  ['video/mp4', 'mp4'],
  ['video/quicktime', 'mov'],
  ['video/webm', 'webm'],
  ['image/jpeg', 'jpg'],
]);
const photos = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

async function publicPhoto(uri: string) {
  // Recreate the image from pixels. Never forward the original photo's EXIF.
  const context = ImageManipulator.manipulate(uri);
  try {
    const image = await context.renderAsync();
    try {
      return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.88 })).uri;
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

export async function uploadMedia(uri: string, mimeType: string): Promise<string> {
  const account = await getAccount();
  if (!account) throw new Error('Sign in to share media.');
  const photo = photos.has(mimeType);
  const contentType = photo ? 'image/jpeg' : mimeType;
  const extension = formats.get(contentType);
  if (!extension) throw new Error('Choose a photo or an MP4, MOV or WebM video.');
  const source = photo ? await publicPhoto(uri) : uri;
  let bytes: ArrayBuffer;
  try {
    bytes =
      Platform.OS === 'web'
        ? await (await fetch(source)).arrayBuffer()
        : await new File(source).arrayBuffer();
  } finally {
    if (photo && Platform.OS === 'web' && source.startsWith('blob:')) URL.revokeObjectURL(source);
  }
  if (!bytes.byteLength || bytes.byteLength > 26214400)
    throw new Error('Choose a file up to 25 MiB.');
  const path = account.id + '/' + randomUUID() + '.' + extension;
  const { error } = await cloud()
    .storage.from(bucket)
    .upload(path, bytes, { contentType, cacheControl: '60', upsert: false });
  if (error) throw new Error('Could not upload the media. Check the file and try again.');
  return path;
}

export async function readCommunity(): Promise<CommunityData> {
  const { data, error } = await cloud().rpc('read_community');
  if (error || !data)
    throw new Error('Could not load the community. Check your connection and try again.');
  const paths = data.posts.flatMap((post) => (post.media ? [post.media] : []));
  const urls = new Map<string, string>();
  if (paths.length) {
    const signed = await cloud().storage.from(bucket).createSignedUrls(paths, 900);
    if (signed.error)
      throw new Error('Could not load shared media. Refresh the community to try again.');
    for (const item of signed.data) {
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
    }
  }
  return {
    ...data,
    posts: data.posts.map((post) => ({
      ...post,
      attachment: readAttachment(post.attachment),
      media: post.media ? (urls.get(post.media) ?? null) : null,
    })),
  };
}

function checked({ error }: { error: { code: string } | null }) {
  if (!error) return;
  switch (error.code) {
    case '42501':
      throw new Error('You no longer have access to this action.');
    case '23505':
      throw new Error('Already saved. Refresh to see the latest changes.');
    case '23503':
    case 'PGRST116':
      throw new Error('This item changed. Refresh and try again.');
    case '23514':
    case '22P02':
      throw new Error('Check the fields and try again.');
    default:
      throw new Error('Could not save this change. Check your connection and try again.');
  }
}

export async function syncAthlete(profile: AthleteProfile): Promise<void> {
  const { id, name, score, city, county, state, country } = profile;
  const region =
    score === null
      ? { city: '', county: '', state: '', country: '' }
      : { city, county, state, country };
  checked(
    await cloud()
      .from('athletes')
      .upsert({ id, name, score, ...region }, { onConflict: 'id' }),
  );
}

export async function writeCommunity(action: CommunityAction): Promise<void> {
  const db = cloud();
  switch (action.type) {
    case 'profile':
      return syncAthlete(action.data);
    case 'post': {
      const { id, author_id, body, audience, group_id, media, video } = action.data;
      const attachment = readAttachment(action.data.attachment);
      if (action.data.attachment && !attachment)
        throw new Error('Check the attachment before sharing.');
      const result = await db
        .from('posts')
        .insert({ id, author_id, body, audience, group_id, attachment, media, video });
      // Storage only allows the uploader to remove unreferenced objects.
      if (result.error && media) await db.storage.from(bucket).remove([media]);
      return checked(result);
    }
    case 'deletePost': {
      const result = await db.from('posts').delete().eq('id', action.id).select('media').single();
      checked(result);
      if (result.data?.media) {
        const { error } = await db.storage.from(bucket).remove([result.data.media]);
        if (error)
          throw new Error(
            'Post deleted. Its private media file could not be removed. Refresh your feed.',
          );
      }
      return;
    }
    case 'friend':
    case 'unfriend': {
      const { sender, recipient, accepted } = action.data;
      const table = db.from('friendships');
      if (action.type === 'friend' && !accepted)
        return checked(await table.insert({ sender, recipient, accepted }));
      const query = action.type === 'friend' ? table.update({ accepted: true }) : table.delete();
      return checked(await query.match({ sender, recipient }).select('sender').single());
    }
    case 'group':
      return checked(await db.from('community_groups').insert(action.data));
    case 'join':
    case 'leave': {
      const { user_id, group_id } = action.data;
      const table = db.from('memberships');
      if (action.type === 'join' && user_id === (await getAccount())?.id) {
        return checked(await table.insert(action.data));
      }
      const query = action.type === 'join' ? table.update({ approved: true }) : table.delete();
      return checked(await query.match({ user_id, group_id }).select('user_id').single());
    }
    case 'like':
      return checked(await db.from('likes').insert(action.data));
    case 'unlike':
      return checked(await db.from('likes').delete().match(action.data).select('post_id').single());
    case 'reply': {
      const { id, author_id, post_id, body } = action.data;
      return checked(await db.from('replies').insert({ id, author_id, post_id, body }));
    }
    case 'message': {
      const { id, sender, recipient, body } = action.data;
      return checked(await db.from('messages').insert({ id, sender, recipient, body }));
    }
    case 'enroll':
      return checked(
        await db.from('enrollments').upsert(action.data, { onConflict: 'user_id,challenge_id' }),
      );
    case 'withdraw': {
      const { user_id, challenge_id } = action.data;
      return checked(
        await db
          .from('enrollments')
          .delete()
          .match({ user_id, challenge_id })
          .select('user_id')
          .single(),
      );
    }
  }
}
