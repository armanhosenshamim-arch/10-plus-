import { ImageOff } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AdminPhotoThumbProps {
  previewUrl: string;
  token: string;
  alt: string;
  className?: string;
}

/**
 * Loads local admin preview files using Bearer token authorization so disabled
 * photos can be inspected by the admin without exposing unauthenticated public URLs.
 */
export function AdminPhotoThumb({ previewUrl, token, alt, className = '' }: AdminPhotoThumbProps) {
  const isRemoteHttps = previewUrl.startsWith('https://');
  const [srcUrl, setSrcUrl] = useState<string | null>(isRemoteHttps ? previewUrl : null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (isRemoteHttps) {
      setSrcUrl(previewUrl);
      setFailed(false);
      return;
    }

    let cancelled = false;
    let createdBlobUrl: string | null = null;
    setFailed(false);

    fetch(previewUrl, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load preview');
        const blob = await res.blob();
        createdBlobUrl = URL.createObjectURL(blob);
        if (!cancelled) {
          setSrcUrl(createdBlobUrl);
        } else {
          URL.revokeObjectURL(createdBlobUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [isRemoteHttps, previewUrl, token]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 ${className}`}
      >
        <ImageOff className="w-5 h-5" />
      </div>
    );
  }

  if (!srcUrl) {
    return <div className={`animate-pulse bg-slate-100 ${className}`} />;
  }

  return (
    <img
      src={srcUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
