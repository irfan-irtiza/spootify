import React from 'react';
import { Music } from 'lucide-react';
import { Playlist } from '../types/music';
import {
  getTrackCover,
  handleImageFallback,
  isKnownBrokenCoverUrl,
  generateFallbackCoverSvg,
} from '../utils/player-logic';

interface PlaylistCoverProps {
  playlist: Pick<Playlist, 'id' | 'name' | 'coverUrl' | 'tracks' | 'isCurated' | 'accentColor'>;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}

/**
 * Renders a crisp, verified cover for every playlist:
 * - Curated / artist / custom-uploaded playlists display their official high-res cover with live auto-healing.
 * - User playlists without a custom cover automatically display an authentic Spotify-style 2x2 4-track mosaic!
 * - Single-track or empty playlists gracefully display the track artwork or bespoke vinyl gradient (never blank/broken).
 */
export const PlaylistCover: React.FC<PlaylistCoverProps> = React.memo(
  ({ playlist, className = 'w-full h-full', imgClassName = 'w-full h-full object-cover', eager = false }) => {
    const rawCover = (playlist?.coverUrl || '').trim();
    const hasExplicitCover =
      Boolean(rawCover) &&
      !isKnownBrokenCoverUrl(rawCover) &&
      (rawCover.startsWith('http') || rawCover.startsWith('data:image/'));

    // For user-created playlists without a bespoke image, build a genuine 2x2 album art mosaic if 4+ distinct covers exist
    const mosaicCovers = React.useMemo(() => {
      if (playlist?.isCurated) return [];
      const tracks = Array.isArray(playlist?.tracks) ? playlist.tracks : [];
      if (tracks.length < 4) return [];
      const distinct: string[] = [];
      const seen = new Set<string>();
      for (const t of tracks) {
        const c = getTrackCover(t);
        if (c && !c.startsWith('data:image/svg') && !seen.has(c)) {
          seen.add(c);
          distinct.push(c);
          if (distinct.length === 4) break;
        }
      }
      return distinct.length === 4 ? distinct : [];
    }, [playlist?.isCurated, playlist?.tracks]);

    // Check if user playlist's cover is just a copy of its first track (auto-default), in which case 2x2 mosaic looks way better!
    const firstTrack = playlist?.tracks?.[0];
    const isAutoDefaultCover =
      !playlist?.isCurated &&
      (!hasExplicitCover || (firstTrack?.coverUrl && rawCover === firstTrack.coverUrl));

    if (isAutoDefaultCover && mosaicCovers.length === 4) {
      return (
        <div className={`grid grid-cols-2 grid-rows-2 overflow-hidden bg-zinc-900 ${className}`}>
          {mosaicCovers.map((src, idx) => {
            const t = playlist.tracks[idx];
            return (
              <img
                key={`${playlist.id}-m-${idx}`}
                src={src}
                alt={t?.title || playlist.name}
                data-artist={t?.artist || ''}
                data-title={t?.title || playlist.name}
                loading={eager ? 'eager' : 'lazy'}
                decoding="async"
                onError={handleImageFallback}
                className="w-full h-full object-cover block bg-[#242424] transition-opacity duration-300"
              />
            );
          })}
        </div>
      );
    }

    const resolvedSrc = hasExplicitCover
      ? rawCover
      : firstTrack
      ? getTrackCover(firstTrack)
      : generateFallbackCoverSvg(playlist?.name || 'Playlist', 'Spootify');

    if (!resolvedSrc) {
      return (
        <div
          className={`flex items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 ${className}`}
        >
          <Music className="w-1/3 h-1/3 text-zinc-500" />
        </div>
      );
    }

    return (
      <img
        src={resolvedSrc}
        alt={playlist?.name || 'Playlist'}
        data-artist={firstTrack?.artist || ''}
        data-title={firstTrack?.title || playlist?.name || ''}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={handleImageFallback}
        className={`bg-[#242424] transition-opacity duration-300 ${imgClassName} ${className}`}
      />
    );
  }
);

PlaylistCover.displayName = 'PlaylistCover';
