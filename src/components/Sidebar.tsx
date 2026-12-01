import React, { useState } from 'react';
import {
  ArrowDownToLine,
  Check,
  Heart,
  Library,
  ListMusic,
  Plus,
  Search,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { Playlist } from '../types/music';
import { isPlaylistOfflineAvailable } from '../utils/player-logic';
import { PlaylistCover } from './PlaylistCover';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  selectedPlaylist: Playlist | null;
  setSelectedPlaylist: (pl: Playlist | null) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  setCurrentView,
  selectedPlaylist,
  setSelectedPlaylist,
}) => {
  const {
    libraryPlaylists,
    userPlaylists,
    openCreatePlaylistModal,
    setIsSpotifyImportOpen,
    setIsUploadReleaseOpen,
    deletePlaylist,
    likedTrackIds,
    downloadedTrackIds,
    isOfflineMode,
    toggleOfflineMode,
    currentTrack,
    isPlaying,
  } = useMusic();

  const [libraryFilter, setLibraryFilter] = useState<'all' | 'playlists' | 'downloaded'>('all');
  const [librarySearch, setLibrarySearch] = useState('');
  const [showLibrarySearch, setShowLibrarySearch] = useState(false);

  const handleSelectPlaylist = (pl: Playlist) => {
    setSelectedPlaylist(pl);
    setCurrentView('playlist');
  };

  const allPlaylists = libraryPlaylists.filter((pl) => {
    if (librarySearch.trim() && !(pl.name || '').toLowerCase().includes(librarySearch.toLowerCase())) {
      return false;
    }
    if (libraryFilter === 'downloaded') {
      return isPlaylistOfflineAvailable(pl.tracks, downloadedTrackIds);
    }
    return true;
  });

  return (
    <aside
      className="hidden md:flex flex-col w-[280px] lg:w-[320px] bg-[#121212] rounded-lg h-full overflow-hidden select-none shrink-0"
      aria-label="Your Library"
    >
      {/* Library Header */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between">
        <button
          onClick={() => setCurrentView('library')}
          className="flex items-center gap-3 text-[#b3b3b3] hover:text-white transition-colors font-bold text-base"
          aria-label="Your Library"
        >
          <Library className="w-6 h-6" />
          <span>Your Library</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsSpotifyImportOpen(true)}
            className="p-2 rounded-full text-[#b3b3b3] hover:text-[#1ed760] hover:bg-[#1f1f1f] transition-colors cursor-pointer"
            title="Import playlist from Spotify link"
            aria-label="Import from Spotify"
          >
            <ListMusic className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsUploadReleaseOpen(true)}
            className="p-2 rounded-full text-[#b3b3b3] hover:text-[#1ed760] hover:bg-[#1f1f1f] transition-colors cursor-pointer"
            title="Upload new release with synced lyrics"
            aria-label="Upload new release"
          >
            <Upload className="w-4 h-4" />
          </button>
          <button
            onClick={() => openCreatePlaylistModal()}
            className="p-2 rounded-full text-[#b3b3b3] hover:text-white hover:bg-[#1f1f1f] transition-colors cursor-pointer"
            title="Create playlist"
            aria-label="Create new playlist"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Filter Tabs Row (Spootify Library Filter Chips) */}
      <div className="px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'playlists', label: 'Playlists' },
            { id: 'downloaded', label: 'Downloaded' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setLibraryFilter(tab.id)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              libraryFilter === tab.id
                ? 'bg-white text-black font-semibold'
                : 'bg-[#232323] text-white hover:bg-[#2a2a2a]'
            }`}
          >
            {tab.label}
          </button>
        ))}

        <button
          onClick={toggleOfflineMode}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            isOfflineMode
              ? 'bg-[var(--accent-color)] text-black font-semibold'
              : 'bg-[#232323] text-[#b3b3b3] hover:text-white hover:bg-[#2a2a2a]'
          }`}
          title="Filter playable offline cache"
        >
          Offline Mode
        </button>
      </div>

      {/* Library Search & Sort Sub-bar */}
      <div className="px-4 py-1.5 flex items-center justify-between text-xs text-[#b3b3b3]">
        {showLibrarySearch ? (
          <div className="flex items-center bg-[#242424] rounded px-2 py-1 flex-1 mr-2">
            <Search className="w-3.5 h-3.5 text-[#b3b3b3] mr-1.5 shrink-0" />
            <input
              type="text"
              placeholder="Search in Your Library"
              value={librarySearch}
              onChange={(e) => setLibrarySearch(e.target.value)}
              autoFocus
              className="bg-transparent text-xs text-white outline-none w-full"
            />
            <button
              onClick={() => {
                setLibrarySearch('');
                setShowLibrarySearch(false);
              }}
              className="text-[#b3b3b3] hover:text-white"
              aria-label="Close library search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowLibrarySearch(true)}
            className="p-1.5 rounded-full hover:bg-[#1f1f1f] hover:text-white transition-colors"
            title="Search in Your Library"
            aria-label="Search in Your Library"
          >
            <Search className="w-4 h-4" />
          </button>
        )}
        <span className="text-xs font-medium text-[#b3b3b3]">Recents</span>
      </div>

      {/* Scrollable Library Items List: Only Liked Songs, Downloaded Audio, and User-Created/Added Playlists */}
      <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5">
        {/* Pinned: Liked Songs */}
        {libraryFilter !== 'downloaded' &&
          (!librarySearch || 'liked songs'.includes(librarySearch.toLowerCase())) && (
            <button
              onClick={() => {
                setCurrentView('liked');
                setSelectedPlaylist(null);
              }}
              className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors group ${
                currentView === 'liked' ? 'bg-[#232323]' : 'hover:bg-[#1a1a1a]'
              }`}
              aria-label="Liked Songs"
            >
              <div className="w-12 h-12 rounded-[4px] bg-gradient-to-br from-[#450af5] to-[#c4efd9] flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5 text-white fill-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-medium truncate ${
                    currentView === 'liked' ? 'text-[var(--accent-color)]' : 'text-white'
                  }`}
                >
                  Liked Songs
                </p>
                <p className="text-xs text-[#b3b3b3] truncate flex items-center gap-1 mt-0.5">
                  <span>Playlist</span>
                  <span aria-hidden="true">·</span>
                  <span>{likedTrackIds.size} songs</span>
                </p>
              </div>
            </button>
          )}

        {/* Pinned: Offline Downloads (Always available in Your Library) */}
        {(!librarySearch || 'downloaded offline audio'.includes(librarySearch.toLowerCase())) && (
          <button
            onClick={() => {
              setCurrentView('downloaded');
              setSelectedPlaylist(null);
            }}
            className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors group ${
              currentView === 'downloaded' ? 'bg-[#232323]' : 'hover:bg-[#1a1a1a]'
            }`}
            aria-label="Offline Downloads"
          >
            <div className="w-12 h-12 rounded-[4px] bg-[#006450] flex items-center justify-center shrink-0">
              <ArrowDownToLine className="w-5 h-5 text-[#1ed760]" />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={`text-sm font-medium truncate ${
                  currentView === 'downloaded' ? 'text-[var(--accent-color)]' : 'text-white'
                }`}
              >
                Downloaded Audio
              </p>
              <p className="text-xs text-[#b3b3b3] truncate flex items-center gap-1 mt-0.5">
                {downloadedTrackIds.size > 0 && (
                  <span
                    className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[var(--accent-color)] text-black shrink-0"
                    title="Available offline"
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
                <span>Playlist · {downloadedTrackIds.size} songs</span>
              </p>
            </div>
          </button>
        )}

        {/* User Created & Added Playlists Only */}
        {allPlaylists.map((pl) => {
          const isSelected = currentView === 'playlist' && selectedPlaylist?.id === pl.id;
          const isPlayingFromPlaylist =
            isPlaying && currentTrack && pl.tracks.some((t) => t.id === currentTrack.id);
          const isOfflineAvailable = isPlaylistOfflineAvailable(pl.tracks, downloadedTrackIds);

          return (
            <div
              key={pl.id}
              onClick={() => handleSelectPlaylist(pl)}
              className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors group relative cursor-pointer ${
                isSelected ? 'bg-[#232323]' : 'hover:bg-[#1a1a1a]'
              }`}
            >
              <div className="w-12 h-12 rounded-[4px] overflow-hidden shrink-0 bg-[#282828]">
                <PlaylistCover playlist={pl} />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-medium truncate ${
                    isSelected || isPlayingFromPlaylist ? 'text-[var(--accent-color)]' : 'text-white'
                  }`}
                >
                  {pl.name}
                </p>
                <div className="text-xs text-[#b3b3b3] truncate flex items-center gap-1.5 mt-0.5">
                  {isOfflineAvailable && (
                    <span
                      className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[#1ed760] text-black shrink-0"
                      title="Available offline"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                  <span className="truncate">
                    Playlist · {pl.author}
                  </span>
                </div>
              </div>
              {isPlayingFromPlaylist && (
                <Volume2 className="w-4 h-4 text-[var(--accent-color)] shrink-0 mr-1" />
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSelected) {
                    setSelectedPlaylist(null);
                    setCurrentView('home');
                  }
                  deletePlaylist(pl.id);
                }}
                aria-label={`Remove ${pl.name} from Your Library`}
                className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-400 transition-opacity cursor-pointer"
                title={pl.isCurated ? 'Remove from Your Library' : 'Delete playlist'}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}

        {/* Clean Empty State CTA if user hasn't created or added extra playlists yet */}
        {libraryPlaylists.length === 0 && !librarySearch && (
          <div className="mx-1 mt-3 p-4 rounded-lg bg-[#1f1f1f] space-y-2.5">
            <p className="text-sm font-bold text-white">Create your first playlist</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => openCreatePlaylistModal()}
                className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-bold hover:scale-105 transition-transform cursor-pointer"
              >
                Create playlist
              </button>
              <button
                onClick={() => setIsSpotifyImportOpen(true)}
                className="px-3.5 py-1.5 rounded-full bg-[#1ed760]/15 border border-[#1ed760]/40 text-[#1ed760] text-xs font-bold hover:bg-[#1ed760]/25 transition-colors cursor-pointer"
              >
                Import from Spotify
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Subtle Spootify Footer */}
      <div className="px-4 py-3 border-t border-white/5 text-[11px] text-[#7f7f7f]">
        <span>© 2026 Spootify</span>
      </div>
    </aside>
  );
};
