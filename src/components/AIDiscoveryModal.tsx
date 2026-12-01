import React, { useState, useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  Disc3,
  Download,
  ExternalLink,
  Heart,
  ListPlus,
  Loader2,
  Music2,
  Pause,
  Play,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { CURATED_TRACKS } from '../data/curated-music';
import { WORLD_ARTISTS, WorldArtist, buildArtistPlaylist } from '../data/world-artists';
import { Track } from '../types/music';
import {
  deduplicateOriginalTracks,
  formatTime,
  handleImageFallback,
  getTrackCover,
} from '../utils/player-logic';
import { clientFallbackSearch, clientFallbackTopSongs } from '../utils/api-client';
import { SpootifyLogo } from './SpootifyLogo';

interface AISuggestedItem {
  track: Track;
  status: 'available' | 'added';
  reason: string;
}

export const AIDiscoveryModal: React.FC = () => {
  const {
    isAIDiscoveryOpen,
    setIsAIDiscoveryOpen,
    currentTrack,
    isPlaying,
    playTrack,
    likedTrackIds,
    toggleLike,
    downloadedTrackIds,
    toggleDownloadTrack,
    addToQueue,
    createPlaylist,
    savedTracksMap,
    registerTracksInCatalog,
    latestGlobalTracks,
    isAutoUpdatingCatalog,
    refreshLatestGlobalSongs,
    setRightPanelTab,
    setIsMobilePlayerOpen,
    showToast,
  } = useMusic();

  // AI Song & Artist Request state
  const [songRequestQuery, setSongRequestQuery] = useState('');
  const [isSuggestingSong, setIsSuggestingSong] = useState(false);
  const [aiAssistantReply, setAiAssistantReply] = useState<string>(
    'Search for any artist or song around the world. I will instantly surface their official discography, 320kbps audio, and add them to your Spootify library!'
  );
  const [aiSuggestedResults, setAiSuggestedResults] = useState<AISuggestedItem[]>([]);
  const [spotlightArtist, setSpotlightArtist] = useState<WorldArtist | null>(null);
  const [isArtistSavedToLibrary, setIsArtistSavedToLibrary] = useState(false);

  const candidatePool = React.useMemo(
    () =>
      deduplicateOriginalTracks([
        ...CURATED_TRACKS,
        ...latestGlobalTracks,
        ...Object.values(savedTracksMap),
      ]),
    [savedTracksMap, latestGlobalTracks]
  );

  // Quick suggestions for artists and worldwide hits
  const quickSongSuggestions = [
    'Taylor Swift',
    'The Weeknd',
    'Arijit Singh',
    'Coldplay',
    'APT. - ROSÉ & Bruno Mars',
    'Ed Sheeran',
    'Dua Lipa',
    'Tahsan',
    'Kendrick Lamar',
    'Latest 2025 Global Hits',
  ];

  // Seed initial AI list with curated / world hits
  useEffect(() => {
    if (aiSuggestedResults.length === 0 && candidatePool.length > 0) {
      const initialLatest = (latestGlobalTracks.length > 0 ? latestGlobalTracks : CURATED_TRACKS)
        .slice(0, 8)
        .map((t) => ({
          track: t,
          status: 'available' as const,
          reason: 'Featured Worldwide Hit · 320 kbps',
        }));
      setAiSuggestedResults(initialLatest);
    }
  }, [latestGlobalTracks, candidatePool.length]);

  if (!isAIDiscoveryOpen) return null;

  const handleOpenAndPlayTrack = (track: Track, contextList?: Track[]) => {
    registerTracksInCatalog([track]);
    playTrack(track, contextList && contextList.length > 0 ? contextList : [track, ...candidatePool.slice(0, 20)]);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsAIDiscoveryOpen(false);
      setIsMobilePlayerOpen(true);
    } else {
      setRightPanelTab('nowPlaying');
    }
    showToast(`Now playing "${track.title}" by ${track.artist}`);
  };

  const handlePlayArtist = (artist: WorldArtist) => {
    const pl = buildArtistPlaylist(artist);
    registerTracksInCatalog(pl.tracks);
    if (pl.tracks.length > 0) {
      playTrack(pl.tracks[0], pl.tracks);
    }
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsAIDiscoveryOpen(false);
      setIsMobilePlayerOpen(true);
    } else {
      setRightPanelTab('nowPlaying');
    }
    showToast(`Now playing ${artist.name}`);
  };

  const handleSaveArtistToLibrary = (artist: WorldArtist) => {
    const pl = buildArtistPlaylist(artist);
    registerTracksInCatalog(pl.tracks);
    createPlaylist(pl.name, pl.description, pl.tracks);
    setIsArtistSavedToLibrary(true);
    showToast(`Added "${pl.name}" to Your Library!`);
  };

  const handleSongSuggestionSubmit = async (overrideQuery?: string) => {
    const query = (overrideQuery ?? songRequestQuery).trim();
    if (!query) return;

    setIsSuggestingSong(true);
    setIsArtistSavedToLibrary(false);

    try {
      const qLower = query.toLowerCase();

      // 1. Search WORLD_ARTISTS for artist name, query, country, or alias match
      const matchedArtists = WORLD_ARTISTS.filter((a) => {
        const aName = a.name.toLowerCase();
        const aQuery = a.query.toLowerCase();
        return (
          qLower === aName ||
          qLower === aQuery ||
          qLower.includes(aName) ||
          aName.includes(qLower) ||
          qLower.includes(a.id)
        );
      });

      let primaryArtist: WorldArtist | null = matchedArtists[0] || null;
      let artistTracks: Track[] = [];

      if (primaryArtist) {
        artistTracks = primaryArtist.songs.map((s) => ({
          id: `artist-${primaryArtist!.id}-${s.id}`,
          title: s.title,
          artist: primaryArtist!.name,
          album: s.album || 'Single',
          duration: s.duration || 240,
          coverUrl: s.coverUrl || primaryArtist!.imageUrl,
          genre: primaryArtist!.region || 'Pop',
          bpm: 120,
          year: Number(s.year) || 2024,
          bitrate: '320 kbps MP3',
          isLossless: true,
          audioUrl: s.audioUrl || undefined,
        }));
      }

      // 2. Local candidate pool search (matches on title or artist)
      const localMatches = candidatePool.filter((t) => {
        const titleLower = (t.title || '').toLowerCase();
        const artistLower = (t.artist || '').toLowerCase();
        const combined = `${titleLower} ${artistLower}`;
        return (
          titleLower === qLower ||
          artistLower === qLower ||
          `${titleLower} - ${artistLower}`.includes(qLower) ||
          (qLower.length >= 3 && combined.includes(qLower))
        );
      });

      // 3. Worldwide Music Catalog Search (Deezer / iTunes API)
      let globalTracks: Track[] = [];
      if (qLower.includes('latest') || qLower.includes('top hits') || qLower.includes('worldwide')) {
        globalTracks = await clientFallbackTopSongs(25);
      } else {
        globalTracks = await clientFallbackSearch(query);
      }

      // If no primary artist matched by name directly, check if the first returned track matches a world artist
      if (!primaryArtist && globalTracks.length > 0) {
        const firstArtistName = (globalTracks[0]?.artist || '').toLowerCase();
        const found = WORLD_ARTISTS.find((a) => {
          const an = (a.name || '').toLowerCase();
          return firstArtistName.includes(an) || an.includes(firstArtistName);
        });
        if (found) {
          primaryArtist = found;
          artistTracks = found.songs.map((s) => ({
            id: `artist-${found.id}-${s.id}`,
            title: s.title,
            artist: found.name,
            album: s.album || 'Single',
            duration: s.duration || 240,
            coverUrl: s.coverUrl || found.imageUrl,
            genre: found.region || 'Pop',
            bpm: 120,
            year: Number(s.year) || 2024,
            bitrate: '320 kbps MP3',
            isLossless: true,
            audioUrl: s.audioUrl || undefined,
          }));
        }
      }

      setSpotlightArtist(primaryArtist);

      // Combine tracks: artist's full songs first, followed by local and global hits
      const combined = deduplicateOriginalTracks([
        ...artistTracks,
        ...localMatches,
        ...globalTracks,
      ]);

      if (combined.length > 0) {
        registerTracksInCatalog(combined.slice(0, 30));

        const results: AISuggestedItem[] = combined.slice(0, 24).map((t) => ({
          track: t,
          status: artistTracks.some((a) => a.id === t.id) || localMatches.some((l) => l.id === t.id)
            ? 'available'
            : 'added',
          reason: primaryArtist && t.artist.toLowerCase() === primaryArtist.name.toLowerCase()
            ? `Official ${primaryArtist.name} Hit · 320 kbps`
            : 'Studio Track · Tap to play',
        }));

        setAiSuggestedResults(results);

        if (primaryArtist) {
          setAiAssistantReply(
            `Discovered official artist ${primaryArtist.name} (${primaryArtist.country}) with ${primaryArtist.songs.length} hit tracks! Tap "Play All Songs" to listen or add their discography to your library.`
          );
          showToast(`Found ${primaryArtist.name} & added ${results.length} songs to catalog!`);
        } else {
          setAiAssistantReply(
            `Found & added ${results.length} studio track(s) for "${query}". Tap any song below to open and play!`
          );
          showToast(`AI DJ added ${results.length} songs to catalog!`);
        }
        return;
      }

      setSpotlightArtist(null);
      setAiAssistantReply(`Could not find an artist or track for "${query}". Try searching another artist or song name.`);
    } catch {
      setAiAssistantReply(`Error searching for "${query}". Please check your internet connection.`);
    } finally {
      setIsSuggestingSong(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-xl flex items-end md:items-center justify-center pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] md:p-6 animate-fadeIn select-none cursor-pointer overflow-hidden"
      role="dialog"
      aria-label="AI DJ Song and Artist Discovery"
      onClick={() => setIsAIDiscoveryOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#121212] border-t md:border border-white/10 rounded-t-3xl md:rounded-2xl max-w-3xl w-full max-h-[calc(100dvh-3.25rem)] md:max-h-[88dvh] flex flex-col overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.9)] cursor-default"
      >
        {/* Mobile Grab Handle */}
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0 bg-[#181818]">
          <div className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Top Header Banner */}
        <div className="relative px-5 sm:px-7 pt-4 sm:pt-5 pb-4 bg-gradient-to-b from-[#1e3226] via-[#16201a] to-[#121212] border-b border-white/[0.07] shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <SpootifyLogo className="w-10 h-10 sm:w-11 sm:h-11" />
              <div className="min-w-0">
                <h2 className="text-lg sm:text-2xl font-black text-white tracking-tight truncate">
                  Song &amp; Artist Discovery
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  refreshLatestGlobalSongs(true);
                  showToast('Syncing latest worldwide songs...');
                }}
                disabled={isAutoUpdatingCatalog}
                className="hidden sm:flex px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white items-center gap-1.5 transition-colors cursor-pointer"
                title="Sync Latest Hits"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#1ed760] ${isAutoUpdatingCatalog ? 'animate-spin' : ''}`} />
                <span>{isAutoUpdatingCatalog ? 'Syncing...' : 'Sync Hits'}</span>
              </button>

              <button
                onClick={() => setIsAIDiscoveryOpen(false)}
                className="w-9 h-9 rounded-full bg-black/40 hover:bg-white/10 text-[#b3b3b3] hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                aria-label="Close AI DJ"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Search & Results Body */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Search / Suggest Input Bar */}
          <div className="px-5 sm:px-7 pt-4 pb-3 bg-[#151515] border-b border-white/[0.06] space-y-3 shrink-0">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="w-full sm:flex-1 h-11 rounded-full bg-[#242424] focus-within:bg-[#2a2a2a] focus-within:ring-1 focus-within:ring-[#1ed760] px-4 flex items-center gap-2.5 transition-colors">
                <Search className="w-4 h-4 text-[var(--accent-color)] shrink-0" />
                <input
                  type="text"
                  value={songRequestQuery}
                  onChange={(e) => setSongRequestQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSongSuggestionSubmit();
                  }}
                  placeholder="Search any artist (e.g. Taylor Swift, Weeknd) or song name..."
                  aria-label="Search any artist or song name"
                  className="w-full bg-transparent text-xs sm:text-sm text-white placeholder-[#b3b3b3] outline-none truncate"
                />
                {songRequestQuery && (
                  <button
                    onClick={() => setSongRequestQuery('')}
                    className="text-[#b3b3b3] hover:text-white cursor-pointer"
                    aria-label="Clear query"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                onClick={() => handleSongSuggestionSubmit()}
                disabled={isSuggestingSong || !songRequestQuery.trim()}
                className="h-11 px-5 rounded-full bg-[var(--accent-color)] hover:brightness-110 disabled:opacity-50 text-black font-bold text-xs flex items-center justify-center gap-2 transition-transform active:scale-95 shrink-0 cursor-pointer"
              >
                {isSuggestingSong ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Find Artist or Song</span>
                  </>
                )}
              </button>
            </div>

            {/* Quick Suggestion Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {quickSongSuggestions.map((item) => (
                <button
                  key={item}
                  onClick={() => {
                    setSongRequestQuery(item);
                    handleSongSuggestionSubmit(item);
                  }}
                  className="px-3 py-1 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-[11px] font-semibold text-zinc-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {item}
                </button>
              ))}
            </div>

            {/* Status Box */}
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.08]">
              <p className="text-xs text-zinc-200 leading-relaxed">
                {aiAssistantReply}
              </p>
            </div>
          </div>

          {/* Results Scroll Area: Artist Spotlight Card + Song Tracklist */}
          <div className="flex-1 overflow-y-auto custom-scrollbar px-3 sm:px-6 py-4 pb-8 space-y-4">
            {isSuggestingSong ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-zinc-400">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--accent-color)]" />
                <p className="text-xs sm:text-sm font-semibold text-white">
                  Searching worldwide catalog and matching artist discography for "{songRequestQuery}"...
                </p>
              </div>
            ) : (
              <>
                {/* Artist Spotlight Card if an artist was identified */}
                {spotlightArtist && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-white/[0.08] via-white/[0.04] to-transparent border border-white/10 flex flex-col sm:flex-row items-center sm:items-start gap-4 shadow-xl">
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden shrink-0 border-2 border-[var(--accent-color)] shadow-2xl bg-[#282828]">
                      <img
                        src={spotlightArtist.imageUrl}
                        alt={spotlightArtist.name}
                        onError={handleImageFallback}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
                      <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                        <span className="text-xs text-zinc-400 font-medium">
                          {spotlightArtist.country} · {spotlightArtist.monthlyListeners} monthly listeners
                        </span>
                      </div>

                      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight truncate">
                        {spotlightArtist.name}
                      </h3>

                      <p className="text-xs text-zinc-300 line-clamp-2 leading-relaxed">
                        {spotlightArtist.bio}
                      </p>

                      <div className="pt-2 flex items-center justify-center sm:justify-start gap-2.5 flex-wrap">
                        <button
                          onClick={() => handlePlayArtist(spotlightArtist)}
                          className="h-9 px-4 rounded-full bg-[var(--accent-color)] hover:brightness-110 active:scale-95 text-black font-bold text-xs flex items-center gap-1.5 shadow-lg transition-transform cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                          <span>Play All Songs ({spotlightArtist.songs.length})</span>
                        </button>

                        <button
                          onClick={() => handleSaveArtistToLibrary(spotlightArtist)}
                          className={`h-9 px-4 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                            isArtistSavedToLibrary
                              ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/15 text-[var(--accent-color)]'
                              : 'border-white/20 hover:border-white text-white hover:bg-white/10'
                          }`}
                        >
                          {isArtistSavedToLibrary ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-color)]" />
                              <span>Saved in Your Library</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Artist to Library</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Song Tracklist Header */}
                <div className="flex items-center justify-between px-1 pt-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    {spotlightArtist
                      ? `Songs by ${spotlightArtist.name} (${aiSuggestedResults.length})`
                      : `Tracks (${aiSuggestedResults.length})`}
                  </h4>
                  <span className="text-[11px] text-zinc-500">Tap any song to play</span>
                </div>

                {/* Song Tracklist */}
                <div className="space-y-1.5">
                  {aiSuggestedResults.map(({ track, status, reason }) => {
                    const isCurrent = currentTrack?.id === track.id;
                    const isLiked = likedTrackIds.has(track.id);
                    const isDownloaded = downloadedTrackIds.has(track.id);
                    const listContext = aiSuggestedResults.map((r) => r.track);

                    return (
                      <div
                        key={track.id}
                        onClick={() => handleOpenAndPlayTrack(track, listContext)}
                        className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border cursor-pointer group transition-all ${
                          isCurrent
                            ? 'bg-white/10 border-[var(--accent-color)]/50'
                            : 'bg-[#181818]/90 hover:bg-[#242424] border-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-[#282828] shadow-md">
                            <img
                              src={getTrackCover(track)}
                              alt={track.title}
                              data-artist={track.artist}
                              data-title={track.title}
                              onError={handleImageFallback}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              {isCurrent && isPlaying ? (
                                <Pause className="w-5 h-5 text-white fill-current" />
                              ) : (
                                <Play className="w-5 h-5 text-white fill-current ml-0.5" />
                              )}
                            </div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-bold truncate ${
                                isCurrent ? 'text-[var(--accent-color)]' : 'text-white'
                              }`}
                            >
                              {track.title}
                            </p>
                            <p className="text-xs text-[#b3b3b3] truncate mt-0.5">
                              {track.artist} · <span className="text-zinc-400">{reason}</span>
                            </p>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => handleOpenAndPlayTrack(track, listContext)}
                            className="px-3 py-1.5 rounded-full bg-[var(--accent-color)] text-black font-bold text-xs flex items-center gap-1 hover:scale-105 transition-transform cursor-pointer"
                            title="Tap to open and play song"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Open Song</span>
                          </button>

                          <button
                            onClick={() => toggleLike(track.id)}
                            aria-label={isLiked ? 'Unlike song' : 'Like song'}
                            className={`p-1.5 transition-colors cursor-pointer ${
                              isLiked
                                ? 'text-[var(--accent-color)]'
                                : 'text-[#b3b3b3] hover:text-white'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                          </button>

                          <button
                            onClick={() => toggleDownloadTrack(track)}
                            aria-label="Download offline"
                            className={`p-1.5 transition-colors cursor-pointer ${
                              isDownloaded
                                ? 'text-[var(--accent-color)]'
                                : 'text-[#b3b3b3] hover:text-white'
                            }`}
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              addToQueue(track);
                              showToast(`Added "${track.title}" to queue`);
                            }}
                            aria-label={`Add ${track.title} to queue`}
                            title="Add to Queue"
                            className="p-1.5 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
                          >
                            <ListPlus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
