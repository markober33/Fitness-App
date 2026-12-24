import { useState } from 'react';
import { View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Camera } from 'lucide-react-native';
import { Button } from './ui';

export type ScanProps = { onRead: (code: string) => void; onError: (message: string) => void };

export function Scanner({ onRead, onError }: ScanProps) {
  const [active, show] = useState(false);
  const [permission, ask] = useCameraPermissions();
  async function start() {
    try {
      if (permission?.granted || (await ask()).granted) {
        onError('');
        show(true);
      } else onError('Enable camera access in device settings or type the code.');
    } catch {
      onError('Camera unavailable. Enter the code manually.');
    }
  }
  if (!active) return <Button icon={Camera} label="Scan with camera" onPress={start} />;
  return (
    <>
      <View style={{ height: 230, borderRadius: 16, overflow: 'hidden' }}>
        <CameraView
          style={{ flex: 1 }}
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={(result) => {
            show(false);
            onRead(result.data);
          }}
          onMountError={() => {
            show(false);
            onError('Camera unavailable. Enter the barcode below.');
          }}
        />
      </View>
      <Button label="Stop scanning" variant="soft" onPress={() => show(false)} />
    </>
  );
}
