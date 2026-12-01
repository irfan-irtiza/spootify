import React from 'react';
import {
  X,
  Heart,
  Play,
  Pause,
  Tv,
  Trash2,
  CheckCircle2,
  Download,
  Sliders,
  Radio,
  Mic2,
  Maximize2,
  Loader2,
  Disc3,
  PlusCircle,
  Flag,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { POPULAR_ARTISTS } from '../data/curated-music';
import { formatTime, handleImageFallback, getTrackCover } from '../utils/player-logic';

export const RightPanel: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    togglePlay,
    playTrack,
    queue,
    removeFromQueue,
    likedTrackIds,
    toggleLike,
    openAddToPlaylistModal,
    openReportTrackModal,
    downloadedTrackIds,
    downloadingTrackIds,
    toggleDownloadTrack,
    rightPanelTab,
    setRightPanelTab,
    isVideoCanvasOpen,
    setIsVideoCanvasOpen,
    activeJam,
    setIsJamModalOpen,
    setIsEqualizerOpen,
    setTrackToShare,
    setIsShareModalOpen,
    audioQuality,
    lyrics,
    activeLyricIndex,
    seekToLyric,
    setIsLyricsOpen,
  } = useMusic();

  if (!rightPanelTab) return null;

  const isLiked = currentTrack ? likedTrackIds.has(currentTrack.id) : false;
  const isDownloaded = currentTrack ? downloadedTrackIds.has(currentTrack.id) : false;
  const isDownloading = currentTrack ? downloadingTrackIds.has(currentTrack.id) : false;

  const currentIdx = currentTrack
    ? queue.findIndex((t) => t.id === currentTrack.id)
    : -1;
  const upNextTracks =
    currentIdx >= 0
      ? queue.slice(currentIdx + 1, currentIdx + 12)
      : queue.slice(0, 10);
  const nextTrack = upNextTracks[0] || queue[0];

  const matchedArtist = currentTrack?.artist
    ? POPULAR_ARTISTS.find((a) =>
        (currentTrack.artist || '').toLowerCase().includes((a.name || '').toLowerCase())
      )
    : null;

  return (
    <aside
      aria-label="Now Playing and Queue Panel"
      className="hidden xl:flex flex-col w-[300px] 2xl:w-[330px] bg-[#121212] rounded-lg h-full overflow-hidden shrink-0 select-none animate-fadeIn"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5 border-b border-white/[0.06]">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setRightPanelTab('nowPlaying')}
            className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              rightPanelTab === 'nowPlaying'
                ? 'bg-white text-black'
                : 'text-[#b3b3b3] hover:text-white hover:bg-white/[0.07]'
            }`}
          >
            Now Playing
          </button>
          <button
            onClick={() => setRightPanelTab('queue')}
            className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              rightPanelTab === 'queue'
                ? 'bg-white text-black'
                : 'text-[#b3b3b3] hover:text-white hover:bg-white/[0.07]'
            }`}
          >
            Queue
          </button>
          <button
            onClick={() => setRightPanelTab('friends')}
            className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer ${
              rightPanelTab === 'friends'
                ? 'bg-white text-black'
                : 'text-[#b3b3b3] hover:text-white hover:bg-white/[0.07]'
            }`}
          >
            Jam
            {activeJam && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#1ed760] animate-pulse" />
            )}
          </button>
        </div>

        <button
          onClick={() => setRightPanelTab(null)}
          aria-label="Close right panel"
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#b3b3b3] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {rightPanelTab === 'nowPlaying' && !currentTrack && (
          <div className="bg-[#181818] rounded-lg p-6 text-center space-y-3 border border-white/5">
            <div className="w-16 h-16 rounded-full bg-[#242424] flex items-center justify-center mx-auto">
              <Disc3 className="w-8 h-8 text-[#1ed760]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Ready When You Are</h3>
              <p className="text-xs text-[#b3b3b3] mt-1 leading-relaxed">
                Pick any song or playlist to start listening. Spootify remembers where you left off across sessions.
              </p>
            </div>
            {nextTrack && (
              <button
                onClick={() => playTrack(nextTrack, queue)}
                className="px-4 py-2 rounded-full bg-[#1ed760] text-black text-xs font-bold hover:scale-105 transition-transform cursor-pointer"
              >
                Play Recommended
              </button>
            )}
          </div>
        )}
        {rightPanelTab === 'nowPlaying' && currentTrack && (
          <>
            {/* Album Cover */}
            <div className="relative group rounded-lg overflow-hidden shadow-2xl aspect-square bg-[#181818]">
              <img
                src={getTrackCover(currentTrack)}
                alt={currentTrack.title}
                data-artist={currentTrack.artist}
                data-title={currentTrack.title}
                onError={handleImageFallback}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <button
                onClick={() => setIsVideoCanvasOpen(!isVideoCanvasOpen)}
                className={`absolute bottom-3 right-3 px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 backdrop-blur-md transition-all shadow-lg cursor-pointer ${
                  isVideoCanvasOpen
                    ? 'bg-[var(--accent-color)] text-black'
                    : 'bg-black/75 text-white hover:bg-black hover:scale-105'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                {isVideoCanvasOpen ? 'Hide Video' : 'Switch to Video'}
              </button>
            </div>

            {/* Track Title & Actions */}
            <div className="flex items-start justify-between gap-3 pt-1">
              <div className="min-w-0 flex-1">
                <h3
                  onClick={() => setIsLyricsOpen(true)}
                  title="Open full-screen lyrics"
                  className="text-lg font-bold text-white truncate hover:underline cursor-pointer leading-snug"
                >
                  {currentTrack.title}
                </h3>
                <p
                  onClick={() => {
                    setTrackToShare(currentTrack);
                    setIsShareModalOpen(true);
                  }}
                  title="Share track"
                  className="text-sm text-[#b3b3b3] truncate mt-0.5 hover:text-white cursor-pointer"
                >
                  {currentTrack.artist}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0 pt-1">
                <button
                  onClick={() => toggleDownloadTrack(currentTrack)}
                  title={
                    isDownloading
                      ? 'Downloading...'
                      : isDownloaded
                      ? 'Downloaded for offline'
                      : 'Download for offline'
                  }
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    isDownloaded || isDownloading
                      ? 'text-[var(--accent-color)]'
                      : 'text-[#b3b3b3] hover:text-white'
                  }`}
                >
                  {isDownloading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#1ed760]" />
                  ) : isDownloaded ? (
                    <CheckCircle2 className="w-5 h-5 fill-[var(--accent-color)] text-black" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={() => toggleLike(currentTrack.id)}
                  title={
                    isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'
                  }
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    isLiked
                      ? 'text-[var(--accent-color)]'
                      : 'text-[#b3b3b3] hover:text-white'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                </button>
                <button
                  onClick={() => openAddToPlaylistModal(currentTrack)}
                  title="Add to playlist"
                  className="p-1.5 rounded-full text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
                >
                  <PlusCircle className="w-5 h-5" />
                </button>
                <button
                  onClick={() => openReportTrackModal(currentTrack)}
                  aria-label="Report song"
                  title="Report mismatched or fake song"
                  className="p-1.5 rounded-full text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Audio Stream Details Card */}
            <div className="bg-[#1f1f1f] rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Audio Quality</span>
                <button
                  onClick={() => setIsEqualizerOpen(true)}
                  className="text-xs font-bold text-[#b3b3b3] hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-[var(--accent-color)]" />
                  Equalizer
                </button>
              </div>
              <p className="text-xs text-[#b3b3b3]">
                {audioQuality === 'audiophile'
                  ? `Lossless · ${currentTrack.bitrate || '24-bit / 96kHz'}`
                  : audioQuality === 'high'
                  ? 'Very High · 320 kbps'
                  : 'Standard · 160 kbps'}
              </p>
              <div className="flex items-center justify-between pt-1 border-t border-white/[0.06] text-[11px] text-[#a7a7a7]">
                <span className="truncate pr-2">Album · {currentTrack.album}</span>
                <span className="shrink-0">{currentTrack.year || 2024}</span>
              </div>
            </div>

            {/* Live Synced Lyrics Card (Spootify Desktop Right Panel) */}
            <div className="rounded-lg bg-gradient-to-br from-[#1f4e5f] to-[#15333f] p-3.5 space-y-2.5 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Mic2 className="w-3.5 h-3.5 text-[#1ed760]" />
                  Synced Lyrics
                </span>
                <button
                  onClick={() => setIsLyricsOpen(true)}
                  className="px-2.5 py-1 rounded-full bg-black/35 hover:bg-black/55 text-[11px] font-bold text-white flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>Expand</span>
                  <Maximize2 className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-1.5 py-0.5">
                {lyrics.length > 0 ? (
                  lyrics
                    .slice(
                      Math.max(0, activeLyricIndex),
                      Math.max(3, activeLyricIndex + 3)
                    )
                    .map((line, idx) => {
                      const realIdx = Math.max(0, activeLyricIndex) + idx;
                      const isCurrentLine =
                        realIdx === activeLyricIndex ||
                        (activeLyricIndex === -1 && realIdx === 0);
                      return (
                        <p
                          key={`${line.time}-${realIdx}`}
                          onClick={() => seekToLyric(line.time)}
                          className={`text-sm font-extrabold leading-snug cursor-pointer transition-colors ${
                            isCurrentLine
                              ? 'text-white'
                              : 'text-white/50 hover:text-white/80'
                          }`}
                        >
                          {line.text}
                        </p>
                      );
                    })
                ) : (
                  <p className="text-xs font-semibold text-white/80">
                    {currentTrack.title} — {currentTrack.artist}
                  </p>
                )}
              </div>
            </div>

            {/* About the Artist Card */}
            <div className="bg-[#1f1f1f] rounded-lg overflow-hidden">
              {matchedArtist && (
                <div className="relative h-32 w-full">
                  <img
                    src={matchedArtist.imageUrl}
                    alt={matchedArtist.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1f1f1f] via-black/20 to-transparent" />
                  <span className="absolute top-3 left-3 text-xs font-bold text-white drop-shadow">
                    About the artist
                  </span>
                </div>
              )}
              <div className="p-3.5 space-y-2">
                {!matchedArtist && (
                  <span className="text-xs font-bold text-[#b3b3b3] block">
                    About the artist
                  </span>
                )}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white truncate">
                      {currentTrack.artist}
                    </h4>
                    <p className="text-xs text-[#b3b3b3]">Artist</p>
                  </div>
                  <button
                    onClick={() => {
                      setTrackToShare(currentTrack);
                      setIsShareModalOpen(true);
                    }}
                    className="px-3 py-1 rounded-full border border-[#727272] hover:border-white text-xs font-bold text-white transition-colors shrink-0 cursor-pointer"
                  >
                    Share
                  </button>
                </div>
                <p className="text-xs text-[#b3b3b3] leading-relaxed line-clamp-3">
                  {currentTrack.album} · {currentTrack.genre}
                </p>
              </div>
            </div>

            {/* Next in Queue Card */}
            {nextTrack && (
              <div className="bg-[#1f1f1f] rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Next in queue</span>
                  <button
                    onClick={() => setRightPanelTab('queue')}
                    className="text-xs font-bold text-[#b3b3b3] hover:text-white hover:underline cursor-pointer"
                  >
                    Open queue
                  </button>
                </div>
                <div
                  onClick={() => playTrack(nextTrack, queue)}
                  className="flex items-center gap-3 p-1.5 -mx-1.5 rounded-md hover:bg-white/[0.08] cursor-pointer group transition-colors"
                >
                  <div className="relative w-11 h-11 rounded overflow-hidden shrink-0 bg-[#282828]">
                    <img
                      src={getTrackCover(nextTrack)}
                      alt={nextTrack.title}
                      data-artist={nextTrack.artist}
                      data-title={nextTrack.title}
                      onError={handleImageFallback}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Play className="w-4 h-4 text-white fill-current" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate group-hover:text-[var(--accent-color)] transition-colors">
                      {nextTrack.title}
                    </p>
                    <p className="text-xs text-[#b3b3b3] truncate">
                      {nextTrack.artist}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {rightPanelTab === 'queue' && (
          <div className="space-y-5">
            {/* Now Playing */}
            {currentTrack && (
              <div>
                <h4 className="text-xs font-bold text-[#b3b3b3] mb-2">Now playing</h4>
                <div className="flex items-center gap-3 p-2 rounded-md bg-white/[0.06]">
                  <img
                    src={getTrackCover(currentTrack)}
                    alt={currentTrack.title}
                    data-artist={currentTrack.artist}
                    data-title={currentTrack.title}
                    onError={handleImageFallback}
                    className="w-11 h-11 rounded object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[var(--accent-color)] truncate">
                      {currentTrack.title}
                    </p>
                    <p className="text-xs text-[#b3b3b3] truncate">
                      {currentTrack.artist}
                    </p>
                  </div>
                  <button
                    onClick={togglePlay}
                    className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shrink-0 hover:scale-105 transition-transform cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Next Up */}
            <div>
              <h4 className="text-xs font-bold text-[#b3b3b3] mb-2">Next up</h4>
              <div className="space-y-1">
                {upNextTracks.map((track) => (
                  <div
                    key={track.id}
                    className="flex items-center gap-3 p-1.5 rounded-md hover:bg-white/[0.08] group transition-colors"
                  >
                    <div
                      onClick={() => playTrack(track, queue)}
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
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Play className="w-4 h-4 text-white fill-current" />
                      </div>
                    </div>
                    <div
                      onClick={() => playTrack(track, queue)}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-sm font-medium text-white truncate group-hover:text-[var(--accent-color)] transition-colors">
                        {track.title}
                      </p>
                      <p className="text-xs text-[#b3b3b3] truncate">
                        {track.artist}
                      </p>
                    </div>
                    <span className="text-xs text-[#a7a7a7] tabular-nums group-hover:hidden">
                      {formatTime(track.duration)}
                    </span>
                    <button
                      onClick={() => openAddToPlaylistModal(track)}
                      title="Add to playlist"
                      className="hidden group-hover:flex p-1.5 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => openReportTrackModal(track)}
                      aria-label="Report song"
                      title="Report mismatched or fake song"
                      className="hidden group-hover:flex p-1.5 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeFromQueue(track.id)}
                      title="Remove from queue"
                      className="hidden group-hover:flex p-1.5 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {rightPanelTab === 'friends' && (
          <div className="space-y-4">
            {/* Jam Session Card */}
            <div className="bg-[#1f1f1f] rounded-lg p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[var(--accent-color)]" />
                  <span className="text-xs font-bold text-white">
                    {activeJam ? `Jam Room #${activeJam.roomCode}` : 'Start a Jam'}
                  </span>
                </div>
                <button
                  onClick={() => setIsJamModalOpen(true)}
                  className="px-3 py-1 rounded-full bg-[var(--accent-color)] text-black text-xs font-bold hover:scale-105 transition-transform cursor-pointer"
                >
                  {activeJam ? 'Manage' : 'Host Jam'}
                </button>
              </div>
              <p className="text-xs text-[#b3b3b3] leading-relaxed">
                {activeJam
                  ? `Listening together (${activeJam.participants.length} in room).`
                  : 'Start or join a Jam to listen together.'}
              </p>
            </div>

            {activeJam && activeJam.participants.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-[#b3b3b3] mb-2.5">
                  In This Jam
                </h4>
                <div className="space-y-2">
                  {activeJam.participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white/[0.04]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={p.avatar}
                          alt={p.name}
                          className="w-8 h-8 rounded-full object-cover shrink-0"
                        />
                        <span className="text-xs font-semibold text-white truncate">
                          {p.name}
                        </span>
                      </div>
                      {p.isHost && (
                        <span className="text-[10px] font-bold text-[#1ed760] shrink-0">
                          Host
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
