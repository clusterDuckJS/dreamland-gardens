import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeProps {
  value: string;
  size?: number;
  label: string;
}

export function QrCode({ value, size = 148, label }: QrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toString(value, {
      type: 'svg',
      width: size,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#111111',
        light: '#ffffff',
      },
    })
      .then((svg) => {
        if (!active) return;
        const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        setDataUrl(encoded);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        className="qr-frame"
        style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
        role="img"
        aria-label={label}
      >
        <span style={{ fontSize: '0.7rem', color: '#666' }}>QR</span>
      </div>
    );
  }

  return (
    <div className="qr-frame">
      <img src={dataUrl} width={size} height={size} alt={label} />
    </div>
  );
}
