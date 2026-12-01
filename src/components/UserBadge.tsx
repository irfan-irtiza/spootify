import React, { useState } from 'react';
import {
  Code2,
  CheckCircle2,
  Music,
  Sparkles,
  ShieldCheck,
  Award,
} from 'lucide-react';
import { Badge, getBadgeById } from '../data/users/badges';
import { getPrimaryVerifiedBadge, isVerifiedDeveloper } from '../data/users/verified-users';
import { getUserBadges } from '../data/users/users';

interface UserBadgeProps {
  identifier?: string | null;
  badgeId?: string;
  badge?: Badge;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const UserBadge: React.FC<UserBadgeProps> = ({
  identifier,
  badgeId,
  badge: directBadge,
  size = 'sm',
  showLabel = false,
  className = '',
}) => {
  const [showTooltip, setShowTooltip] = useState(false);

  const badge =
    directBadge ||
    (badgeId ? getBadgeById(badgeId) : null) ||
    (identifier ? getPrimaryVerifiedBadge(identifier) : null);

  if (!badge) return null;

  const isDev = badge.category === 'developer' || badge.id === 'verified_developer';
  const isArtist = badge.category === 'creator' || badge.id === 'verified_artist';

  // Dimension presets
  const iconSizes = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  const pillTextSizes = {
    xs: 'text-[9px] px-1.5 py-0.5 gap-1',
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2',
  };

  const renderIcon = () => {
    const s = iconSizes[size];
    if (isDev) {
      return <Code2 className={`${s} stroke-[2.5]`} />;
    }
    if (isArtist) {
      return <Music className={`${s} stroke-[2.5]`} />;
    }
    if (badge.icon === 'sparkles') {
      return <Sparkles className={`${s} stroke-[2.5]`} />;
    }
    return <CheckCircle2 className={`${s} stroke-[2.5]`} />;
  };

  return (
    <div
      className={`relative inline-flex items-center select-none cursor-pointer ${className}`}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      onClick={(e) => {
        e.stopPropagation();
        setShowTooltip((v) => !v);
      }}
      tabIndex={0}
      aria-label={`${badge.name}: ${badge.description}`}
    >
      {showLabel ? (
        <span
          className={`inline-flex items-center font-black uppercase tracking-wider rounded-full shadow-sm transition-transform hover:scale-105 cursor-help ${
            pillTextSizes[size]
          } ${
            isDev
              ? 'bg-[#1ed760] text-black ring-1 ring-white/20'
              : isArtist
              ? 'bg-amber-400 text-black ring-1 ring-amber-300'
              : 'bg-sky-400 text-zinc-950 ring-1 ring-sky-300'
          }`}
          style={{
            boxShadow: `0 0 10px ${badge.glowColor}`,
          }}
        >
          {renderIcon()}
          <span>{badge.shortLabel}</span>
        </span>
      ) : (
        <span
          className={`inline-flex items-center justify-center rounded-full transition-transform hover:scale-110 cursor-help ${
            isDev
              ? 'text-[#1ed760] drop-shadow-[0_0_8px_rgba(30,215,96,0.6)]'
              : isArtist
              ? 'text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]'
              : 'text-sky-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.6)]'
          }`}
          title={`${badge.name} • ${badge.description}`}
        >
          {renderIcon()}
        </span>
      )}

      {/* Floating Tooltip */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-[90] w-56 p-2.5 bg-[#181818] border border-white/10 rounded-xl shadow-2xl pointer-events-none text-left animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-1.5 mb-1">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: badge.color }}
            />
            <p className="text-xs font-bold text-white tracking-tight">
              {badge.name}
            </p>
          </div>
          <p className="text-[11px] text-[#b3b3b3] leading-relaxed">
            {badge.description}
          </p>
          {badge.perks && badge.perks.length > 0 && (
            <div className="mt-2 pt-2 border-t border-white/10">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                Badge Privileges
              </p>
              <ul className="text-[10px] text-zinc-300 space-y-0.5">
                {badge.perks.slice(0, 2).map((perk, i) => (
                  <li key={i} className="flex items-center gap-1">
                    <span className="text-[#1ed760]">•</span>
                    <span className="truncate">{perk}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const UserBadgeList: React.FC<{
  identifier?: string | null;
  size?: 'xs' | 'sm' | 'md';
  showLabels?: boolean;
  className?: string;
}> = ({ identifier, size = 'sm', showLabels = false, className = '' }) => {
  const badges = getUserBadges(identifier);
  if (!badges || badges.length === 0) return null;

  return (
    <div className={`inline-flex items-center gap-1.5 flex-wrap ${className}`}>
      {badges.map((b) => (
        <UserBadge
          key={b.id}
          badge={b}
          size={size}
          showLabel={showLabels}
        />
      ))}
    </div>
  );
};
