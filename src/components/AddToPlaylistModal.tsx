import React, { useState } from 'react';
import {
  X,
  Plus,
  Check,
  Search,
  Music,
  Heart,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { getTrackCover, handleImageFallback } from '../utils/player-logic';
import { PlaylistCover } from './PlaylistCover';
import { SpootifyLogo } from './SpootifyLogo';

export const AddToPlaylistModal: React.FC = () => {
  const {
    isAddToPlaylistModalOpen,
    closeAddToPlaylistModal,
    trackToAddToPlaylist,
    userPlaylists,
    createPlaylist,
    addTrackToPlaylist,
    toggleTrackInPlaylist,
    likedTrackIds,
    toggleLike,
    showToast,
  } = useMusic();

  const [filterQuery, setFilterQuery] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  if (!isAddToPlaylistModalOpen || !trackToAddToPlaylist) return null;

  const isLiked = likedTrackIds.has(trackToAddToPlaylist.id);

  const filteredPlaylists = userPlaylists.filter((pl) => {
    if (!filterQuery.trim()) return true;
    return (pl.name || '').toLowerCase().includes(filterQuery.toLowerCase());
  });

  const handleCreateAndAdd = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalName =
      newPlaylistName.trim() ||
      (trackToAddToPlaylist.title
        ? `${trackToAddToPlaylist.title} Mix`
        : `My Playlist #${userPlaylists.length + 1}`);

    const newPl = createPlaylist({
      name: finalName,
      description: `Created for ${trackToAddToPlaylist.title || 'songs'}`,
      coverUrl: trackToAddToPlaylist.coverUrl || undefined,
    });

    addTrackToPlaylist(newPl.id, trackToAddToPlaylist);
    showToast(`Created and added to "${finalName}"`);
    setIsCreatingNew(false);
    setNewPlaylistName('');
  };

  return (
    <div
      role="dialog"
      aria-label="Add to playlist"
      onClick={closeAddToPlaylistModal}
      className="fixed inset-0 z-[85] bg-black/85 backdrop-blur-md flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden animate-fadeIn cursor-pointer select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] overflow-y-auto overscroll-contain bg-[#181818] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.9)] space-y-4 cursor-default animate-in zoom-in-95 duration-150 text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <SpootifyLogo className="w-7 h-7" />
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              Add to playlist
            </h2>
          </div>
          <button
            onClick={closeAddToPlaylistModal}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Track Pill */}
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] border border-white/5">
          <img
            src={getTrackCover(trackToAddToPlaylist)}
            alt={trackToAddToPlaylist.title}
            data-artist={trackToAddToPlaylist.artist}
            onError={handleImageFallback}
            className="w-11 h-11 rounded-lg object-cover bg-zinc-800 shrink-0 shadow-md"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white truncate">
              {trackToAddToPlaylist.title}
            </p>
            <p className="text-xs text-zinc-400 truncate">
              {trackToAddToPlaylist.artist}
            </p>
          </div>
        </div>

        {/* Create New Playlist Inline Form or Action */}
        {isCreatingNew ? (
          <form
            onSubmit={handleCreateAndAdd}
            className="p-3 rounded-xl bg-white/[0.05] border border-[#1ed760]/40 space-y-2.5 animate-in fade-in duration-150"
          >
            <p className="text-xs font-bold text-[#1ed760] uppercase tracking-wider">
              Name your new playlist
            </p>
            <input
              type="text"
              autoFocus
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder={
                trackToAddToPlaylist.title
                  ? `${trackToAddToPlaylist.title} Mix`
                  : `My Playlist #${userPlaylists.length + 1}`
              }
              className="w-full bg-[#121212] text-white text-xs px-3 py-2 rounded-lg border border-white/15 focus:border-[#1ed760] outline-none"
            />
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsCreatingNew(false);
                  setNewPlaylistName('');
                }}
                className="px-3 py-1.5 rounded-full text-xs font-bold text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black text-xs font-bold transition-transform active:scale-95 cursor-pointer shadow-md"
              >
                Create & Add
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setIsCreatingNew(true)}
            className="w-full p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 hover:border-white/20 transition-all flex items-center gap-3.5 group cursor-pointer text-left"
          >
            <div className="w-10 h-10 rounded-lg bg-white/10 group-hover:bg-[#1ed760] text-white group-hover:text-black flex items-center justify-center transition-colors shadow shrink-0">
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white group-hover:text-[#1ed760] transition-colors">
                New playlist
              </p>
              <p className="text-xs text-zinc-400">
                Create a new playlist with this song
              </p>
            </div>
          </button>
        )}

        {/* Filter Playlists Search Input */}
        {userPlaylists.length > 3 && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Find a playlist"
              className="w-full bg-[#121212] text-xs text-white pl-8 pr-8 py-2 rounded-lg border border-white/10 focus:border-white/30 outline-none placeholder:text-zinc-500"
            />
            {filterQuery && (
              <button
                onClick={() => setFilterQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Playlists Scrollable List */}
        <div className="space-y-1.5 max-h-[280px] overflow-y-auto no-scrollbar pr-0.5">
          {/* Liked Songs Special Row */}
          <div
            onClick={() => {
              toggleLike(trackToAddToPlaylist.id);
            }}
            className="p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors flex items-center justify-between gap-3 cursor-pointer group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#450af5] to-[#8e8ee5] flex items-center justify-center text-white shrink-0 shadow-md">
                <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">
                  Liked Songs
                </p>
                <p className="text-xs text-zinc-400">Auto playlist</p>
              </div>
            </div>

            <div className="shrink-0">
              {isLiked ? (
                <div className="w-6 h-6 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-md">
                  <Check className="w-4 h-4 stroke-[3]" />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full border-2 border-zinc-600 group-hover:border-zinc-400 transition-colors" />
              )}
            </div>
          </div>

          {/* User Playlists */}
          {filteredPlaylists.map((pl) => {
            const hasTrack = (pl.tracks || []).some(
              (t) => (typeof t === 'string' ? t === trackToAddToPlaylist.id : t?.id === trackToAddToPlaylist.id)
            );

            return (
              <div
                key={pl.id}
                onClick={() => {
                  toggleTrackInPlaylist(pl.id, trackToAddToPlaylist);
                }}
                className="p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors flex items-center justify-between gap-3 cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-800 shrink-0 shadow-md flex items-center justify-center">
                    <PlaylistCover playlist={pl} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {pl.name}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {(pl.tracks || []).length} song
                      {(pl.tracks || []).length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {hasTrack ? (
                    <div className="w-6 h-6 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-md">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full border-2 border-zinc-600 group-hover:border-zinc-400 transition-colors" />
                  )}
                </div>
              </div>
            );
          })}

          {filteredPlaylists.length === 0 && userPlaylists.length > 0 && (
            <div className="py-6 text-center text-xs text-zinc-400">
              No playlists match &quot;{filterQuery}&quot;
            </div>
          )}

          {userPlaylists.length === 0 && (
            <div className="py-4 text-center space-y-1">
              <p className="text-xs text-zinc-400">
                You haven&apos;t created any playlists yet.
              </p>
              <p className="text-[11px] text-[#1ed760] font-semibold">
                Tap &quot;New playlist&quot; above to get started!
              </p>
            </div>
          )}
        </div>

        {/* Footer Done Button */}
        <div className="pt-2 border-t border-white/10 flex items-center justify-between">
          <span className="text-[11px] text-zinc-400">
            Tap any playlist to toggle
          </span>
          <button
            onClick={closeAddToPlaylistModal}
            className="px-5 py-2 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black text-xs font-bold transition-transform active:scale-95 cursor-pointer shadow-md"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
