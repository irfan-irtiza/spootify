import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  Heart,
  Download,
  Share2,
  Clock,
  Disc3,
  CheckCircle2,
  Shuffle,
  ListPlus,
  Loader2,
  Globe,
  Search,
  Plus,
  ChevronLeft,
  User,
  Sliders,
  X,
  Trash2,
  RefreshCw,
  Smartphone,
  Camera,
  Check,
  Lock,
  Pencil,
  PlusCircle,
  Flag,
  WifiOff,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { Playlist, Track } from '../types/music';
import { PlaylistCover } from './PlaylistCover';
import { UserAvatar } from './UserAvatar';
import {
  CURATED_TRACKS,
  GENRES_LIST,
  POPULAR_ARTISTS,
} from '../data/curated-music';
import {
  WORLD_ARTISTS,
  WORLD_ARTIST_PLAYLISTS,
  WORLD_REGIONS,
  WorldArtist,
  WorldArtistSong,
  buildArtistPlaylist,
} from '../data/world-artists';
import {
  deduplicateOriginalTracks,
  formatTime,
  isPlaylistOfflineAvailable,
  handleImageFallback,
  getTrackCover,
  findCoverByArtistOrTitle,
  DEFAULT_TRACK_COVER,
} from '../utils/player-logic';
import { apiFetch, clientFallbackCharts, clientFallbackSearch } from '../utils/api-client';

interface MainViewsProps {
  currentView: string;
  setCurrentView: (v: string) => void;
  selectedPlaylist: Playlist | null;
  setSelectedPlaylist: (p: Playlist | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onOpenMobileDrawer?: () => void;
}

const CHART_CATEGORIES = [
  { id: 'top hits 2025 official audio', label: 'Global Top Hits' },
  { id: 'pop hits official audio', label: 'Pop' },
  { id: 'hip hop rap hits official audio', label: 'Hip-Hop' },
  { id: 'bollywood hindi hits song', label: 'Bollywood & Desi' },
  { id: 'kpop hits official mv', label: 'K-Pop' },
  { id: 'afrobeats hits official', label: 'Afrobeats' },
  { id: 'rock classics official audio', label: 'Rock' },
  { id: 'lofi chill beats study', label: 'Lo-Fi & Chill' },
];

export const MainViews: React.FC<MainViewsProps> = ({
  currentView,
  setCurrentView,
  selectedPlaylist,
  setSelectedPlaylist,
  searchQuery,
  setSearchQuery,
  onOpenMobileDrawer,
}) => {
  const {
    playlists,
    userPlaylists,
    publicPlaylists,
    libraryPlaylists,
    savedPlaylistIds,
    toggleSavePlaylist,
    createPlaylist,
    openCreatePlaylistModal,
    setIsSpotifyImportOpen,
    updatePlaylist,
    removeTrackFromPlaylist,
    addTrackToPlaylist,
    openAddToPlaylistModal,
    openReportTrackModal,
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    likedTrackIds,
    toggleLike,
    downloadedTrackIds,
    downloadingTrackIds,
    toggleDownloadTrack,
    downloadAllInPlaylist,
    savedTracksMap,
    globalSearchResults,
    isSearching,
    performGlobalSearch,
    isOfflineMode,
    offlineReason,
    recheckNetworkConnection,
    toggleOfflineMode,
    isShuffle,
    toggleShuffle,
    addToQueue,
    setIsAIDiscoveryOpen,
    setIsEqualizerOpen,
    setTrackToShare,
    setIsShareModalOpen,
    currentUser,
    deletePlaylist,
    recommendedTracks,
    centralTopTracks,
    autoNewReleases,
    latestGlobalTracks,
    isAutoUpdatingCatalog,
    refreshLatestGlobalSongs,
    setIsSettingsOpen,
    setIsApkModalOpen,
    openLegalModal,
    profilePreferences,
    effectiveAvatarUrl,
    showToast,
  } = useMusic();

  const [playlistSearchQuery, setPlaylistSearchQuery] = useState('');
  const [inlineCatalogResults, setInlineCatalogResults] = useState<Track[]>([]);
  const [isSearchingCatalogInline, setIsSearchingCatalogInline] = useState(false);
  const [recommendationSeed, setRecommendationSeed] = useState(0);
  const [justAddedTrackIds, setJustAddedTrackIds] = useState<Set<string>>(new Set());
  const [isRecheckingNetwork, setIsRecheckingNetwork] = useState(false);

  // Debounced live worldwide catalog search for in-playlist search
  useEffect(() => {
    const q = playlistSearchQuery.trim();
    if (q.length < 2) {
      setInlineCatalogResults([]);
      setIsSearchingCatalogInline(false);
      return;
    }

    let cancelled = false;
    setIsSearchingCatalogInline(true);
    const timer = setTimeout(() => {
      clientFallbackSearch(q)
        .then((res) => {
          if (!cancelled) {
            setInlineCatalogResults(res);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setIsSearchingCatalogInline(false);
        });
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [playlistSearchQuery]);

  const [homeFilter, setHomeFilter] = useState<'all' | 'music' | 'hifi' | 'offline'>('all');
  const [libraryFilter, setLibraryFilter] = useState<'all' | 'playlists' | 'downloaded'>('all');
  const [activeChartCategory, setActiveChartCategory] = useState<string>('');
  const [chartTracks, setChartTracks] = useState<Track[]>([]);
  const [isLoadingCharts, setIsLoadingCharts] = useState(false);

  // World Artists State
  const [selectedArtist, setSelectedArtist] = useState<WorldArtist | null>(null);
  const [artistRegionFilter, setArtistRegionFilter] = useState<string>('all');
  const [artistSearchQuery, setArtistSearchQuery] = useState<string>('');
  const [artistLiveTracks, setArtistLiveTracks] = useState<Track[]>([]);
  const [isLoadingLiveArtistTracks, setIsLoadingLiveArtistTracks] = useState(false);
  const [artistPlaylistLiveTracks, setArtistPlaylistLiveTracks] = useState<Record<string, Track[]>>({});

  // Automatically load full discography whenever an artist view is mounted
  useEffect(() => {
    if (currentView === 'artist' && selectedArtist) {
      let cancelled = false;
      setIsLoadingLiveArtistTracks(true);
      clientFallbackSearch(selectedArtist.name)
        .then((live) => {
          if (cancelled) return;
          const sArtist = (selectedArtist.name || '').toLowerCase();
          const filtered = live.filter((t) => {
            const tArtist = (t.artist || '').toLowerCase();
            return tArtist.includes(sArtist) || sArtist.includes(tArtist);
          });
          if (filtered.length > 0) {
            setArtistLiveTracks(filtered);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setIsLoadingLiveArtistTracks(false);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [currentView, selectedArtist?.id, selectedArtist?.name]);

  // Automatically fetch complete discography for artist playlists (e.g. This Is Anupam Roy, This Is Pritom Hasan)
  useEffect(() => {
    if (currentView === 'playlist' && selectedPlaylist) {
      const isArtistPl = Boolean(
        selectedPlaylist.id?.startsWith('playlist-artist-') ||
        selectedPlaylist.name?.startsWith('This Is ')
      );
      if (!isArtistPl) return;

      const artistName = selectedPlaylist.name.replace(/^This Is\s+/i, '').trim();
      if (!artistName) return;

      if (artistPlaylistLiveTracks[selectedPlaylist.id]?.length) return;

      let cancelled = false;
      clientFallbackSearch(artistName)
        .then((live) => {
          if (cancelled) return;
          const sArtist = artistName.toLowerCase();
          const filtered = live.filter((t) => {
            const tArtist = (t.artist || '').toLowerCase();
            return tArtist.includes(sArtist) || sArtist.includes(tArtist);
          });
          if (filtered.length > 0) {
            setArtistPlaylistLiveTracks((prev) => ({
              ...prev,
              [selectedPlaylist.id]: filtered,
            }));
          }
        })
        .catch(() => {});

      return () => {
        cancelled = true;
      };
    }
  }, [currentView, selectedPlaylist?.id, selectedPlaylist?.name]);

  // Merge user's saved/liked/downloaded tracks FIRST (so their exact track IDs are never deduplicated away), then curated & global songs
  const allKnownTracks: Track[] = React.useMemo(() => {
    const map = new Map<string, Track>();
    for (const t of Object.values(savedTracksMap)) if (t?.id) map.set(t.id, t);
    for (const t of CURATED_TRACKS) if (!map.has(t.id)) map.set(t.id, t);
    for (const t of autoNewReleases) if (!map.has(t.id)) map.set(t.id, t);
    for (const t of centralTopTracks) if (!map.has(t.id)) map.set(t.id, t);
    for (const t of latestGlobalTracks) if (!map.has(t.id)) map.set(t.id, t);
    return deduplicateOriginalTracks(Array.from(map.values()));
  }, [savedTracksMap, latestGlobalTracks, autoNewReleases, centralTopTracks]);

  // Inline search results for playlist search (placed at top-level to strictly adhere to React Rules of Hooks)
  const inlineSearchResults = React.useMemo(() => {
    const q = playlistSearchQuery.trim().toLowerCase();
    if (!q) return [];
    const map = new Map<string, Track>();
    // 1. Local allKnownTracks matches
    for (const t of allKnownTracks) {
      if (!t) continue;
      if (
        (t.title || '').toLowerCase().includes(q) ||
        (t.artist || '').toLowerCase().includes(q) ||
        (t.album || '').toLowerCase().includes(q)
      ) {
        map.set(t.id, t);
      }
    }
    // 2. Worldwide catalog matches
    for (const t of inlineCatalogResults) {
      if (t && t.id && !map.has(t.id)) {
        map.set(t.id, t);
      }
    }
    return Array.from(map.values()).slice(0, 15);
  }, [playlistSearchQuery, allKnownTracks, inlineCatalogResults]);

  // Load live chart tracks when user selects a global chart tab
  useEffect(() => {
    if (!activeChartCategory || isOfflineMode) {
      setChartTracks([]);
      setIsLoadingCharts(false);
      return;
    }
    let cancelled = false;
    setIsLoadingCharts(true);
    apiFetch(`/api/charts?genre=${encodeURIComponent(activeChartCategory)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Backend charts offline');
        return res.json();
      })
      .then((data) => {
        if (!cancelled && Array.isArray(data.tracks) && data.tracks.length > 0) {
          setChartTracks(data.tracks);
        } else {
          throw new Error('Empty tracks');
        }
      })
      .catch(async () => {
        if (!cancelled) {
          try {
            const fallback = await clientFallbackCharts(activeChartCategory);
            if (!cancelled && Array.isArray(fallback) && fallback.length > 0) {
              setChartTracks(fallback);
            }
          } catch {
            // ignore
          }
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingCharts(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeChartCategory]);

  const handleOpenPlaylist = (pl: Playlist) => {
    setSelectedPlaylist(pl);
    setCurrentView('playlist');
  };

  const getFilteredTracks = () => {
    if (isOfflineMode || homeFilter === 'offline') {
      const dlMap = new Map<string, Track>();
      for (const id of Array.from(downloadedTrackIds)) {
        const found =
          savedTracksMap[id] ||
          CURATED_TRACKS.find((t) => t.id === id) ||
          allKnownTracks.find((t) => t.id === id);
        if (found) dlMap.set(found.id, found);
      }
      for (const t of allKnownTracks) {
        if (downloadedTrackIds.has(t.id) && !dlMap.has(t.id)) {
          dlMap.set(t.id, t);
        }
      }
      return Array.from(dlMap.values());
    }
    let base = allKnownTracks;
    if (homeFilter === 'hifi') {
      base = base.filter((t) => t.isLossless);
    }
    return base;
  };

  const allCombinedPlaylists = [...userPlaylists, ...playlists];

  // Shared Mobile Avatar Trigger (Top-left on Home, Search, Your Library — Exact Spootify Mobile)
  const renderMobileAvatarButton = () => (
    <div className="relative md:hidden shrink-0">
      <button
        onClick={onOpenMobileDrawer}
        aria-label="Open account and settings"
        className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden active:scale-95 transition-transform cursor-pointer relative"
      >
        <UserAvatar
          src={effectiveAvatarUrl || currentUser?.photoURL}
          name={currentUser?.displayName || currentUser?.email}
          sizeClass="w-8 h-8"
          textClass="text-xs"
          accentColor={profilePreferences.bannerColor}
          showGuestIcon={!currentUser}
        />
      </button>
    </div>
  );

  const renderSmartOfflineBanner = () => {
    if (!isOfflineMode) return null;
    const isSlowNet = offlineReason === 'slow-network';
    const isNoNet = offlineReason === 'no-internet';
    const title = isSlowNet
      ? 'Weak connection · Offline Mode'
      : isNoNet
      ? 'No internet · Offline Mode'
      : 'Offline Mode';
    const detail =
      downloadedTrackIds.size > 0
        ? `${downloadedTrackIds.size} downloaded song${downloadedTrackIds.size === 1 ? '' : 's'} available offline`
        : 'Download songs while online to play offline';

    return (
      <div
        role="status"
        className="rounded-xl bg-[#1a221d] border border-[#1ed760]/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-md"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-lg bg-[#1ed760]/15 border border-[#1ed760]/30 flex items-center justify-center text-[#1ed760] shrink-0">
            <WifiOff className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">{title}</p>
            <p className="text-[11px] text-zinc-300 truncate">{detail}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {currentView !== 'downloaded' && downloadedTrackIds.size > 0 && (
            <button
              onClick={() => setCurrentView('downloaded')}
              className="px-3 py-1.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black text-[11px] font-extrabold transition-transform active:scale-95 cursor-pointer"
            >
              Downloads
            </button>
          )}
          <button
            onClick={async () => {
              setIsRecheckingNetwork(true);
              try {
                await recheckNetworkConnection();
              } finally {
                setIsRecheckingNetwork(false);
              }
            }}
            disabled={isRecheckingNetwork}
            className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${isRecheckingNetwork ? 'animate-spin' : ''}`} />
            <span>{isRecheckingNetwork ? 'Checking...' : 'Retry'}</span>
          </button>
          <button
            onClick={toggleOfflineMode}
            className="px-3 py-1.5 rounded-full border border-white/15 hover:border-white/30 text-zinc-300 hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
          >
            Go Online
          </button>
        </div>
      </div>
    );
  };

  // ================= MOBILE YOUR LIBRARY VIEW =================
  if (currentView === 'library') {
    return (
      <div className="min-h-full px-4 pb-36 bg-transparent md:bg-[#121212]">
        {/* Sticky Translucent Spootify Mobile Library Header */}
        <div className="sticky top-0 z-30 -mx-4 px-4 pt-3 pb-3 bg-white/[0.08] backdrop-blur-2xl saturate-150 border-b border-white/[0.14] shadow-[0_4px_20px_rgba(0,0,0,0.25)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {renderMobileAvatarButton()}
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-white tracking-tight">
                  Your Library
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsSpotifyImportOpen(true)}
                aria-label="Import from Spotify"
                title="Import from Spotify"
                className="w-10 h-10 flex items-center justify-center text-[#1ed760] hover:text-white cursor-pointer"
              >
                <ListPlus className="w-5 h-5" />
              </button>
              <button
                onClick={() => setCurrentView('search')}
                aria-label="Search Your Library"
                className="w-10 h-10 flex items-center justify-center text-white/90 hover:text-white cursor-pointer"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                onClick={() => openCreatePlaylistModal()}
                aria-label="Create playlist"
                title="Create playlist"
                className="w-10 h-10 flex items-center justify-center text-white/90 hover:text-white cursor-pointer"
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Spootify Library Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All' },
              { id: 'playlists', label: 'Playlists' },
              { id: 'downloaded', label: 'Downloaded' },
            ].map((chip) => (
              <button
                key={chip.id}
                onClick={() => setLibraryFilter(chip.id as any)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  libraryFilter === chip.id
                    ? 'bg-[#1ed760] text-black font-bold'
                    : 'bg-white/[0.09] text-white'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pinned Library Collections */}
        <div className="pt-3 space-y-1.5">
          {renderSmartOfflineBanner()}
          {libraryFilter !== 'downloaded' && (
            <div
              onClick={() => setCurrentView('liked')}
              className="flex items-center gap-3.5 p-2 rounded-lg hover:bg-white/[0.06] cursor-pointer transition-colors"
            >
              <div className="w-14 h-14 rounded-[4px] bg-gradient-to-br from-[#450af5] via-[#8e8ee5] to-[#c4efd9] flex items-center justify-center shrink-0 shadow-md">
                <Heart className="w-6 h-6 text-white fill-current" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-white truncate">
                  Liked Songs
                </p>
                <p className="text-xs text-[#b3b3b3] truncate">
                  Playlist · {likedTrackIds.size} songs
                </p>
              </div>
            </div>
          )}

          <div
            onClick={() => setCurrentView('downloaded')}
            className="flex items-center gap-3.5 p-2 rounded-lg hover:bg-white/[0.06] cursor-pointer transition-colors"
          >
            <div className="w-14 h-14 rounded-[4px] bg-[#006450] flex items-center justify-center shrink-0 shadow-md">
              <Download className="w-6 h-6 text-[#1ed760]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-white truncate">
                Downloaded Audio
              </p>
              <p className="text-xs text-[#b3b3b3] truncate flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1ed760] shrink-0" />
                Offline ready · {downloadedTrackIds.size} songs
              </p>
            </div>
          </div>

          {libraryPlaylists
            .filter((pl) =>
              libraryFilter === 'downloaded'
                ? isPlaylistOfflineAvailable(pl.tracks, downloadedTrackIds)
                : true
            )
            .map((pl) => {
              const isOffline = isPlaylistOfflineAvailable(pl.tracks, downloadedTrackIds);
              return (
                <div
                  key={pl.id}
                  onClick={() => handleOpenPlaylist(pl)}
                  className="flex items-center gap-3.5 p-2 rounded-lg hover:bg-white/[0.06] cursor-pointer transition-colors group"
                >
                  <div className="w-14 h-14 rounded-[4px] overflow-hidden shrink-0 bg-[#282828]">
                    <PlaylistCover playlist={pl} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold text-white truncate">
                      {pl.name}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs text-[#b3b3b3] truncate mt-0.5">
                      {isOffline && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1ed760] shrink-0" />
                      )}
                      <span className="truncate">
                        Playlist · {pl.author}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deletePlaylist(pl.id);
                    }}
                    aria-label={`Remove ${pl.name} from Your Library`}
                    title={pl.isCurated ? 'Remove from Your Library' : 'Delete playlist'}
                    className="p-2 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}

          {libraryPlaylists.length === 0 && (
            <div className="mt-4 p-5 rounded-xl bg-white/[0.06] border border-white/10 text-center space-y-2.5">
              <p className="text-sm font-bold text-white">No playlists yet</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => openCreatePlaylistModal()}
                  className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold hover:scale-105 transition-transform cursor-pointer"
                >
                  Create Playlist
                </button>
                <button
                  onClick={() => setIsSpotifyImportOpen(true)}
                  className="px-4 py-2 rounded-full bg-[#1ed760] text-black text-xs font-bold hover:scale-105 transition-transform cursor-pointer"
                >
                  Import from Spotify
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ================= PLAYLIST / LIKED / DOWNLOADED DETAIL VIEW =================
  if (
    (currentView === 'playlist' && selectedPlaylist) ||
    currentView === 'liked' ||
    currentView === 'downloaded'
  ) {
    const activePlaylist = selectedPlaylist
      ? userPlaylists.find((p) => p.id === selectedPlaylist.id) ||
        playlists.find((p) => p.id === selectedPlaylist.id) ||
        publicPlaylists.find((p) => p.id === selectedPlaylist.id) ||
        selectedPlaylist
      : null;

    let viewTitle = '';
    let viewDesc = '';
    let viewCover = '';
    let viewTracks: Track[] = [];
    let author = currentUser?.displayName || 'You';
    let isArtistPl = false;
    let artistName = '';

    if (currentView === 'liked') {
      viewTitle = 'Liked Songs';
      viewDesc = 'Your favorite tracks synced across all devices.';
      const likedMap = new Map<string, Track>();
      for (const id of Array.from(likedTrackIds)) {
        const found =
          savedTracksMap[id] ||
          CURATED_TRACKS.find((t) => t.id === id) ||
          allKnownTracks.find((t) => t.id === id);
        if (found) likedMap.set(found.id, found);
      }
      for (const t of allKnownTracks) {
        if (likedTrackIds.has(t.id) && !likedMap.has(t.id)) {
          likedMap.set(t.id, t);
        }
      }
      viewTracks = Array.from(likedMap.values());
      viewCover =
        (viewTracks[0] && getTrackCover(viewTracks[0])) ||
        'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/2d/f3/e9/2df3e96a-d932-1193-4b86-824d340d09ff/20UMGIM11048.rgb.jpg/600x600bb.jpg';
    } else if (currentView === 'downloaded') {
      viewTitle = 'Downloaded Audio';
      viewDesc = 'Stored locally on this device for true 320kbps offline playback.';
      const dlMap = new Map<string, Track>();
      for (const id of Array.from(downloadedTrackIds)) {
        const found =
          savedTracksMap[id] ||
          CURATED_TRACKS.find((t) => t.id === id) ||
          allKnownTracks.find((t) => t.id === id);
        if (found) dlMap.set(found.id, found);
      }
      for (const t of allKnownTracks) {
        if (downloadedTrackIds.has(t.id) && !dlMap.has(t.id)) {
          dlMap.set(t.id, t);
        }
      }
      viewTracks = Array.from(dlMap.values());
      viewCover =
        (viewTracks[0] && getTrackCover(viewTracks[0])) ||
        'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/08/11/d2/0811d2b3-b4d5-dc22-1107-3625511844b5/00602537869770.rgb.jpg/600x600bb.jpg';
    } else if (activePlaylist) {
      viewTitle = activePlaylist.name || 'Playlist';
      viewDesc = activePlaylist.description || '';
      isArtistPl = Boolean(
        activePlaylist.id?.startsWith('playlist-artist-') ||
        activePlaylist.name?.startsWith('This Is ')
      );
      artistName = isArtistPl && activePlaylist.name
        ? activePlaylist.name.replace(/^This Is\s+/i, '').trim()
        : '';
      viewCover =
        (isArtistPl && findCoverByArtistOrTitle(artistName)) ||
        activePlaylist.coverUrl ||
        DEFAULT_TRACK_COVER;

      // Safely resolve any string track IDs to full Track objects
      const rawTracks = Array.isArray(activePlaylist.tracks) ? activePlaylist.tracks : [];
      const resolvedTracks: Track[] = [];
      for (const item of rawTracks) {
        if (!item) continue;
        if (typeof item === 'string') {
          const found = savedTracksMap[item] || CURATED_TRACKS.find((ct) => ct.id === item);
          if (found) resolvedTracks.push(found);
        } else if (typeof item === 'object') {
          resolvedTracks.push(item as Track);
        }
      }

      const extraLive = isArtistPl ? (artistPlaylistLiveTracks[activePlaylist.id] || []) : [];
      viewTracks = deduplicateOriginalTracks([
        ...resolvedTracks,
        ...extraLive,
      ]);
      author = activePlaylist.author || 'Spootify';
    }

    const playlistAccent =
      activePlaylist?.accentColor ||
      (currentView === 'liked'
        ? '#8b5cf6'
        : currentView === 'downloaded'
        ? '#06b6d4'
        : '#1ed760');

    const totalSeconds = viewTracks.reduce(
      (acc, t) => acc + (typeof t?.duration === 'number' && !isNaN(t.duration) ? t.duration : 210),
      0
    );
    const totalMinutes = Math.max(0, Math.round(totalSeconds / 60));
    const isPlayingCollection =
      isPlaying &&
      Boolean(currentTrack?.id) &&
      viewTracks.some((t) => Boolean(t && t.id) && t.id === currentTrack!.id);

    const isUserCustomPlaylist = Boolean(activePlaylist && !activePlaylist.isCurated);

    const handleAddTrack = (track: Track) => {
      if (!activePlaylist) return;
      addTrackToPlaylist(activePlaylist.id, track);
      if (selectedPlaylist && selectedPlaylist.id === activePlaylist.id) {
        if (!selectedPlaylist.tracks.some((t) => t.id === track.id)) {
          setSelectedPlaylist({
            ...selectedPlaylist,
            tracks: [...selectedPlaylist.tracks, track],
          });
        }
      }
      setJustAddedTrackIds((prev) => new Set(prev).add(track.id));
      setTimeout(() => {
        setJustAddedTrackIds((prev) => {
          const next = new Set(prev);
          next.delete(track.id);
          return next;
        });
      }, 2500);
    };

    const existingTrackIds = new Set(
      viewTracks.filter((t): t is Track => Boolean(t && t.id)).map((t) => t.id)
    );
    const candidateRecommendations = allKnownTracks.filter((t) => !existingTrackIds.has(t.id));
    const recPool = candidateRecommendations.length > 0 ? candidateRecommendations : allKnownTracks;
    const recOffset = (recommendationSeed * 6) % Math.max(1, recPool.length);
    const activeRecommendations = [
      ...recPool.slice(recOffset),
      ...recPool.slice(0, recOffset),
    ].slice(0, 6);

    return (
      <div
        className="min-h-full pb-36 transition-colors duration-500"
        style={{
          background: `linear-gradient(180deg, ${playlistAccent}66 0%, ${playlistAccent}14 340px, #121212 550px, #121212 100%)`,
        }}
      >
        {/* Mobile Back Top Bar */}
        <div className="md:hidden sticky top-0 z-30 px-4 py-2.5 bg-black/60 backdrop-blur-2xl saturate-150 border-b border-white/[0.1] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back();
                } else {
                  setCurrentView('home');
                }
              }}
              aria-label="Back to Home"
              className="w-9 h-9 -ml-1 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronLeft className="w-7 h-7" />
            </button>
            <span className="text-sm font-bold text-white truncate">{viewTitle}</span>
          </div>

          {isUserCustomPlaylist && activePlaylist && (
            <button
              onClick={() => openCreatePlaylistModal(activePlaylist)}
              className="p-1.5 text-zinc-300 hover:text-white"
              title="Edit details"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
        </div>

        {isOfflineMode && (
          <div className="px-4 md:px-6 pt-3">
            {renderSmartOfflineBanner()}
          </div>
        )}

        {/* Spootify Playlist Header */}
        <div className="flex flex-col md:flex-row items-center md:items-end gap-5 md:gap-6 px-4 md:px-6 pt-3 md:pt-6 pb-4 md:pb-6 bg-gradient-to-b from-white/[0.04] to-transparent">
          <div
            onClick={() => {
              if (isUserCustomPlaylist && activePlaylist) {
                openCreatePlaylistModal(activePlaylist);
              }
            }}
            className={`w-44 h-44 md:w-56 md:h-56 rounded-[6px] overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.65)] shrink-0 bg-[#282828] relative group ${
              isUserCustomPlaylist ? 'cursor-pointer' : ''
            }`}
            title={isUserCustomPlaylist ? 'Click to change photo and details' : undefined}
          >
            {activePlaylist && !isArtistPl ? (
              <PlaylistCover
                playlist={activePlaylist}
                eager
                imgClassName="w-full h-full object-cover transition-transform group-hover:scale-105 duration-200"
              />
            ) : (
              <img
                src={viewCover}
                alt={viewTitle}
                data-artist={isArtistPl && activePlaylist?.name ? activePlaylist.name.replace(/^This Is\s+/i, '').trim() : undefined}
                onError={handleImageFallback}
                className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-200"
              />
            )}
            {isUserCustomPlaylist && (
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 text-white">
                <Camera className="w-8 h-8 stroke-[1.5]" />
                <span className="text-xs font-bold">Choose photo</span>
              </div>
            )}
          </div>

          <div className="flex-1 text-left w-full min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                {activePlaylist?.isPrivate ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Private Playlist</span>
                  </>
                ) : (
                  <span>Playlist</span>
                )}
              </span>
              {(currentView === 'downloaded' ||
                isPlaylistOfflineAvailable(viewTracks, downloadedTrackIds)) && (
                <span className="inline-flex items-center gap-1 text-[#1ed760] text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1ed760] shrink-0" />
                  Downloaded
                </span>
              )}
            </div>

            <h1
              onClick={() => {
                if (isUserCustomPlaylist && activePlaylist) {
                  openCreatePlaylistModal(activePlaylist);
                }
              }}
              className={`text-2xl sm:text-5xl lg:text-7xl font-black text-white tracking-tight mt-1 mb-2 truncate ${
                isUserCustomPlaylist ? 'hover:underline cursor-pointer group' : ''
              }`}
              title={isUserCustomPlaylist ? 'Click to edit playlist details' : undefined}
            >
              {viewTitle}
            </h1>

            <p
              onClick={() => {
                if (isUserCustomPlaylist && activePlaylist) {
                  openCreatePlaylistModal(activePlaylist);
                }
              }}
              className={`text-xs sm:text-sm text-[#b3b3b3] max-w-2xl mb-2 line-clamp-2 ${
                isUserCustomPlaylist ? 'cursor-pointer hover:text-white' : ''
              }`}
            >
              {viewDesc || (isUserCustomPlaylist ? '+ Add an optional description' : '')}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#b3b3b3]">
              <span className="font-bold text-white">{author}</span>
              <span>·</span>
              <span>{viewTracks.length} {viewTracks.length === 1 ? 'song' : 'songs'},</span>
              <span className="text-[#a7a7a7]">about {totalMinutes} min</span>
            </div>
          </div>
        </div>

        {/* Spootify Action Bar */}
        <div className="px-4 md:px-6 py-3 flex items-center justify-between md:justify-start gap-6">
          <div className="flex items-center gap-5 order-2 md:order-1">
            <button
              onClick={toggleShuffle}
              aria-label="Toggle Shuffle"
              title="Toggle Shuffle"
              className={`md:hidden p-2 transition-colors cursor-pointer ${
                isShuffle ? 'text-[#1ed760]' : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Shuffle className="w-6 h-6" />
            </button>

            <button
              onClick={() => {
                if (viewTracks.length > 0) {
                  if (isPlayingCollection) togglePlay();
                  else playTrack(viewTracks[0], viewTracks);
                } else if (activeRecommendations.length > 0) {
                  handleAddTrack(activeRecommendations[0]);
                  playTrack(activeRecommendations[0], [activeRecommendations[0]]);
                }
              }}
              aria-label="Play playlist"
              title={viewTracks.length === 0 ? 'Play recommended song' : 'Play playlist'}
              className="w-13 h-13 md:w-14 md:h-14 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              {isPlayingCollection ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>

            <button
              onClick={toggleShuffle}
              aria-label="Toggle Shuffle"
              title="Toggle Shuffle"
              className={`hidden md:inline-flex p-2 transition-colors cursor-pointer ${
                isShuffle ? 'text-[#1ed760]' : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Shuffle className="w-6 h-6" />
            </button>
          </div>

          <div className="flex items-center gap-4 order-1 md:order-2">
            {selectedPlaylist && selectedPlaylist.isCurated && (
              <button
                onClick={() => toggleSavePlaylist(selectedPlaylist.id)}
                aria-label={
                  savedPlaylistIds.has(selectedPlaylist.id)
                    ? 'Remove from Your Library'
                    : 'Add to Your Library'
                }
                title={
                  savedPlaylistIds.has(selectedPlaylist.id)
                    ? 'Saved in Your Library (Click to remove)'
                    : 'Add playlist to Your Library'
                }
                className={`p-2 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold ${
                  savedPlaylistIds.has(selectedPlaylist.id)
                    ? 'text-[#1ed760]'
                    : 'text-[#b3b3b3] hover:text-white'
                }`}
              >
                {savedPlaylistIds.has(selectedPlaylist.id) ? (
                  <>
                    <CheckCircle2 className="w-6 h-6 fill-[#1ed760] text-black" />
                    <span className="hidden sm:inline">In Library</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-6 h-6 rounded-full border-2 border-current p-0.5" />
                    <span className="hidden sm:inline">Add to Library</span>
                  </>
                )}
              </button>
            )}

            {viewTracks.length > 0 && (
              <button
                onClick={() => downloadAllInPlaylist(viewTracks)}
                aria-label="Download playlist for offline listening"
                title="Download playlist for offline listening"
                className="p-2 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
              >
                <Download className="w-6 h-6" />
              </button>
            )}

            <button
              onClick={() => {
                if (viewTracks[0]) setTrackToShare(viewTracks[0]);
                setIsShareModalOpen(true);
              }}
              aria-label="Share Playlist"
              title="Share Playlist"
              className="p-2 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
            >
              <Share2 className="w-5 h-5" />
            </button>

            {isUserCustomPlaylist && activePlaylist && (
              <>
                <button
                  onClick={() => openCreatePlaylistModal(activePlaylist)}
                  aria-label="Edit details"
                  title="Edit details"
                  className="p-2 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
                >
                  <Pencil className="w-5 h-5" />
                </button>

                <button
                  onClick={() => {
                    deletePlaylist(activePlaylist.id);
                    setSelectedPlaylist(null);
                    setCurrentView('home');
                  }}
                  aria-label="Delete Playlist"
                  title="Delete Playlist"
                  className="p-2 text-[#b3b3b3] hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tracklist Table */}
        <div className="px-2 md:px-6">
          {viewTracks.length === 0 ? (
            /* Spootify Empty Playlist State */
            <div className="py-10 text-center rounded-xl bg-white/[0.02] border border-white/5 mx-2 space-y-2">
              <p className="text-base font-bold text-white">
                Your playlist is empty
              </p>
              <p className="text-xs text-[#b3b3b3] max-w-sm mx-auto">
                Search for any song or pick from recommended tracks below to start building your mix.
              </p>
            </div>
          ) : (
            <div className="w-full">
              <div className="hidden md:grid grid-cols-[36px_2fr_1.2fr_100px_110px] gap-4 px-4 py-2 border-b border-white/10 text-xs font-medium text-[#b3b3b3] mb-2">
                <span className="text-center">#</span>
                <span>Title</span>
                <span>Album</span>
                <span>Format</span>
                <span className="flex justify-end pr-2">
                  <Clock className="w-4 h-4" />
                </span>
              </div>

              <div className="space-y-0.5">
                {viewTracks
                  .filter((track): track is Track => Boolean(track && track.id && track.title))
                  .map((track, idx) => {
                  const isCurrent = currentTrack?.id === track.id;
                  const isLiked = likedTrackIds.has(track.id);
                  const isDownloaded = downloadedTrackIds.has(track.id);
                  const isDownloading = downloadingTrackIds.has(track.id);

                  return (
                    <div
                      key={track.id}
                      onClick={() => playTrack(track, viewTracks)}
                      className={`grid grid-cols-[1fr_auto] md:grid-cols-[36px_2fr_1.2fr_100px_110px] gap-3 md:gap-4 items-center px-3 md:px-4 py-2 rounded-md cursor-pointer group transition-colors ${
                        isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="hidden md:flex items-center justify-center text-sm text-[#b3b3b3] tabular-nums">
                        {isCurrent && isPlaying ? (
                          <div className="flex items-end gap-0.5 h-3.5">
                            <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-1" />
                            <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-2" />
                            <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-3" />
                          </div>
                        ) : (
                          <>
                            <span
                              className={`group-hover:hidden ${
                                isCurrent ? 'text-[#1ed760] font-bold' : ''
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <Play className="w-4 h-4 text-white hidden group-hover:block fill-current" />
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={getTrackCover(track)}
                          alt={track.title}
                          data-artist={track.artist}
                          data-title={track.title}
                          onError={handleImageFallback}
                          className="w-12 h-12 md:w-10 md:h-10 rounded-[4px] object-cover shrink-0 bg-[#282828]"
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              isCurrent ? 'text-[#1ed760]' : 'text-white'
                            }`}
                          >
                            {track.title}
                          </p>
                          <div className="flex items-center gap-1.5 text-xs text-[#b3b3b3] truncate mt-0.5">
                            {isDownloading ? (
                              <Loader2 className="w-3.5 h-3.5 text-[#1ed760] animate-spin shrink-0" />
                            ) : isDownloaded ? (
                              <CheckCircle2 className="w-3.5 h-3.5 fill-[#1ed760] text-black shrink-0" />
                            ) : null}
                            {track.explicit && (
                              <span className="inline-flex items-center justify-center px-1 h-3.5 text-[9px] font-bold bg-[#a7a7a7] text-[#121212] rounded-[2px] shrink-0">
                                E
                              </span>
                            )}
                            <span className="truncate group-hover:text-white transition-colors">
                              {track.artist}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="hidden md:block text-sm text-[#b3b3b3] truncate group-hover:text-white transition-colors">
                        {track.album}
                      </div>

                      <div className="hidden md:flex items-center text-xs text-[#b3b3b3]">
                        {track.isLossless ? '24-bit FLAC' : '320 kbps'}
                      </div>

                      <div
                        className="flex items-center justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => toggleDownloadTrack(track)}
                          aria-label={isDownloaded ? 'Downloaded offline' : 'Download song'}
                          title={
                            isDownloading
                              ? 'Downloading...'
                              : isDownloaded
                              ? 'Downloaded offline'
                              : 'Download song'
                          }
                          className={`p-1.5 transition-opacity cursor-pointer ${
                            isDownloaded || isDownloading
                              ? 'text-[#1ed760] opacity-100'
                              : 'text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white'
                          }`}
                        >
                          {isDownloading ? (
                            <Loader2 className="w-4 h-4 animate-spin text-[#1ed760]" />
                          ) : isDownloaded ? (
                            <CheckCircle2 className="w-4 h-4 fill-[#1ed760] text-black" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => toggleLike(track.id)}
                          aria-label="Like song"
                          className={`p-1.5 transition-opacity cursor-pointer ${
                            isLiked
                              ? 'text-[#1ed760] opacity-100'
                              : 'text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          onClick={() => addToQueue(track)}
                          aria-label="Add to Queue"
                          title="Add to Queue"
                          className="p-1.5 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
                        >
                          <ListPlus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openAddToPlaylistModal(track);
                          }}
                          aria-label="Add to playlist"
                          title="Add to playlist"
                          className="p-1.5 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
                        >
                          <PlusCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openReportTrackModal(track);
                          }}
                          aria-label="Report song"
                          title="Report mismatched or fake song"
                          className="p-1.5 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>

                        {/* Remove Track Button for user custom playlists */}
                        {isUserCustomPlaylist && activePlaylist && (
                          <button
                            onClick={() => removeTrackFromPlaylist(activePlaylist.id, track.id)}
                            aria-label="Remove from this playlist"
                            title="Remove from this playlist"
                            className="p-1.5 text-zinc-500 hover:text-red-400 md:opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}

                        <span className="hidden sm:inline text-xs text-[#b3b3b3] tabular-nums w-10 text-right">
                          {formatTime(track.duration)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Spootify "Let's find something for your playlist" & Recommendations Module */}
          {isUserCustomPlaylist && activePlaylist && (
            <div className="mt-10 pt-8 border-t border-white/10 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
                    Let&apos;s find something for your playlist
                  </h2>
                  <p className="text-xs md:text-sm text-[#b3b3b3]">
                    Search our catalog or add recommended tracks to expand your playlist.
                  </p>
                </div>

                {/* Inline Spootify Search Box */}
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-[#b3b3b3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={playlistSearchQuery}
                    onChange={(e) => setPlaylistSearchQuery(e.target.value)}
                    placeholder="Search for songs or artists"
                    className="w-full bg-[#242424] hover:bg-[#2a2a2a] focus:bg-[#282828] text-white text-xs pl-9 pr-8 py-2.5 rounded-full border border-transparent focus:border-white/30 outline-none placeholder:text-[#a7a7a7] transition-all"
                  />
                  {playlistSearchQuery && (
                    <button
                      onClick={() => setPlaylistSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#b3b3b3] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Search Results (if typing in inline search) */}
              {playlistSearchQuery.trim() ? (
                <div className="space-y-1 bg-white/[0.02] border border-white/5 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-bold text-[#b3b3b3] uppercase tracking-wider">
                      Search Results
                    </p>
                    {isSearchingCatalogInline && (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#1ed760]">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Searching catalog...</span>
                      </div>
                    )}
                  </div>
                  {inlineSearchResults.length === 0 && !isSearchingCatalogInline ? (
                    <div className="py-6 text-center text-xs text-[#b3b3b3]">
                      No matching songs found for &quot;{playlistSearchQuery}&quot;
                    </div>
                  ) : (
                    inlineSearchResults.map((track: Track) => {
                      const isAdded =
                        viewTracks.some((t) => t.id === track.id) ||
                        justAddedTrackIds.has(track.id);
                      return (
                        <div
                          key={track.id}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-md hover:bg-white/[0.06] transition-colors group"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              onClick={() => playTrack(track, [track])}
                              className="relative w-10 h-10 rounded overflow-hidden shrink-0 bg-[#282828] cursor-pointer"
                            >
                              <img
                                src={getTrackCover(track)}
                                alt={track.title}
                                data-artist={track.artist}
                                data-title={track.title}
                                onError={handleImageFallback}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Play className="w-4 h-4 fill-white text-white" />
                              </div>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {track.title}
                              </p>
                              <p className="text-xs text-[#b3b3b3] truncate">
                                {track.artist} · {track.album}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="hidden sm:inline text-xs text-[#b3b3b3] tabular-nums">
                              {formatTime(track.duration)}
                            </span>
                            <button
                              onClick={() => handleAddTrack(track)}
                              disabled={isAdded}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                isAdded
                                  ? 'bg-[#1ed760]/20 text-[#1ed760] border border-[#1ed760]/40'
                                  : 'border border-white/30 text-white hover:border-white hover:scale-105 active:scale-95'
                              }`}
                            >
                              {isAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                /* Spootify Recommended Songs (with Refresh button) */
                <div className="space-y-3 bg-white/[0.02] border border-white/5 rounded-xl p-4">
                  <div className="flex items-center justify-between pb-1">
                    <div>
                      <h3 className="text-base font-bold text-white tracking-tight">
                        Recommended songs
                      </h3>
                      <p className="text-xs text-[#b3b3b3]">
                        Based on trending hits and what goes well with this mix
                      </p>
                    </div>

                    <button
                      onClick={() => setRecommendationSeed((s) => s + 1)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-bold text-white transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    {activeRecommendations.map((track) => {
                      const isAdded =
                        viewTracks.some((t) => t.id === track.id) ||
                        justAddedTrackIds.has(track.id);
                      return (
                        <div
                          key={track.id}
                          className="flex items-center justify-between gap-3 p-2 rounded-md hover:bg-white/[0.06] transition-colors group"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              onClick={() => playTrack(track, [track])}
                              className="relative w-10 h-10 rounded overflow-hidden shrink-0 bg-[#282828] cursor-pointer"
                            >
                              <img
                                src={getTrackCover(track)}
                                alt={track.title}
                                data-artist={track.artist}
                                data-title={track.title}
                                onError={handleImageFallback}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Play className="w-4 h-4 fill-white text-white" />
                              </div>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {track.title}
                              </p>
                              <p className="text-xs text-[#b3b3b3] truncate">
                                {track.artist} · {track.album}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="hidden sm:inline text-xs text-[#b3b3b3] tabular-nums">
                              {formatTime(track.duration)}
                            </span>
                            <button
                              onClick={() => handleAddTrack(track)}
                              disabled={isAdded}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                isAdded
                                  ? 'bg-[#1ed760]/20 text-[#1ed760] border border-[#1ed760]/40'
                                  : 'border border-white/30 text-white hover:border-white hover:scale-105 active:scale-95'
                              }`}
                            >
                              {isAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ================= ARTIST DISCOGRAPHY VIEW =================
  if (currentView === 'artist' && selectedArtist) {
    const preTracks: Track[] = selectedArtist.songs.map((s) => ({
      id: `artist-${selectedArtist.id}-${s.id}`,
      title: s.title,
      artist: selectedArtist.name,
      album: s.album || 'Single',
      duration: s.duration,
      coverUrl: s.coverUrl || selectedArtist.imageUrl,
      isLossless: true,
      audioUrl: s.audioUrl || undefined,
      youtubeId: s.youtubeId || undefined,
      genre: selectedArtist.region || 'Pop',
      bpm: 120,
      year: Number(s.year) || 2024,
      bitrate: '320 kbps MP3',
    }));

    // Deduplicate pre-curated tracks + dynamically fetched live tracks
    const allArtistTracks: Track[] = deduplicateOriginalTracks([
      ...preTracks,
      ...artistLiveTracks,
    ]);

    const isAllOffline = isPlaylistOfflineAvailable(allArtistTracks, downloadedTrackIds);
    const isPlayingThisArtist =
      isPlaying && currentTrack && allArtistTracks.some((t) => t.id === currentTrack.id);

    const handleLoadFullDiscography = async () => {
      setIsLoadingLiveArtistTracks(true);
      try {
        const live = await clientFallbackSearch(selectedArtist.name);
        const filtered = live.filter((t) => {
          const tArtist = (t.artist || '').toLowerCase();
          const sArtist = (selectedArtist.name || '').toLowerCase();
          return tArtist.includes(sArtist) || sArtist.includes(tArtist);
        });
        setArtistLiveTracks(filtered);
        showToast(`Loaded ${filtered.length} songs by ${selectedArtist.name}`);
      } catch {
        showToast('Could not load additional songs');
      } finally {
        setIsLoadingLiveArtistTracks(false);
      }
    };

    return (
      <div className="min-h-full pb-36 bg-[#121212] select-none text-white">
        {/* Sticky Mobile/Desktop Header with Back Button */}
        <div className="sticky top-0 z-30 px-4 py-3 bg-black/60 backdrop-blur-xl border-b border-white/10 flex items-center justify-between">
          <button
            onClick={() => {
              setCurrentView('home');
              setArtistLiveTracks([]);
            }}
            className="flex items-center gap-2 text-xs font-bold text-zinc-300 hover:text-white transition-colors cursor-pointer p-1.5 rounded-full hover:bg-white/10"
            aria-label="Back to home"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Back to Home</span>
          </button>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-400">
              {allArtistTracks.length} Songs Listed
            </span>
          </div>
        </div>

        {/* Hero Banner */}
        <div className="relative p-6 sm:p-8 bg-gradient-to-b from-[#242424] via-[#1a1a1a] to-[#121212] border-b border-white/5">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 max-w-5xl mx-auto">
            <div className="w-36 h-36 sm:w-48 sm:h-48 rounded-full overflow-hidden shadow-2xl shrink-0 ring-4 ring-white/10 bg-[#1e1e1e]">
              <img
                src={selectedArtist.imageUrl || findCoverByArtistOrTitle(selectedArtist.name) || ''}
                alt={selectedArtist.name}
                data-artist={selectedArtist.name}
                onError={handleImageFallback}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-bold text-[#1ed760]">
                <CheckCircle2 className="w-4 h-4 fill-[#1ed760] text-black" />
                <span>Verified Artist</span>
                <span className="text-zinc-500">•</span>
                <span className="text-zinc-300">{selectedArtist.country}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight truncate">
                {selectedArtist.name}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-2xl">
                {selectedArtist.bio}
              </p>
              <div className="flex items-center justify-center sm:justify-start gap-3 pt-1 text-xs text-zinc-300 font-semibold">
                <span>{selectedArtist.monthlyListeners}</span>
                <span>•</span>
                <span className="text-[#1ed760] font-bold">Top Hit: {selectedArtist.topHit}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls Row */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between flex-wrap gap-4 border-b border-white/5">
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (allArtistTracks.length > 0) {
                  if (isPlayingThisArtist) togglePlay();
                  else playTrack(allArtistTracks[0], allArtistTracks);
                }
              }}
              aria-label={`Play all songs by ${selectedArtist.name}`}
              className="w-14 h-14 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              {isPlayingThisArtist ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-1" />
              )}
            </button>

            <button
              onClick={() => {
                if (allArtistTracks.length > 0) {
                  const shuffled = [...allArtistTracks].sort(() => Math.random() - 0.5);
                  playTrack(shuffled[0], shuffled);
                  showToast(`Shuffling all songs by ${selectedArtist.name}`);
                }
              }}
              aria-label="Shuffle Discography"
              title="Shuffle All Songs"
              className="p-3 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <Shuffle className="w-5 h-5" />
            </button>

            <button
              onClick={() => downloadAllInPlaylist(allArtistTracks)}
              aria-label="Make artist discography offline"
              title="Download all songs by this artist for offline listening"
              className={`p-3 rounded-full hover:bg-white/10 transition-colors cursor-pointer ${
                isAllOffline ? 'text-[#1ed760]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Download className="w-5 h-5" />
            </button>

            <button
              onClick={() => toggleSavePlaylist(`playlist-artist-${selectedArtist.id}`)}
              aria-label="Save artist playlist to library"
              title={
                savedPlaylistIds.has(`playlist-artist-${selectedArtist.id}`)
                  ? 'Remove artist playlist from your library'
                  : 'Add artist playlist to your library'
              }
              className={`p-3 rounded-full hover:bg-white/10 transition-colors cursor-pointer ${
                savedPlaylistIds.has(`playlist-artist-${selectedArtist.id}`)
                  ? 'text-[#1ed760]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Heart
                className={`w-5 h-5 ${
                  savedPlaylistIds.has(`playlist-artist-${selectedArtist.id}`)
                    ? 'fill-current text-[#1ed760]'
                    : ''
                }`}
              />
            </button>

            <button
              onClick={() => showToast(`Following ${selectedArtist.name}`)}
              className="px-4 py-1.5 rounded-full border border-white/20 text-xs font-bold text-white hover:border-white transition-colors cursor-pointer"
            >
              Follow
            </button>
          </div>

          <button
            onClick={handleLoadFullDiscography}
            disabled={isLoadingLiveArtistTracks}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-zinc-200 transition-colors cursor-pointer"
          >
            {isLoadingLiveArtistTracks ? (
              <Loader2 className="w-4 h-4 text-[#1ed760] animate-spin" />
            ) : (
              <Globe className="w-4 h-4 text-[#1ed760]" />
            )}
            <span>
              {isLoadingLiveArtistTracks
                ? 'Searching Apple Music Catalog...'
                : 'Load Full Worldwide Discography'}
            </span>
          </button>
        </div>

        {/* Songs Table */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-white tracking-tight">
              Popular Songs by {selectedArtist.name}
            </h2>
            <span className="text-xs text-zinc-400 font-semibold">
              {allArtistTracks.length} tracks available
            </span>
          </div>

          <div className="space-y-1">
            {allArtistTracks.map((song, idx) => {
              const isCurrent = currentTrack?.id === song.id;
              const isLiked = likedTrackIds.has(song.id);
              const isDownloaded = downloadedTrackIds.has(song.id);
              const isDownloading = downloadingTrackIds.has(song.id);

              return (
                <div
                  key={song.id}
                  onClick={() => playTrack(song, allArtistTracks)}
                  className={`flex items-center justify-between gap-3 p-2.5 rounded-xl cursor-pointer transition-colors group ${
                    isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-6 text-center text-xs font-bold text-zinc-500 tabular-nums">
                      {isCurrent && isPlaying ? (
                        <div className="flex items-end justify-center gap-0.5 h-3.5">
                          <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-1" />
                          <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-2" />
                          <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-3" />
                        </div>
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <img
                      src={getTrackCover(song.coverUrl, selectedArtist.name, song.title)}
                      alt={song.title}
                      data-artist={selectedArtist.name}
                      data-title={song.title}
                      onError={handleImageFallback}
                      className="w-10 h-10 rounded-lg object-cover shrink-0 shadow-md bg-zinc-800"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold truncate ${
                          isCurrent ? 'text-[#1ed760]' : 'text-white'
                        }`}
                      >
                        {song.title}
                      </p>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        {song.album} • {selectedArtist.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(song.id);
                      }}
                      aria-label="Like song"
                      className={`p-1.5 transition-colors cursor-pointer ${
                        isLiked ? 'text-[#1ed760]' : 'text-zinc-500 hover:text-white'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleDownloadTrack(song);
                      }}
                      aria-label="Download song offline"
                      className={`p-1.5 transition-colors cursor-pointer ${
                        isDownloaded ? 'text-[#1ed760]' : 'text-zinc-500 hover:text-white'
                      }`}
                    >
                      {isDownloading ? (
                        <Loader2 className="w-4 h-4 text-[#1ed760] animate-spin" />
                      ) : isDownloaded ? (
                        <CheckCircle2 className="w-4 h-4 fill-[#1ed760] text-black" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openAddToPlaylistModal(song);
                      }}
                      aria-label="Add to playlist"
                      title="Add to playlist"
                      className="p-1.5 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openReportTrackModal(song);
                      }}
                      aria-label="Report song"
                      title="Report mismatched or fake song"
                      className="p-1.5 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>

                    <span className="text-xs text-zinc-400 font-mono tabular-nums w-10 text-right">
                      {formatTime(song.duration)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ================= SEARCH & GLOBAL CATALOG VIEW =================
  if (currentView === 'search') {
    const localMatches = searchQuery.trim()
      ? allKnownTracks.filter((t) => {
          const q = searchQuery.toLowerCase();
          return (
            (t.title || '').toLowerCase().includes(q) ||
            (t.artist || '').toLowerCase().includes(q) ||
            (t.album || '').toLowerCase().includes(q) ||
            (t.genre || '').toLowerCase().includes(q)
          );
        })
      : [];

    // Combine global results + local matches without duplicates
    const combinedResults: Track[] = [...globalSearchResults];
    for (const local of localMatches) {
      if (
        !combinedResults.some(
          (r) =>
            r.title.toLowerCase() === local.title.toLowerCase() &&
            r.artist.toLowerCase() === local.artist.toLowerCase()
        )
      ) {
        combinedResults.push(local);
      }
    }

    const topResult = combinedResults[0];
    const topFourSongs = combinedResults.slice(0, 4);

    return (
      <div className="px-4 md:px-6 pt-3 md:pt-5 pb-36 space-y-6 min-h-full">
        {/* Spootify Mobile Search Header + Sticky White Search Input (< md) */}
        <div className="md:hidden space-y-3">
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2.5">
              {renderMobileAvatarButton()}
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-white tracking-tight">
                  Search
                </h1>
              </div>
            </div>
            <button
              onClick={() => setIsEqualizerOpen(true)}
              aria-label="Audio Settings"
              className="w-9 h-9 flex items-center justify-center text-white/85"
            >
              <Sliders className="w-5 h-5" />
            </button>
          </div>

          {/* Iconic Spootify Mobile Search Input Box */}
          <div className="sticky top-0 z-30 py-1.5 -mx-2 px-2 bg-white/[0.06] backdrop-blur-2xl saturate-150 rounded-xl">
            <div className="h-11 rounded-[8px] bg-white/95 backdrop-blur-md text-[#121212] px-3.5 flex items-center gap-2.5 shadow-lg border border-white/40">
              <Search className="w-5 h-5 text-[#121212] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    performGlobalSearch(searchQuery);
                  }
                }}
                placeholder="What do you want to listen to?"
                aria-label="What do you want to listen to?"
                className="w-full bg-transparent text-sm font-semibold text-[#121212] placeholder-[#535353] outline-none truncate"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="text-[#535353] hover:text-black p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {renderSmartOfflineBanner()}

        {!searchQuery.trim() ? (
          <>
            {/* Quick Search Suggestions */}
            <div className="space-y-2.5">
              <h2 className="text-base md:text-xl font-bold text-white tracking-tight">
                Trending searches
              </h2>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {[
                  'The Weeknd',
                  'Arijit Singh',
                  'Billie Eilish',
                  'Kendrick Lamar',
                  'Daft Punk',
                  'Taylor Swift',
                  'Coldplay',
                  'Jung Kook',
                  'Coke Studio',
                  'Hans Zimmer',
                ].map((term) => (
                  <button
                    key={term}
                    onClick={() => {
                      setSearchQuery(term);
                      performGlobalSearch(term);
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#333333] text-xs font-bold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            {/* Spootify "Browse all" Category Grid (2 Columns on Mobile, 4-6 on Desktop) */}
            <section>
              <h2 className="text-base md:text-xl font-bold text-white tracking-tight mb-3">
                Browse all
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 md:gap-4">
                {GENRES_LIST.map((genre) => (
                  <div
                    key={genre.id}
                    onClick={() => {
                      setSearchQuery(genre.query);
                      performGlobalSearch(genre.query);
                    }}
                    style={{ backgroundColor: genre.bg }}
                    className="relative h-24 sm:h-40 rounded-[6px] p-3.5 overflow-hidden cursor-pointer group transition-transform active:scale-[0.98] md:hover:scale-[1.02]"
                  >
                    <h3 className="text-sm sm:text-lg font-bold text-white tracking-tight leading-snug max-w-[72%]">
                      {genre.name}
                    </h3>
                    <img
                      src={genre.cover}
                      alt={genre.name}
                      className="w-16 h-16 sm:w-24 sm:h-24 object-cover rounded shadow-xl absolute -bottom-1 -right-2 rotate-[25deg] group-hover:scale-105 transition-transform"
                    />
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          <div className="space-y-8">
            {isSearching && combinedResults.length === 0 ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-[#b3b3b3]">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--accent-color)]" />
                <p className="text-sm font-semibold text-white">
                  Searching global music catalog for "{searchQuery}"...
                </p>
              </div>
            ) : combinedResults.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-lg font-bold text-white mb-1">
                  No results found for "{searchQuery}"
                </p>
                <p className="text-sm text-[#b3b3b3]">
                  Please make sure your words are spelled correctly, or try different keywords.
                </p>
              </div>
            ) : (
              <>
                {/* Top Result + Top Songs 2-Column Spootify Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
                  {/* Top Result Card */}
                  {topResult && (
                    <div className="space-y-3">
                      <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
                        Top result
                      </h2>
                      <div
                        onClick={() => playTrack(topResult, combinedResults)}
                        className="relative bg-[#181818] hover:bg-[#282828] transition-colors p-5 rounded-lg cursor-pointer group flex flex-col justify-between h-[210px] md:h-[230px]"
                      >
                        <img
                          src={getTrackCover(topResult.coverUrl)}
                          alt={topResult.title}
                          onError={handleImageFallback}
                          className="w-20 h-20 md:w-24 md:h-24 rounded-md object-cover shadow-xl bg-[#282828]"
                        />
                        <div>
                          <h3 className="text-xl md:text-2xl font-black text-white truncate mt-3">
                            {topResult.title}
                          </h3>
                          <p className="text-sm text-[#b3b3b3] truncate mt-1">
                            Song ·{' '}
                            <span className="text-white font-semibold">
                              {topResult.artist}
                            </span>{' '}
                            · {formatTime(topResult.duration)}
                          </p>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openReportTrackModal(topResult);
                          }}
                          aria-label="Report song"
                          title="Report mismatched or fake song"
                          className="w-8 h-8 rounded-full bg-black/50 text-[#b3b3b3] hover:text-white hover:bg-black/75 flex items-center justify-center absolute top-3 right-3 md:opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            playTrack(topResult, combinedResults);
                          }}
                          aria-label={`Play ${topResult.title}`}
                          className="w-12 h-12 rounded-full bg-[var(--accent-color)] text-black flex items-center justify-center shadow-2xl absolute bottom-5 right-5 md:opacity-0 md:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all hover:scale-105 cursor-pointer"
                        >
                          {currentTrack?.id === topResult.id && isPlaying ? (
                            <Pause className="w-5 h-5 fill-current" />
                          ) : (
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Top 4 Songs List */}
                  <div className="space-y-3 min-w-0 overflow-hidden">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
                        Songs
                      </h2>
                      {isSearching && (
                        <span className="text-xs text-[#b3b3b3] flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-color)]" />
                          Updating global matches...
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      {topFourSongs.map((track) => {
                        const isCurrent = currentTrack?.id === track.id;
                        const isLiked = likedTrackIds.has(track.id);
                        return (
                          <div
                            key={track.id}
                            onClick={() => playTrack(track, combinedResults)}
                            className={`flex items-center justify-between gap-3 p-2 rounded-md cursor-pointer group transition-colors ${
                              isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.08]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative w-11 h-11 md:w-10 md:h-10 rounded-[4px] overflow-hidden shrink-0 bg-[#282828]">
                                <img
                                  src={getTrackCover(track)}
                                  alt={track.title}
                                  data-artist={track.artist}
                                  data-title={track.title}
                                  onError={handleImageFallback}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm font-medium truncate ${
                                    isCurrent
                                      ? 'text-[var(--accent-color)]'
                                      : 'text-white'
                                  }`}
                                >
                                  {track.title}
                                </p>
                                <p className="text-xs text-[#b3b3b3] truncate">
                                  {track.artist}
                                </p>
                              </div>
                            </div>

                            <div
                              className="flex items-center gap-2 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() => toggleLike(track.id)}
                                aria-label="Like song"
                                className={`p-1.5 transition-opacity cursor-pointer ${
                                  isLiked
                                    ? 'text-[var(--accent-color)] opacity-100'
                                    : 'text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white'
                                }`}
                              >
                                <Heart
                                  className={`w-4 h-4 ${
                                    isLiked ? 'fill-current' : ''
                                  }`}
                                />
                              </button>
                              <button
                                onClick={() => addToQueue(track)}
                                aria-label="Add to queue"
                                title="Add to queue"
                                className="p-1.5 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
                              >
                                <ListPlus className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openAddToPlaylistModal(track);
                                }}
                                aria-label="Add to playlist"
                                title="Add to playlist"
                                className="p-1.5 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
                              >
                                <PlusCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openReportTrackModal(track);
                                }}
                                aria-label="Report song"
                                title="Report mismatched or fake song"
                                className="p-1.5 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
                              >
                                <Flag className="w-3.5 h-3.5" />
                              </button>
                              <span className="hidden sm:inline text-xs text-[#b3b3b3] tabular-nums w-10 text-right">
                                {formatTime(track.duration)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* All Matching Global Catalog Songs */}
                {combinedResults.length > 4 && (
                  <section className="space-y-3 pt-2">
                    <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
                      More Results
                    </h2>
                    <div className="space-y-0.5">
                      {combinedResults.slice(4).map((track, idx) => {
                        const isCurrent = currentTrack?.id === track.id;
                        const isLiked = likedTrackIds.has(track.id);
                        const isDownloaded = downloadedTrackIds.has(track.id);
                        return (
                          <div
                            key={track.id}
                            onClick={() => playTrack(track, combinedResults)}
                            className={`grid grid-cols-[1fr_auto] md:grid-cols-[32px_2fr_1.2fr_110px] gap-3 md:gap-4 items-center px-2.5 md:px-3 py-2 rounded-md cursor-pointer group transition-colors ${
                              isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.07]'
                            }`}
                          >
                            <span className="hidden md:block text-xs text-[#b3b3b3] tabular-nums text-center">
                              {idx + 5}
                            </span>
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={getTrackCover(track.coverUrl)}
                                alt={track.title}
                                onError={handleImageFallback}
                                className="w-11 h-11 md:w-10 md:h-10 rounded-[4px] object-cover shrink-0 bg-[#282828]"
                              />
                              <div className="min-w-0">
                                <p
                                  className={`text-sm font-medium truncate ${
                                    isCurrent
                                      ? 'text-[var(--accent-color)]'
                                      : 'text-white'
                                  }`}
                                >
                                  {track.title}
                                </p>
                                <p className="text-xs text-[#b3b3b3] truncate">
                                  {track.artist}
                                </p>
                              </div>
                            </div>
                            <span className="hidden md:block text-xs text-[#b3b3b3] truncate">
                              {track.album}
                            </span>
                            <div
                              className="flex items-center justify-end gap-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() => toggleDownloadTrack(track)}
                                aria-label="Download offline"
                                title="Download offline"
                                className={`p-1.5 cursor-pointer ${
                                  isDownloaded
                                    ? 'text-[var(--accent-color)]'
                                    : 'text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white'
                                }`}
                              >
                                <Download className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => toggleLike(track.id)}
                                aria-label="Like song"
                                className={`p-1.5 cursor-pointer ${
                                  isLiked
                                    ? 'text-[var(--accent-color)]'
                                    : 'text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white'
                                }`}
                              >
                                <Heart
                                  className={`w-4 h-4 ${
                                    isLiked ? 'fill-current' : ''
                                  }`}
                                />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openAddToPlaylistModal(track);
                                }}
                                aria-label="Add to playlist"
                                title="Add to playlist"
                                className="p-1.5 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
                              >
                                <PlusCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openReportTrackModal(track);
                                }}
                                aria-label="Report song"
                                title="Report mismatched or fake song"
                                className="p-1.5 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
                              >
                                <Flag className="w-3.5 h-3.5" />
                              </button>
                              <span className="hidden sm:inline text-xs text-[#b3b3b3] tabular-nums w-10 text-right">
                                {formatTime(track.duration)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  // ================= SPOOTIFY HOME VIEW =================
  const displayedTracks = getFilteredTracks();
  const quickAccessPlaylists = allCombinedPlaylists.slice(0, 5);
  const likedTracksList = allKnownTracks.filter((t) => likedTrackIds.has(t.id));
  const isPlayingLiked =
    isPlaying &&
    currentTrack &&
    currentView === 'liked' &&
    likedTracksList.some((t) => t.id === currentTrack.id);

  // Build 6-item Spootify Quick Access grid with "Liked Songs" in the middle row (index 2)
  const quickAccessItems = [
    ...quickAccessPlaylists.slice(0, 2).map((pl) => ({ type: 'playlist' as const, pl })),
    { type: 'liked' as const },
    ...quickAccessPlaylists.slice(2, 5).map((pl) => ({ type: 'playlist' as const, pl })),
  ];

  return (
    <div className="min-h-full pb-36 md:pb-28 bg-gradient-to-b from-[#1e3226]/40 via-[#121212]/90 to-[#121212] px-4 md:px-6 pt-0 md:pt-4 space-y-6 md:space-y-8">
      {/* Exact Spootify Sticky Translucent Filter Header (Avatar + All/Music/Lossless/Offline Pills) */}
      <div className="sticky top-0 z-30 -mx-4 md:mx-0 px-4 md:px-0 py-3 md:py-0.5 bg-[#121212]/75 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 shrink-0">
          {renderMobileAvatarButton()}
          {[
            { id: 'all', label: 'All' },
            { id: 'music', label: 'Music' },
            { id: 'hifi', label: 'Lossless' },
            { id: 'offline', label: 'Offline' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setHomeFilter(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                homeFilter === tab.id
                  ? 'bg-[#1ed760] md:bg-white text-black font-semibold'
                  : 'bg-white/[0.10] text-white hover:bg-white/[0.16]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          <button
            onClick={() => setIsApkModalOpen(true)}
            aria-label="Download Android APK"
            className="flex px-2.5 md:px-3 py-1 md:py-1.5 rounded-full bg-[#1ed760]/15 border border-[#1ed760]/30 hover:bg-[#1ed760]/25 text-[11px] md:text-xs font-bold text-[#1ed760] whitespace-nowrap shrink-0 items-center gap-1 transition-colors cursor-pointer"
          >
            <Smartphone className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#1ed760]" />
            <span>APK</span>
          </button>

          <button
            onClick={() => setIsAIDiscoveryOpen(true)}
            className="hidden sm:flex px-3.5 py-1.5 rounded-full bg-white/[0.10] hover:bg-white/[0.16] text-xs font-semibold text-white whitespace-nowrap shrink-0 items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Disc3 className="w-3.5 h-3.5 text-[var(--accent-color)]" />
            <span>AI DJ</span>
          </button>
        </div>
      </div>

      {renderSmartOfflineBanner()}

      {/* Exact Spootify 6-Card Quick Access Top Grid (2x3 on Mobile, 3x2 on Desktop, with Liked Songs in the Middle) */}
      <section aria-label="Quick Access">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 md:gap-2.5">
          {quickAccessItems.map((item, idx) => {
            if (item.type === 'liked') {
              return (
                <div
                  key="quick-liked-songs"
                  onClick={() => setCurrentView('liked')}
                  className="h-14 bg-white/[0.09] hover:bg-white/[0.16] backdrop-blur-md rounded-[4px] overflow-hidden flex items-center justify-between pr-2 sm:pr-3 cursor-pointer group card-interactive"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <div className="w-14 h-14 bg-gradient-to-br from-[#450af5] via-[#8e8ee5] to-[#c4efd9] flex items-center justify-center shrink-0 shadow-md">
                      <Heart className="w-6 h-6 text-white fill-current" />
                    </div>
                    <span className="text-[12px] sm:text-sm font-bold text-white line-clamp-2 leading-tight">
                      Liked Songs
                    </span>
                  </div>

                  {isPlayingLiked && (
                    <div className="sm:hidden flex items-end gap-0.5 h-3.5 mr-1 shrink-0">
                      <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-1" />
                      <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-2" />
                      <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-3" />
                    </div>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (likedTracksList.length > 0) {
                        if (isPlayingLiked) togglePlay();
                        else playTrack(likedTracksList[0], likedTracksList);
                      } else {
                        setCurrentView('liked');
                      }
                    }}
                    aria-label="Play Liked Songs"
                    className={`hidden sm:flex w-10 h-10 rounded-full bg-[var(--accent-color)] text-black items-center justify-center shadow-lg transition-all shrink-0 hover:scale-105 cursor-pointer ${
                      isPlayingLiked
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {isPlayingLiked ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
              );
            }

            const pl = item.pl;
            const plTracks = pl.tracks || [];
            const isOffline = isPlaylistOfflineAvailable(plTracks, downloadedTrackIds);
            const isPlayingThis =
              isPlaying &&
              currentTrack &&
              (selectedPlaylist
                ? selectedPlaylist.id === pl.id
                : idx === 0 && plTracks.some((t) => t.id === currentTrack.id));

            return (
              <div
                key={pl.id}
                onClick={() => handleOpenPlaylist(pl)}
                className="h-14 bg-white/[0.09] hover:bg-white/[0.16] backdrop-blur-md rounded-[4px] overflow-hidden flex items-center justify-between pr-2 sm:pr-3 cursor-pointer group card-interactive"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  <div className="w-14 h-14 shrink-0 overflow-hidden shadow-md">
                    <PlaylistCover playlist={pl} eager />
                  </div>
                  <div className="min-w-0 flex-1 py-1">
                    <span className="text-[12px] sm:text-[13px] font-bold text-white truncate leading-tight block">
                      {pl.name}
                    </span>
                  </div>
                </div>

                {isPlayingThis && (
                  <div className="sm:hidden flex items-end gap-0.5 h-3.5 mr-1 shrink-0">
                    <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-1" />
                    <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-2" />
                    <span className="w-0.5 bg-[#1ed760] rounded-full eq-bar-3" />
                  </div>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (plTracks.length > 0) {
                      if (isPlayingThis) togglePlay();
                      else playTrack(plTracks[0], plTracks);
                    }
                  }}
                  aria-label={`Play ${pl.name}`}
                  className={`hidden sm:flex w-10 h-10 rounded-full bg-[var(--accent-color)] text-black items-center justify-center shadow-lg transition-all shrink-0 hover:scale-105 cursor-pointer ${
                    isPlayingThis
                      ? 'opacity-100'
                      : 'opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {isPlayingThis ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personalized Recommendations Shelf */}
      {recommendedTracks.length > 0 && (
        <section className="space-y-3" aria-label="Made For You">
          <div className="flex items-end justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Made For {currentUser?.displayName ? currentUser.displayName.split(' ')[0] : 'You'}
            </h2>
          </div>

          <div className="flex overflow-x-auto no-scrollbar gap-3.5 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
            {recommendedTracks.slice(0, 6).map((track) => {
              const isCurrent = currentTrack?.id === track.id;
              const isDownloaded = downloadedTrackIds.has(track.id);
              const isDownloading = downloadingTrackIds.has(track.id);

              return (
                <div
                  key={`rec-${track.id}`}
                  onClick={() => playTrack(track, recommendedTracks)}
                  className="w-[146px] shrink-0 md:w-auto md:p-3 rounded-md md:bg-[#181818]/60 md:hover:bg-[#282828] transition-colors cursor-pointer group"
                >
                  <div className="relative aspect-square rounded-[6px] overflow-hidden mb-2 md:mb-3 shadow-lg bg-[#242424]">
                    <img
                      src={getTrackCover(track)}
                      alt={track.title}
                      data-artist={track.artist}
                      data-title={track.title}
                      onError={handleImageFallback}
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        playTrack(track, recommendedTracks);
                      }}
                      aria-label={`Play ${track.title}`}
                      className={`hidden md:flex w-11 h-11 rounded-full bg-[var(--accent-color)] text-black items-center justify-center shadow-2xl absolute bottom-2 right-2 transition-all duration-200 hover:scale-105 cursor-pointer ${
                        isCurrent && isPlaying
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>

                  <h3
                    className={`text-[13px] md:text-sm font-bold truncate mb-0.5 ${
                      isCurrent ? 'text-[var(--accent-color)]' : 'text-white'
                    }`}
                  >
                    {track.title}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-[#b3b3b3] truncate">
                    {isDownloading ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#1ed760] animate-spin shrink-0" />
                    ) : isDownloaded ? (
                      <CheckCircle2 className="w-3.5 h-3.5 fill-[#1ed760] text-black shrink-0" />
                    ) : null}
                    <span className="truncate">{track.artist}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openReportTrackModal(track);
                      }}
                      aria-label="Report song"
                      title="Report mismatched or fake song"
                      className="ml-auto p-1 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity shrink-0 cursor-pointer"
                    >
                      <Flag className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Playlists Shelf */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight hover:underline cursor-pointer">
            Featured Playlists
          </h2>
        </div>

        <div className="flex overflow-x-auto no-scrollbar gap-3.5 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
          {allCombinedPlaylists.slice(0, 10).map((pl, idx) => {
            const plTracks = pl.tracks || [];
            const isPlayingThis =
              isPlaying &&
              currentTrack &&
              (selectedPlaylist
                ? selectedPlaylist.id === pl.id
                : idx === 0 && plTracks.some((t) => t.id === currentTrack.id));

            return (
              <div
                key={pl.id}
                onClick={() => handleOpenPlaylist(pl)}
                className="w-[146px] shrink-0 md:w-auto md:p-3 rounded-md md:bg-[#181818]/60 md:hover:bg-[#282828] transition-colors cursor-pointer group"
              >
                <div className="relative aspect-square rounded-[6px] overflow-hidden mb-2 md:mb-3 shadow-lg bg-[#242424]">
                  <PlaylistCover playlist={pl} />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (plTracks.length > 0) {
                        if (isPlayingThis) togglePlay();
                        else playTrack(plTracks[0], plTracks);
                      }
                    }}
                    aria-label={`Play ${pl.name}`}
                    className={`hidden md:flex w-11 h-11 rounded-full bg-[var(--accent-color)] text-black items-center justify-center shadow-2xl absolute bottom-2 right-2 transition-all duration-200 hover:scale-105 cursor-pointer ${
                      isPlayingThis
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                    }`}
                  >
                    {isPlayingThis ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
                <h3 className="text-[13px] md:text-sm font-bold text-white truncate mb-0.5">
                  {pl.name}
                </h3>
                <p className="text-xs text-[#b3b3b3] line-clamp-2 leading-snug">
                  {pl.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Created by users (Public User-Created Playlists Section) */}
      {publicPlaylists.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight hover:underline cursor-pointer">
                Created by users
              </h2>
              <p className="text-xs text-[#b3b3b3] mt-0.5">
                Playlists created by users. Add to your library or make them offline with one tap.
              </p>
            </div>
            <span className="text-xs font-bold text-[#b3b3b3] shrink-0">
              {publicPlaylists.length} playlists
            </span>
          </div>

          <div className="flex overflow-x-auto no-scrollbar gap-3.5 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
            {publicPlaylists.map((pl) => {
              const plTracks = pl.tracks || [];
              const isOffline = isPlaylistOfflineAvailable(plTracks, downloadedTrackIds);
              const isSavedInLibrary = savedPlaylistIds.has(pl.id);
              const isPlayingThis =
                isPlaying &&
                currentTrack &&
                (selectedPlaylist ? selectedPlaylist.id === pl.id : plTracks.some((t) => t.id === currentTrack.id));

              return (
                <div
                  key={pl.id}
                  onClick={() => handleOpenPlaylist(pl)}
                  className="w-[146px] shrink-0 md:w-auto md:p-3 rounded-md md:bg-[#181818]/60 md:hover:bg-[#282828] transition-colors cursor-pointer group"
                >
                  <div className="relative aspect-square rounded-[6px] overflow-hidden mb-2 md:mb-3 shadow-lg bg-[#242424]">
                    <PlaylistCover playlist={pl} />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (plTracks.length > 0) {
                          if (isPlayingThis) togglePlay();
                          else playTrack(plTracks[0], plTracks);
                        }
                      }}
                      aria-label={`Play ${pl.name}`}
                      className={`hidden md:flex w-11 h-11 rounded-full bg-[var(--accent-color)] text-black items-center justify-center shadow-2xl absolute bottom-2 right-2 transition-all duration-200 hover:scale-105 cursor-pointer ${
                        isPlayingThis
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                      }`}
                    >
                      {isPlayingThis ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>
                  <h3 className="text-[13px] md:text-sm font-bold text-white truncate mb-0.5">
                    {pl.name}
                  </h3>
                  <p className="text-xs text-[#b3b3b3] line-clamp-2 leading-snug">
                    {pl.description || `Created by ${pl.author || 'User'}`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Focus, Mood & Throwback Decades Shelf */}
      {allCombinedPlaylists.length > 10 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight hover:underline cursor-pointer">
              Focus, Mood & Decades
            </h2>
          </div>

          <div className="flex overflow-x-auto no-scrollbar gap-3.5 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
            {allCombinedPlaylists.slice(10).map((pl) => {
              const plTracks = pl.tracks || [];
              const isPlayingThis =
                isPlaying &&
                currentTrack &&
                (selectedPlaylist ? selectedPlaylist.id === pl.id : false);

              return (
                <div
                  key={pl.id}
                  onClick={() => handleOpenPlaylist(pl)}
                  className="w-[146px] shrink-0 md:w-auto md:p-3 rounded-md md:bg-[#181818]/60 md:hover:bg-[#282828] transition-colors cursor-pointer group"
                >
                  <div className="relative aspect-square rounded-[6px] overflow-hidden mb-2 md:mb-3 shadow-lg bg-[#242424]">
                    <PlaylistCover playlist={pl} />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (plTracks.length > 0) {
                          if (isPlayingThis) togglePlay();
                          else playTrack(plTracks[0], plTracks);
                        }
                      }}
                      aria-label={`Play ${pl.name}`}
                      className={`hidden md:flex w-11 h-11 rounded-full bg-[var(--accent-color)] text-black items-center justify-center shadow-2xl absolute bottom-2 right-2 transition-all duration-200 hover:scale-105 cursor-pointer ${
                        isPlayingThis
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                      }`}
                    >
                      {isPlayingThis ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>
                  <h3 className="text-[13px] md:text-sm font-bold text-white truncate mb-0.5">
                    {pl.name}
                  </h3>
                  <p className="text-xs text-[#b3b3b3] line-clamp-2 leading-snug">
                    {pl.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Latest Worldwide Releases — Auto-Updated Live Catalog */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Latest Releases
          </h2>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAIDiscoveryOpen(true)}
              className="px-3 py-1.5 rounded-full bg-[#1ed760] text-black text-xs font-bold hover:scale-105 transition-transform cursor-pointer"
            >
              Find Songs
            </button>
            <button
              onClick={() => refreshLatestGlobalSongs()}
              disabled={isAutoUpdatingCatalog}
              className="px-3 py-1.5 rounded-full bg-[#242424] hover:bg-[#333333] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#1ed760] ${
                  isAutoUpdatingCatalog ? 'animate-spin' : ''
                }`}
              />
              {isAutoUpdatingCatalog ? 'Syncing...' : 'Sync Latest'}
            </button>
          </div>
        </div>

        <div className="flex overflow-x-auto no-scrollbar gap-3.5 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
          {(autoNewReleases.length > 0 ? autoNewReleases : (latestGlobalTracks.length > 0 ? latestGlobalTracks : displayedTracks))
            .slice(0, 16)
            .map((track) => {
              const isCurrent = currentTrack?.id === track.id;
              const isDownloaded = downloadedTrackIds.has(track.id);
              const queueSource =
                autoNewReleases.length > 0
                  ? autoNewReleases
                  : (latestGlobalTracks.length > 0 ? latestGlobalTracks : displayedTracks);

              return (
                <div
                  key={`latest-${track.id}`}
                  onClick={() => playTrack(track, queueSource)}
                  className="w-[146px] shrink-0 md:w-auto md:p-3 rounded-md md:bg-[#181818]/60 md:hover:bg-[#282828] transition-colors cursor-pointer group"
                >
                  <div className="relative aspect-square rounded-[6px] overflow-hidden mb-2 md:mb-3 shadow-lg bg-[#242424]">
                    <img
                      src={getTrackCover(track)}
                      alt={track.title}
                      data-artist={track.artist}
                      data-title={track.title}
                      onError={handleImageFallback}
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        playTrack(track, queueSource);
                      }}
                      aria-label={`Play ${track.title}`}
                      className={`hidden md:flex w-11 h-11 rounded-full bg-[var(--accent-color)] text-black items-center justify-center shadow-2xl absolute bottom-2 right-2 transition-all duration-200 hover:scale-105 cursor-pointer ${
                        isCurrent && isPlaying
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>

                  <h3
                    className={`text-[13px] md:text-sm font-bold truncate mb-0.5 ${
                      isCurrent ? 'text-[var(--accent-color)]' : 'text-white'
                    }`}
                  >
                    {track.title}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-[#b3b3b3] truncate">
                    {isDownloaded && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-color)] shrink-0" />
                    )}
                    <span className="truncate">{track.artist}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openReportTrackModal(track);
                      }}
                      aria-label="Report song"
                      title="Report mismatched or fake song"
                      className="ml-auto p-1 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity shrink-0 cursor-pointer"
                    >
                      <Flag className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </section>

      {/* Central Community Overall Top Songs (Organized Centrally based on all users' plays, favorites & repeats) */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Top Songs
          </h2>
          <span className="text-xs font-bold text-[#b3b3b3]">
            {(centralTopTracks.length > 0 ? centralTopTracks : displayedTracks).length} tracks
          </span>
        </div>

        <div className="flex overflow-x-auto no-scrollbar gap-3.5 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
          {(centralTopTracks.length > 0 ? centralTopTracks : displayedTracks).map((track) => {
            const isCurrent = currentTrack?.id === track.id;
            const isDownloaded = downloadedTrackIds.has(track.id);
            const queueSource = centralTopTracks.length > 0 ? centralTopTracks : displayedTracks;

            return (
              <div
                key={`top-${track.id}`}
                onClick={() => playTrack(track, queueSource)}
                className="w-[146px] shrink-0 md:w-auto md:p-3 rounded-md md:bg-[#181818]/60 md:hover:bg-[#282828] transition-colors cursor-pointer group"
              >
                <div className="relative aspect-square rounded-[6px] overflow-hidden mb-2 md:mb-3 shadow-lg bg-[#242424]">
                  <img
                    src={getTrackCover(track)}
                    alt={track.title}
                    data-artist={track.artist}
                    data-title={track.title}
                    onError={handleImageFallback}
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playTrack(track, queueSource);
                    }}
                    aria-label={`Play ${track.title}`}
                    className={`hidden md:flex w-11 h-11 rounded-full bg-[var(--accent-color)] text-black items-center justify-center shadow-2xl absolute bottom-2 right-2 transition-all duration-200 hover:scale-105 cursor-pointer ${
                      isCurrent && isPlaying
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>
                </div>

                <h3
                  className={`text-[13px] md:text-sm font-bold truncate mb-0.5 ${
                    isCurrent ? 'text-[var(--accent-color)]' : 'text-white'
                  }`}
                >
                  {track.title}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-[#b3b3b3] truncate">
                  {track.explicit && (
                    <span className="inline-flex items-center justify-center px-1 h-3.5 text-[9px] font-bold bg-[#a7a7a7] text-[#121212] rounded-[2px] shrink-0">
                      E
                    </span>
                  )}
                  {isDownloaded && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-color)] shrink-0" />
                  )}
                  <span className="truncate">{track.artist}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openReportTrackModal(track);
                    }}
                    aria-label="Report song"
                    title="Report mismatched or fake song"
                    className="ml-auto p-1 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity shrink-0 cursor-pointer"
                  >
                    <Flag className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Worldwide Charts Explorer (Any Genre on Earth) */}
      <section className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <Globe className="w-5 h-5 text-[var(--accent-color)]" />
              Charts & Regional Hits
            </h2>
            <p className="text-xs text-[#b3b3b3]">
              Stream live regional and genre charts directly from the global catalog
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
          {CHART_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() =>
                setActiveChartCategory(activeChartCategory === cat.id ? '' : cat.id)
              }
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeChartCategory === cat.id
                  ? 'bg-[var(--accent-color)] text-black'
                  : 'bg-[#242424] text-white hover:bg-[#333333]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {isLoadingCharts && (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#b3b3b3]">
            <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-color)]" />
            Loading live chart tracks...
          </div>
        )}

        {!isLoadingCharts && chartTracks.length > 0 && (
          <div className="flex overflow-x-auto no-scrollbar gap-3.5 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
            {chartTracks.slice(0, 12).map((track) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  onClick={() => playTrack(track, chartTracks)}
                  className="w-[146px] shrink-0 md:w-auto md:p-3 rounded-md md:bg-[#181818]/80 md:hover:bg-[#282828] transition-colors cursor-pointer group"
                >
                  <div className="relative aspect-square rounded-[6px] overflow-hidden mb-2 md:mb-3 shadow-lg bg-[#242424]">
                    <img
                      src={getTrackCover(track)}
                      alt={track.title}
                      data-artist={track.artist}
                      data-title={track.title}
                      onError={handleImageFallback}
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        playTrack(track, chartTracks);
                      }}
                      className="hidden md:flex w-11 h-11 rounded-full bg-[var(--accent-color)] text-black items-center justify-center shadow-2xl absolute bottom-2 right-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all hover:scale-105 cursor-pointer"
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>
                  <h3 className="text-[13px] md:text-sm font-bold text-white truncate mb-0.5">
                    {track.title}
                  </h3>
                  <div className="flex items-center justify-between gap-1.5">
                    <p className="text-xs text-[#b3b3b3] truncate">{track.artist}</p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openReportTrackModal(track);
                      }}
                      aria-label="Report song"
                      title="Report mismatched or fake song"
                      className="p-1 text-[#b3b3b3] md:opacity-0 group-hover:opacity-100 hover:text-white transition-opacity shrink-0 cursor-pointer"
                    >
                      <Flag className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Official Artist Playlists with Every Artist's Picture as their Logo */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight hover:underline cursor-pointer">
            Artist Playlists
          </h2>
          <span className="text-xs font-bold text-[#b3b3b3] shrink-0">
            {WORLD_ARTIST_PLAYLISTS.length} artists
          </span>
        </div>

        <div className="flex overflow-x-auto no-scrollbar gap-3.5 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
          {WORLD_ARTIST_PLAYLISTS.map((pl) => {
            const plTracks = pl.tracks || [];
            const isSavedInLibrary = savedPlaylistIds.has(pl.id);
            const isPlayingThis =
              isPlaying &&
              currentTrack &&
              (selectedPlaylist
                ? selectedPlaylist.id === pl.id
                : plTracks.some((t) => t.id === currentTrack.id));

            return (
              <div
                key={pl.id}
                onClick={() => handleOpenPlaylist(pl)}
                className="w-[150px] shrink-0 md:w-auto md:p-3 rounded-xl md:bg-[#181818]/60 md:hover:bg-[#252525] transition-all cursor-pointer group border border-white/5 hover:border-white/15 shadow-lg"
              >
                <div className="relative aspect-square rounded-lg overflow-hidden mb-2.5 shadow-md bg-[#242424]">
                  {/* Artist's actual picture on their playlist logo */}
                  <img
                    src={getTrackCover(pl.coverUrl, pl.name.replace(/^This Is\s+/i, ''), pl.name)}
                    alt={pl.name}
                    data-artist={pl.name.replace(/^This Is\s+/i, '')}
                    onError={handleImageFallback}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (plTracks.length > 0) {
                        if (isPlayingThis) togglePlay();
                        else playTrack(plTracks[0], plTracks);
                      }
                    }}
                    aria-label={`Play ${pl.name}`}
                    className={`w-11 h-11 rounded-full bg-[var(--accent-color)] text-black flex items-center justify-center shadow-2xl absolute bottom-2 right-2 transition-all duration-200 hover:scale-110 cursor-pointer ${
                      isPlayingThis
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                    }`}
                  >
                    {isPlayingThis ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <h3 className="text-[13px] md:text-sm font-bold text-white truncate">
                    {pl.name}
                  </h3>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSavePlaylist(pl.id);
                    }}
                    aria-label={isSavedInLibrary ? 'Remove from library' : 'Save to library'}
                    className={`p-1 transition-colors cursor-pointer ${
                      isSavedInLibrary ? 'text-[#1ed760]' : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isSavedInLibrary ? 'fill-current' : ''}`} />
                  </button>
                </div>
                <p className="text-xs text-[#b3b3b3] line-clamp-1 leading-snug">
                  {plTracks.length} songs
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Artists Around the World (Every Artist & Their Songs) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            World Artists
          </h2>
          <div className="w-full sm:w-72 relative shrink-0">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={artistSearchQuery}
              onChange={(e) => setArtistSearchQuery(e.target.value)}
              placeholder="Search world artists or songs..."
              className="w-full bg-[#1e1e1e] hover:bg-[#252525] focus:bg-[#282828] text-white text-xs pl-9 pr-8 py-2 rounded-full border border-white/10 focus:border-[#1ed760]/50 outline-none placeholder:text-zinc-500 transition-all"
            />
            {artistSearchQuery && (
              <button
                onClick={() => setArtistSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Region & Genre Filter Pills */}
        <div className="flex overflow-x-auto no-scrollbar gap-2 -mx-4 px-4 md:mx-0 md:px-0">
          {WORLD_REGIONS.map((reg) => {
            const isSelected = artistRegionFilter === reg.id;
            return (
              <button
                key={reg.id}
                onClick={() => setArtistRegionFilter(reg.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white text-black shadow-lg scale-105'
                    : 'bg-white/10 hover:bg-white/15 text-zinc-300 hover:text-white'
                }`}
              >
                {reg.label}
              </button>
            );
          })}
        </div>

        {/* Filtered World Artists Grid / Horizontal Carousel */}
        {(() => {
          const filtered = WORLD_ARTISTS.filter((a) => {
            const matchesRegion = artistRegionFilter === 'all' || a.region === artistRegionFilter;
            if (!matchesRegion) return false;
            if (!artistSearchQuery.trim()) return true;
            const q = artistSearchQuery.toLowerCase();
            return (
              (a.name || '').toLowerCase().includes(q) ||
              (a.country || '').toLowerCase().includes(q) ||
              (a.topHit || '').toLowerCase().includes(q) ||
              (a.songs || []).some((s) => (s?.title || '').toLowerCase().includes(q))
            );
          });

          if (filtered.length === 0) {
            return (
              <div className="py-8 text-center rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
                <p className="text-sm font-bold text-white">No artists found</p>
                <p className="text-xs text-zinc-400">
                  Try searching for another artist name, country, or musical genre.
                </p>
              </div>
            );
          }

          return (
            <div className="flex overflow-x-auto no-scrollbar gap-4 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
              {filtered.map((artist) => {
                const isPlayingThis =
                  isPlaying &&
                  currentTrack &&
                  (artist.songs || []).some(
                    (s) =>
                      (currentTrack.title || '').toLowerCase() === (s?.title || '').toLowerCase() &&
                      (currentTrack.artist || '').toLowerCase().includes((artist.name || '').toLowerCase())
                  );

                return (
                  <div
                    key={artist.id}
                    onClick={() => {
                      setSelectedArtist(artist);
                      setArtistLiveTracks([]);
                      setCurrentView('artist');
                    }}
                    className="w-[150px] shrink-0 md:w-auto p-3 rounded-xl bg-[#181818]/60 hover:bg-[#242424] transition-all cursor-pointer group text-center md:text-left border border-white/5 hover:border-white/15 shadow-lg"
                  >
                    <div className="relative aspect-square rounded-full overflow-hidden mb-3 shadow-[0_8px_24px_rgba(0,0,0,0.6)] bg-[#202020] mx-auto ring-2 ring-white/10 group-hover:ring-[#1ed760]/50 transition-all">
                      <img
                        src={artist.imageUrl || findCoverByArtistOrTitle(artist.name) || ''}
                        alt={artist.name}
                        data-artist={artist.name}
                        onError={handleImageFallback}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (artist.songs.length > 0) {
                            const topSongTrack: Track = {
                              id: `artist-${artist.id}-${artist.songs[0].id}`,
                              title: artist.songs[0].title,
                              artist: artist.name,
                              album: artist.songs[0].album,
                              duration: artist.songs[0].duration,
                              coverUrl: artist.songs[0].coverUrl || artist.imageUrl,
                              isLossless: true,
                              audioUrl: `https://itunes.apple.com/search?term=${encodeURIComponent(artist.songs[0].title + ' ' + artist.name)}`,
                              genre: artist.region || 'Pop',
                              bpm: 120,
                              year: Number(artist.songs[0].year) || 2024,
                              bitrate: '320 kbps MP3',
                            };
                            if (isPlayingThis) togglePlay();
                            else playTrack(topSongTrack);
                          }
                        }}
                        aria-label={`Play top song by ${artist.name}`}
                        title={`Play "${artist.topHit}" by ${artist.name}`}
                        className={`w-11 h-11 rounded-full bg-[var(--accent-color)] text-black flex items-center justify-center shadow-2xl absolute bottom-1 right-1 transition-all duration-200 hover:scale-110 cursor-pointer ${
                          isPlayingThis
                            ? 'opacity-100 scale-100'
                            : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                        }`}
                      >
                        {isPlayingThis ? (
                          <Pause className="w-5 h-5 fill-current" />
                        ) : (
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        )}
                      </button>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white truncate">
                        {artist.name}
                      </h3>
                      <div className="flex items-center justify-center md:justify-start gap-1 text-[11px] text-zinc-400 truncate">
                        <span>{artist.country}</span>
                      </div>
                      <p className="text-[11px] text-[#1ed760] font-medium truncate pt-0.5">
                        {artist.topHit}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </section>

      {/* Footer Attribution & Legal Compliance */}
      <footer className="pt-8 pb-4 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#a7a7a7]">
        <div className="flex items-center gap-4 flex-wrap">
          <button
            onClick={() => openLegalModal('terms')}
            className="hover:text-white cursor-pointer transition-colors"
          >
            Terms of Service
          </button>
          <button
            onClick={() => openLegalModal('privacy')}
            className="hover:text-white cursor-pointer transition-colors"
          >
            Privacy Policy
          </button>
          <button
            onClick={() => openLegalModal('privacy')}
            className="hover:text-white cursor-pointer transition-colors"
          >
            Safety &amp; Privacy Center
          </button>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="hover:text-white cursor-pointer transition-colors"
          >
            Accessibility
          </button>
        </div>
        <p className="font-medium text-[#b3b3b3]">
          &copy; 2026 Spootify
        </p>
      </footer>
    </div>
  );
};
