import React from 'react';
import { Megaphone } from 'lucide-react';

interface AdPlatformIconProps {
  platform?: string;
  fallbackClassName?: string;
  sizeClassName?: string;
}

const MetaGlyph: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => {
  const gradId = React.useId();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Meta Ads"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="2" y1="6" x2="22" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0082FB" />
          <stop offset="55%" stopColor="#0073F0" />
          <stop offset="100%" stopColor="#0064E0" />
        </linearGradient>
      </defs>
      <path
        d="M12 12 C9.8 8.8 8.7 6.5 6.8 6.5 C4.1 6.5 2.2 10.1 2.2 13.5 C2.2 16.0 3.6 17.5 5.5 17.5 C7.7 17.5 9.8 15.2 12 12 C14.2 8.8 15.3 6.5 17.2 6.5 C19.9 6.5 21.8 10.1 21.8 13.5 C21.8 16.0 20.4 17.5 18.5 17.5 C16.3 17.5 14.2 15.2 12 12 Z"
        stroke={`url(#${gradId})`}
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const GoogleAdsGlyph: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-label="Google Ads"
    className={`shrink-0 ${className}`}
  >
    {/* Yellow left ribbon */}
    <path
      d="M3.7 17.6L10.2 5.4C10.9 4.1 12.5 3.6 13.8 4.3C15.1 5 15.6 6.6 14.9 7.9L8.4 20.1C7.7 21.4 6.1 21.9 4.8 21.2C3.5 20.5 3 18.9 3.7 17.6Z"
      fill="#FBBC04"
    />
    {/* Blue right ribbon */}
    <path
      d="M20.3 17.6L13.8 5.4C13.1 4.1 11.5 3.6 10.2 4.3C8.9 5 8.4 6.6 9.1 7.9L15.6 20.1C16.3 21.4 17.9 21.9 19.2 21.2C20.5 20.5 21 18.9 20.3 17.6Z"
      fill="#4285F4"
    />
    {/* Green bottom-left circle */}
    <circle cx="6.2" cy="18.7" r="2.7" fill="#34A853" />
  </svg>
);

const TikTokGlyph: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-label="TikTok Ads"
    className={`shrink-0 ${className}`}
  >
    <path
      d="M15.4 3.5V14.2C15.4 16.5 13.6 18.3 11.3 18.3C9.6 18.3 8.2 17.2 7.8 15.7"
      stroke="#25F4EE"
      strokeWidth="2.2"
      strokeLinecap="round"
      transform="translate(-0.7, -0.5)"
    />
    <path
      d="M15.4 3.5C16.2 5.9 18 7.5 20.4 7.8"
      stroke="#FE2C55"
      strokeWidth="2.2"
      strokeLinecap="round"
      transform="translate(0.6, 0.5)"
    />
    <path
      d="M14.8 3.5V14.4C14.8 16.8 12.9 18.7 10.5 18.7C8.2 18.7 6.3 16.8 6.3 14.5C6.3 12.2 8.2 10.3 10.5 10.3C11 10.3 11.4 10.4 11.8 10.5M14.8 3.5C15.6 5.9 17.4 7.4 19.7 7.7"
      stroke="#FFFFFF"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const YouTubeGlyph: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-label="YouTube Ads"
    className={`shrink-0 ${className}`}
  >
    <rect x="2" y="5" width="20" height="14" rx="4" fill="#FF0000" />
    <path d="M10 9L15.8 12L10 15V9Z" fill="#FFFFFF" />
  </svg>
);

const LinkedInGlyph: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-label="LinkedIn Ads"
    className={`shrink-0 ${className}`}
  >
    <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#0A66C2" />
    <circle cx="7.6" cy="8" r="1.3" fill="#FFFFFF" />
    <path
      d="M6.5 10.8H8.7V17.4H6.5V10.8ZM11 10.8H13.1V11.8C13.6 11 14.4 10.5 15.6 10.5C17.4 10.5 18.3 11.7 18.3 13.7V17.4H16.1V14.2C16.1 13.1 15.6 12.5 14.7 12.5C13.7 12.5 13.2 13.2 13.2 14.2V17.4H11V10.8Z"
      fill="#FFFFFF"
    />
  </svg>
);

const PinterestGlyph: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-label="Pinterest Ads"
    className={`shrink-0 ${className}`}
  >
    <circle cx="12" cy="12" r="9.5" fill="#E60023" />
    <path
      d="M12.3 7C9.6 7 8 8.8 8 11C8 12.1 8.5 13.1 9.4 13.5C9.6 13.6 9.7 13.5 9.8 13.3L10 12.4C10 12.3 10 12.2 9.9 12.1C9.6 11.7 9.4 11.2 9.4 10.6C9.4 9.2 10.5 8.2 12.1 8.2C13.6 8.2 14.5 9.1 14.5 10.5C14.5 12.2 13.7 13.5 12.6 13.5C12 13.5 11.6 13 11.7 12.4C11.9 11.7 12.2 10.9 12.2 10.4C12.2 9.9 11.9 9.5 11.4 9.5C10.8 9.5 10.3 10.1 10.3 10.9C10.3 11.4 10.5 11.8 10.5 11.8L9.6 15.5C9.4 16.3 9.5 17.3 9.6 17.5C9.6 17.6 9.7 17.6 9.8 17.5C9.9 17.4 10.6 16.4 10.9 15.4L11.3 13.9C11.6 14.4 12.2 14.7 12.9 14.7C14.9 14.7 16.3 12.9 16.3 10.5C16.3 8.4 14.6 7 12.3 7Z"
      fill="#FFFFFF"
    />
  </svg>
);

const XGlyph: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-label="X Ads"
    className={`shrink-0 ${className}`}
  >
    <path
      d="M4.5 4.5L10.8 12.6L4.3 19.5H6.4L11.7 13.8L16.1 19.5H19.8L13.1 10.9L19.1 4.5H17L12.2 9.7L8.2 4.5H4.5Z"
      fill="#F4F4F5"
    />
  </svg>
);

export const AdPlatformIcon: React.FC<AdPlatformIconProps> = ({
  platform,
  fallbackClassName = 'text-blue-400',
  sizeClassName = 'h-3.5 w-3.5',
}) => {
  const normalized = (platform ?? '').trim().toLowerCase();

  if (!normalized) {
    return <Megaphone className={`shrink-0 ${sizeClassName} ${fallbackClassName}`} />;
  }

  const hasMeta =
    normalized.includes('meta') ||
    normalized.includes('facebook') ||
    normalized.includes('instagram') ||
    /\bfb\b/.test(normalized) ||
    /\big\b/.test(normalized);
  const hasGoogle =
    normalized.includes('google') ||
    normalized.includes('gads') ||
    normalized.includes('adwords');

  if (hasMeta && hasGoogle) {
    return (
      <span className="inline-flex shrink-0 items-center gap-0.5" title={platform}>
        <MetaGlyph className={sizeClassName} />
        <GoogleAdsGlyph className={sizeClassName} />
      </span>
    );
  }

  if (hasMeta) return <MetaGlyph className={sizeClassName} />;
  if (hasGoogle) return <GoogleAdsGlyph className={sizeClassName} />;
  if (normalized.includes('tiktok') || normalized.includes('tik tok')) {
    return <TikTokGlyph className={sizeClassName} />;
  }
  if (normalized.includes('youtube') || /\byt\b/.test(normalized)) {
    return <YouTubeGlyph className={sizeClassName} />;
  }
  if (normalized.includes('linkedin')) {
    return <LinkedInGlyph className={sizeClassName} />;
  }
  if (normalized.includes('pinterest')) {
    return <PinterestGlyph className={sizeClassName} />;
  }
  if (
    normalized.includes('twitter') ||
    normalized === 'x' ||
    normalized.startsWith('x ') ||
    normalized.includes('x ads')
  ) {
    return <XGlyph className={sizeClassName} />;
  }

  return <Megaphone className={`shrink-0 ${sizeClassName} ${fallbackClassName}`} />;
};
