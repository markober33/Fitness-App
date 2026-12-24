import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react-native';
import { Button, Txt } from './ui';
import type { ScanProps } from './Scanner';

type Reader = { detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type Detector = new (options: { formats: string[] }) => Reader;
const barcode = (globalThis as typeof globalThis & { BarcodeDetector?: Detector }).BarcodeDetector;

// Use the browser's offline decoder where available. No CDN code or camera
// access is needed to open any screen or look up a number manually.
export function Scanner({ onRead, onError }: ScanProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [active, show] = useState(false);
  const handlers = useRef({ onRead, onError });
  handlers.current = { onRead, onError };
  useEffect(() => {
    const element = video.current;
    if (!active || !element || !barcode) return;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let closed = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    const fail = () => {
      if (closed) return;
      show(false);
      handlers.current.onError('Camera unavailable. Enter the barcode below.');
    };
    const read = async (detector: Reader) => {
      try {
        const results = await detector.detect(element);
        if (closed) return;
        if (results[0]?.rawValue) {
          show(false);
          handlers.current.onRead(results[0].rawValue);
        } else timer = setTimeout(() => void read(detector), 250);
      } catch {
        fail();
      }
    };
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then(async (media) => {
        stream = media;
        if (closed) {
          stop();
          return;
        }
        element.srcObject = stream;
        await element.play();
        if (!closed) void read(new barcode({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }));
      })
      .catch(fail);
    return () => {
      closed = true;
      clearTimeout(timer);
      stop();
      element.srcObject = null;
    };
  }, [active]);
  if (!barcode || !navigator.mediaDevices?.getUserMedia)
    return <Txt>Use the mobile app for camera scanning, or type the barcode here.</Txt>;
  if (!active)
    return (
      <Button
        icon={Camera}
        label="Scan with camera"
        onPress={() => {
          onError('');
          show(true);
        }}
      />
    );
  return (
    <>
      <video
        ref={video}
        muted
        playsInline
        style={{ height: 230, borderRadius: 16, objectFit: 'cover' }}
      />
      <Button variant="soft" label="Stop scanning" onPress={() => show(false)} />
    </>
  );
}
