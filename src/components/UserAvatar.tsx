import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  sizeClass?: string;
  textClass?: string;
  accentColor?: string;
  className?: string;
  showGuestIcon?: boolean;
}

/**
 * Renders the user's profile avatar with `no-referrer` (preventing Google `lh3` 403s inside
 * Android APK WebView) and automatic fallback to a crisp Spotify-style initial badge or guest icon.
 */
export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  sizeClass = 'w-8 h-8',
  textClass = 'text-xs',
  accentColor = '#1ed760',
  className = '',
  showGuestIcon = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const initial = cleanName ? cleanName.charAt(0).toUpperCase() : '';

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${sizeClass} ${className}`}
      style={!cleanSrc || imgFailed ? { backgroundColor: initial ? accentColor : '#282828' } : undefined}
    >
      {cleanSrc && !imgFailed ? (
        <img
          src={cleanSrc}
          alt={cleanName || 'Profile'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover block"
          draggable={false}
        />
      ) : initial || !showGuestIcon ? (
        <span className={`font-black text-black leading-none ${textClass}`}>
          {initial || 'U'}
        </span>
      ) : (
        <User className="w-[52%] h-[52%] text-[#b3b3b3]" />
      )}
    </span>
  );
};
