import { useEffect, useState } from 'react';
import { Image, Platform, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEvent } from 'expo';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { uploadMedia } from '../cloud/social';
import { Txt, useTheme } from '../ui';
import { persistLocalMedia, readLocalMedia } from './media';

export type Picked = { uri: string; video: boolean; mime: string; extension: string };

export function releaseUrl(uri?: string) {
  if (Platform.OS === 'web' && uri?.startsWith('blob:')) URL.revokeObjectURL(uri);
}

export async function chooseMedia(): Promise<Picked | null> {
  const result = await launchImageLibraryAsync({ mediaTypes: ['images', 'videos'] });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const mime =
    asset.mimeType?.toLowerCase() ?? (asset.type === 'video' ? 'video/mp4' : 'image/jpeg');
  try {
    if (!asset.width || !asset.height) throw new Error('Choose a photo or playable video.');
    if (asset.fileSize && asset.fileSize > 25 * 1024 * 1024)
      throw new Error('Choose a file up to 25 MiB.');
    if (asset.type === 'video' || mime.startsWith('video/')) {
      const extension =
        mime === 'video/quicktime'
          ? 'mov'
          : mime === 'video/mp4'
            ? 'mp4'
            : mime === 'video/webm'
              ? 'webm'
              : null;
      if (!extension) throw new Error('Choose an MP4, MOV or WebM video.');
      return { uri: asset.uri, video: true, mime, extension };
    }
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].includes(mime)) {
      throw new Error('Choose a JPEG, PNG, WebP or HEIC photo.');
    }
    return { uri: asset.uri, video: false, mime, extension: 'jpg' };
  } catch (error) {
    releaseUrl(asset.uri);
    throw error;
  }
}

export async function storeMedia(cloud: boolean, postId: string, picked: Picked) {
  if (cloud) return uploadMedia(picked.uri, picked.mime);
  const name = postId + '.' + picked.extension;
  if (picked.video) {
    await persistLocalMedia(picked.uri, name);
  } else {
    const context = ImageManipulator.manipulate(picked.uri);
    try {
      const ref = await context.renderAsync();
      try {
        const image = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
        try {
          await persistLocalMedia(image.uri, name);
        } finally {
          releaseUrl(image.uri);
        }
      } finally {
        ref.release();
      }
    } finally {
      context.release();
    }
  }
  return name;
}

function Video({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const t = useTheme();
  return status === 'error' ? (
    <Txt color={t.muted}>Unable to play this video. Refresh the feed or check the file format.</Txt>
  ) : (
    <VideoView
      nativeControls
      player={player}
      style={{ width: '100%', height: 220, borderRadius: 13, backgroundColor: '#151718' }}
    />
  );
}

export function MediaView({
  source,
  video,
  local = false,
}: {
  source: string;
  video: boolean;
  local?: boolean;
}) {
  const t = useTheme();
  const [uri, setUri] = useState<string | null>(local ? null : source);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    let blob: string | undefined;
    setFailed(false);
    if (!local) {
      setUri(source);
      return;
    }
    readLocalMedia(source)
      .then((value) => {
        if (live) {
          blob = value;
          setUri(value);
        } else releaseUrl(value);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
      releaseUrl(blob);
    };
  }, [source, local]);
  if (failed)
    return (
      <Txt size={13} color={t.muted}>
        Media unavailable. Refresh the feed to retry.
      </Txt>
    );
  if (!uri) return <Txt color={t.muted}>Loading media…</Txt>;
  return (
    <View style={{ backgroundColor: t.soft, borderRadius: 14, overflow: 'hidden' }}>
      {video ? (
        <Video uri={uri} />
      ) : (
        <Image
          accessibilityLabel="Shared photo"
          source={{ uri }}
          resizeMode="contain"
          style={{ width: '100%', height: 240 }}
          onError={() => setFailed(true)}
        />
      )}
    </View>
  );
}
