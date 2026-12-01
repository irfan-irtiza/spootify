import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Disc3,
  FileText,
  HelpCircle,
  Link2,
  ListMusic,
  Loader2,
  Music2,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import {
  fetchSpotifyPlaylistData,
  parseManualTrackList,
  resolveSpotifyTracksToSpootify,
  SpotifyImportError,
  SpotifyImportProgress,
  SpotifyResolvedItem,
} from '../utils/spotify-import';
import { Playlist, Track } from '../types/music';
import { SpootifyLogo } from './SpootifyLogo';

interface SpotifyImportModalProps {
  onPlaylistImported?: (playlist: Playlist) => void;
}

export const SpotifyImportModal: React.FC<SpotifyImportModalProps> = ({
  onPlaylistImported,
}) => {
  const {
    isSpotifyImportOpen,
    setIsSpotifyImportOpen,
    userPlaylists,
    importTracksToPlaylist,
    registerTracksInCatalog,
    showToast,
  } = useMusic();

  const [mode, setMode] = useState<'link' | 'manual'>('link');
  const [urlInput, setUrlInput] = useState('');
  const [manualText, setManualText] = useState('');
  const [showInstructions, setShowInstructions] = useState(true);
  const [autoAddImmediately, setAutoAddImmediately] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [statusLabel, setStatusLabel] = useState('');
  const [progress, setProgress] = useState<SpotifyImportProgress | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPrivateHint, setShowPrivateHint] = useState(false);

  const [playlistName, setPlaylistName] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [targetPlaylistId, setTargetPlaylistId] = useState<string>('__new__');
  const [resolvedItems, setResolvedItems] = useState<SpotifyResolvedItem[]>([]);
  const [autoImportedPlaylist, setAutoImportedPlaylist] = useState<Playlist | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isSpotifyImportOpen) {
      abortRef.current?.abort();
      abortRef.current = null;
    }
  }, [isSpotifyImportOpen]);

  if (!isSpotifyImportOpen) return null;

  const handleClose = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    setIsSpotifyImportOpen(false);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    setResolvedItems([]);
    setAutoImportedPlaylist(null);
    setPlaylistName('');
    setCoverUrl('');
    setProgress(null);
    setErrorMsg(null);
    setShowPrivateHint(false);
    setShowInstructions(true);
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrlInput(text.trim());
        setErrorMsg(null);
      } else {
        showToast('Clipboard is empty — paste your Spotify link in the box');
      }
    } catch {
      showToast('Paste your Spotify link into the input box');
    }
  };

  const finalizeResolvedTracks = (
    resolved: SpotifyResolvedItem[],
    resolvedName: string,
    resolvedCover: string
  ) => {
    const allTracks = resolved.map((r) => r.track);
    // Immediately register every discovered & missing song into Spootify's persistent live catalog
    registerTracksInCatalog(allTracks, { allowAllVersions: true });
    setResolvedItems(resolved);
    setShowInstructions(false);

    if (autoAddImmediately && allTracks.length > 0) {
      const targetId = targetPlaylistId === '__new__' ? undefined : targetPlaylistId;
      const savedPl = importTracksToPlaylist(
        resolvedName.trim() || 'Imported Spotify Playlist',
        resolvedCover || allTracks[0]?.coverUrl || '',
        allTracks,
        targetId
      );
      setAutoImportedPlaylist(savedPl);
    } else {
      setAutoImportedPlaylist(null);
    }
  };

  const handleFetchFromLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      setErrorMsg('Paste a Spotify playlist, album, or song link first.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMsg(null);
    setShowPrivateHint(false);
    setResolvedItems([]);
    setAutoImportedPlaylist(null);
    setStatusLabel('Reading Spotify playlist...');
    setProgress(null);

    try {
      const data = await fetchSpotifyPlaylistData(urlInput, controller.signal);
      if (controller.signal.aborted) return;

      const resolvedName = data.name || 'Imported Spotify Playlist';
      const resolvedCover = data.coverUrl || '';
      setPlaylistName(resolvedName);
      setCoverUrl(resolvedCover);
      setStatusLabel(`Found ${data.tracks.length} songs. Auto-resolving & adding missing tracks...`);
      setProgress({ completed: 0, total: data.tracks.length, matched: 0, autoAdded: 0 });

      const resolved = await resolveSpotifyTracksToSpootify(
        data.tracks,
        (p) => {
          if (!controller.signal.aborted) setProgress(p);
        },
        controller.signal,
        resolvedCover
      );

      if (!controller.signal.aborted) {
        finalizeResolvedTracks(resolved, resolvedName, resolvedCover);
      }
    } catch (err: any) {
      if (controller.signal.aborted) return;
      if (err instanceof SpotifyImportError && err.code === 'PRIVATE_OR_EMPTY') {
        setShowPrivateHint(true);
      }
      setErrorMsg(err?.message || 'Could not load Spotify playlist.');
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
        setStatusLabel('');
      }
    }
  };

  const handleFetchFromManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawTracks = parseManualTrackList(manualText);
    if (rawTracks.length === 0) {
      setErrorMsg(
        'Enter at least one song (e.g. "Die With A Smile - Lady Gaga") or paste an Exportify CSV.'
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMsg(null);
    setShowPrivateHint(false);
    setResolvedItems([]);
    setAutoImportedPlaylist(null);
    const resolvedName = playlistName.trim() || 'Imported Spotify Mix';
    setPlaylistName(resolvedName);
    setStatusLabel(`Finding & adding ${rawTracks.length} songs immediately...`);
    setProgress({ completed: 0, total: rawTracks.length, matched: 0, autoAdded: 0 });

    try {
      const resolved = await resolveSpotifyTracksToSpootify(
        rawTracks,
        (p) => {
          if (!controller.signal.aborted) setProgress(p);
        },
        controller.signal
      );
      if (!controller.signal.aborted) {
        finalizeResolvedTracks(resolved, resolvedName, coverUrl);
      }
    } catch (err: any) {
      if (!controller.signal.aborted) {
        setErrorMsg(err?.message || 'Failed to match songs.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
        setStatusLabel('');
      }
    }
  };

  const selectedTracks: Track[] = resolvedItems
    .filter((item) => item.selected)
    .map((item) => item.track);

  const autoAddedCount = resolvedItems.filter((item) => item.autoAdded).length;

  const toggleItemSelection = (idx: number) => {
    setResolvedItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, selected: !item.selected } : item))
    );
  };

  const toggleAllMatched = (selectAll: boolean) => {
    setResolvedItems((prev) => prev.map((item) => ({ ...item, selected: selectAll })));
  };

  const handleImportConfirm = () => {
    if (selectedTracks.length === 0) {
      setErrorMsg('Select at least one song to import.');
      return;
    }
    const targetId = targetPlaylistId === '__new__' ? undefined : targetPlaylistId;
    const resultPlaylist = importTracksToPlaylist(
      playlistName.trim() || 'Imported Spotify Playlist',
      coverUrl || selectedTracks[0]?.coverUrl || '',
      selectedTracks,
      targetId
    );
    handleReset();
    setIsSpotifyImportOpen(false);
    if (resultPlaylist && onPlaylistImported) {
      onPlaylistImported(resultPlaylist);
    }
  };

  const handleOpenAutoImported = () => {
    const targetPl = autoImportedPlaylist;
    handleReset();
    setIsSpotifyImportOpen(false);
    if (targetPl && onPlaylistImported) {
      onPlaylistImported(targetPl);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Import from Spotify Playlist"
      onClick={handleClose}
      className="fixed inset-0 z-[85] bg-black/85 backdrop-blur-xl flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden animate-fadeIn cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] flex flex-col bg-[#141414] border border-white/15 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.9)] overflow-hidden cursor-default"
      >
        {/* Sticky Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-[#181818] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <SpootifyLogo className="w-9 h-9" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                Import from Spotify
              </h2>
              <p className="text-[11px] sm:text-xs text-[#b3b3b3] truncate">
                Import a Spotify playlist link or track list
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            aria-label="Close Spotify Import Modal"
            className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
          {/* Mode Tabs */}
          <div className="flex items-center gap-2 p-1 rounded-xl bg-black/50 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('link');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'link'
                  ? 'bg-[#1ed760] text-black'
                  : 'text-zinc-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Spotify Link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('manual');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'manual'
                  ? 'bg-[#1ed760] text-black'
                  : 'text-zinc-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Paste Song List / CSV</span>
            </button>
          </div>

          {/* Destination & Auto-Add Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-black/40 border border-white/10">
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 mb-1">
                Save Songs To
              </label>
              <select
                value={targetPlaylistId}
                onChange={(e) => setTargetPlaylistId(e.target.value)}
                disabled={isLoading || Boolean(autoImportedPlaylist)}
                className="w-full bg-[#1a1a1a] border border-white/15 focus:border-[#1ed760] rounded-lg px-3 py-1.5 text-xs font-semibold text-white outline-none disabled:opacity-60"
              >
                <option value="__new__">+ Create New Playlist</option>
                {userPlaylists.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    Add to: {pl.name} ({pl.tracks.length} songs)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-4">
              <div className="min-w-0 text-left sm:text-right">
                <p className="text-xs font-bold text-white">Auto-add immediately</p>
                <p className="text-[10px] text-zinc-400">
                  Adds all songs to playlist right on fetch
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoAddImmediately}
                disabled={isLoading}
                onClick={() => setAutoAddImmediately((v) => !v)}
                className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  autoAddImmediately ? 'bg-[#1ed760]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    autoAddImmediately ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Input Forms */}
          {mode === 'link' ? (
            <form onSubmit={handleFetchFromLink} className="space-y-2.5">
              <label className="block text-xs font-bold text-white">
                Spotify Playlist, Album, or Song Link
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 flex items-center">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://open.spotify.com/playlist/..."
                    className="w-full bg-black/60 border border-white/15 focus:border-[#1ed760] rounded-xl pl-3.5 pr-20 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="absolute right-2 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-zinc-200 flex items-center gap-1 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3 h-3 text-[#1ed760]" />
                    <span>Paste</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 rounded-xl bg-[#1ed760] hover:bg-[#1fdf64] disabled:opacity-60 text-black font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 transition-transform active:scale-95 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Resolving...</span>
                    </>
                  ) : (
                    <span>{autoAddImmediately ? 'Fetch & Add Songs' : 'Fetch Songs'}</span>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleFetchFromManual} className="space-y-2.5">
              <label className="block text-xs font-bold text-white">
                Paste Songs (`Title - Artist`, one per line) or Exportify CSV
              </label>
              <textarea
                rows={5}
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder={
                  'Die With A Smile - Lady Gaga, Bruno Mars\nAPT. - ROSÉ, Bruno Mars\nBlinding Lights - The Weeknd'
                }
                className="w-full bg-black/60 border border-white/15 focus:border-[#1ed760] rounded-xl p-3 text-xs text-white placeholder:text-zinc-500 outline-none resize-y"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 rounded-xl bg-[#1ed760] hover:bg-[#1fdf64] disabled:opacity-60 text-black font-extrabold text-xs flex items-center gap-2 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Adding...</span>
                    </>
                  ) : (
                    <>
                      <Music2 className="w-4 h-4" />
                      <span>{autoAddImmediately ? 'Find & Add Songs' : 'Find Songs'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Step-by-Step Instructions Panel */}
          <div className="rounded-xl bg-[#1b1b1b] border border-white/10 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowInstructions((v) => !v)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-white/5 transition-colors cursor-pointer"
            >
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#1ed760]" />
                How to copy your Spotify playlist link &amp; add songs
              </span>
              <span className="text-[11px] font-semibold text-[#1ed760]">
                {showInstructions ? 'Hide' : 'Show guide'}
              </span>
            </button>

            {showInstructions && (
              <div className="px-4 pb-3.5 pt-1 border-t border-white/5 space-y-2.5 text-xs text-[#c7c7c7]">
                <ol className="space-y-1.5 list-decimal list-inside">
                  <li>
                    Open the <strong>Spotify</strong> app or{' '}
                    <span className="text-white font-medium">open.spotify.com</span> and go to any{' '}
                    <strong>Playlist</strong>, <strong>Album</strong>, or <strong>Song</strong>.
                  </li>
                  <li>
                    Make sure the playlist is set to <strong>Public</strong> (Tap <strong>⋮ / ⋯</strong> →{' '}
                    <em>Make public</em> if it&apos;s private).
                  </li>
                  <li>
                    Tap <strong>⋮ / ⋯ (Menu)</strong> → <strong>Share</strong> →{' '}
                    <strong>Copy link to playlist</strong>.
                  </li>
                  <li>
                    <strong>Paste the link</strong> above and tap{' '}
                    <strong className="text-[#1ed760]">
                      {autoAddImmediately ? 'Fetch & Add Songs' : 'Fetch Songs'}
                    </strong>
                    .
                  </li>
                  <li>
                    Any songs missing from Spootify are automatically found across 320kbps &amp; YouTube audio
                    sources and added immediately to both your playlist and Spootify&apos;s searchable catalog!
                  </li>
                </ol>
                <p className="text-[11px] text-zinc-400 bg-black/40 rounded-lg px-3 py-2 border border-white/5">
                  <strong>Have a Private playlist?</strong> Switch to the{' '}
                  <button
                    type="button"
                    onClick={() => setMode('manual')}
                    className="text-[#1ed760] font-semibold hover:underline cursor-pointer"
                  >
                    Paste Song List / CSV
                  </button>{' '}
                  tab and paste song names (`Song - Artist`) or an Exportify CSV anytime.
                </p>
              </div>
            )}
          </div>

          {/* Error Notice */}
          {errorMsg && (
            <div className="bg-rose-950/50 border border-rose-500/30 rounded-xl p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-2">
                <p className="leading-relaxed">{errorMsg}</p>
                {showPrivateHint && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('manual');
                      setErrorMsg(null);
                    }}
                    className="px-3 py-1 rounded-full bg-white text-black font-bold text-[11px] hover:bg-zinc-200 cursor-pointer"
                  >
                    Switch to Paste Song List / CSV
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Live Fetching / Auto-Resolving Progress */}
          {isLoading && (
            <div className="p-4 rounded-xl bg-zinc-900 border border-[#1ed760]/30 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-white flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1ed760]" />
                  {statusLabel}
                </span>
                {progress && (
                  <span className="font-mono text-[#1ed760] font-bold">
                    {progress.completed} / {progress.total} ({progress.autoAdded} auto-added)
                  </span>
                )}
              </div>

              {progress && progress.total > 0 && (
                <>
                  <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-[#1ed760] transition-all duration-200"
                      style={{
                        width: `${Math.min(100, Math.round((progress.completed / progress.total) * 100))}%`,
                      }}
                    />
                  </div>
                  {progress.currentTitle && (
                    <p className="text-[11px] text-zinc-400 truncate">
                      Resolving: {progress.currentTitle}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* Auto-Added Confirmation Banner */}
          {!isLoading && autoImportedPlaylist && (
            <div className="p-4 rounded-xl bg-[#1ed760]/12 border border-[#1ed760]/40 space-y-3 animate-fadeIn">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#1ed760] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-white">
                    All {resolvedItems.length} songs added to &quot;{autoImportedPlaylist.name}&quot;!
                  </p>
                  <p className="text-xs text-zinc-300 mt-0.5">
                    {autoAddedCount > 0
                      ? `${autoAddedCount} missing songs were automatically discovered and added to Spootify's catalog & search.`
                      : 'All songs matched from Spootify catalog and saved to your library.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Review & Track List View */}
          {!isLoading && resolvedItems.length > 0 && (
            <div className="space-y-4 pt-1">
              {!autoImportedPlaylist && (
                <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-white/10 flex flex-col sm:flex-row gap-3.5">
                  <div className="w-20 h-20 rounded-lg bg-zinc-800 overflow-hidden shrink-0 border border-white/10 flex items-center justify-center">
                    {coverUrl || selectedTracks[0]?.coverUrl ? (
                      <img
                        src={coverUrl || selectedTracks[0]?.coverUrl}
                        alt={playlistName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Disc3 className="w-8 h-8 text-[#1ed760]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-400 mb-1">
                        Playlist Name
                      </label>
                      <input
                        type="text"
                        value={playlistName}
                        onChange={(e) => setPlaylistName(e.target.value)}
                        disabled={targetPlaylistId !== '__new__'}
                        className="w-full bg-black/50 border border-white/15 focus:border-[#1ed760] disabled:opacity-50 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-bold text-white outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Count Bar */}
              <div className="flex items-center justify-between text-xs px-1">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1ed760]" />
                  {autoImportedPlaylist
                    ? `${resolvedItems.length} songs saved (${autoAddedCount} newly auto-added to catalog)`
                    : `${selectedTracks.length} of ${resolvedItems.length} songs ready (${autoAddedCount} auto-added to catalog)`}
                </span>
                {!autoImportedPlaylist && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleAllMatched(true)}
                      className="text-[#1ed760] font-semibold hover:underline cursor-pointer"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAllMatched(false)}
                      className="text-zinc-400 font-semibold hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {/* Track Checklist */}
              <div className="max-h-64 overflow-y-auto overscroll-contain space-y-1.5 pr-1">
                {resolvedItems.map((item, idx) => (
                  <div
                    key={`${item.raw.title}-${idx}`}
                    onClick={() => !autoImportedPlaylist && toggleItemSelection(idx)}
                    className={`p-2.5 rounded-xl border flex items-center gap-3 transition-colors ${
                      autoImportedPlaylist || item.selected
                        ? 'bg-[#1ed760]/10 border-[#1ed760]/40'
                        : 'bg-zinc-900/70 border-white/10 hover:bg-zinc-900'
                    } ${!autoImportedPlaylist ? 'cursor-pointer' : ''}`}
                  >
                    {!autoImportedPlaylist && (
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                          item.selected
                            ? 'bg-[#1ed760] border-[#1ed760] text-black'
                            : 'border-white/25 bg-black/40'
                        }`}
                      >
                        {item.selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    )}

                    {item.track.coverUrl ? (
                      <img
                        src={item.track.coverUrl}
                        alt={item.raw.title}
                        className="w-10 h-10 rounded object-cover shrink-0 bg-zinc-800"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded bg-zinc-800 flex items-center justify-center shrink-0">
                        <Music2 className="w-4 h-4 text-zinc-500" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">
                        {item.track.title}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {item.track.artist || 'Unknown Artist'}
                      </p>
                    </div>

                    <span className="text-[11px] font-medium text-zinc-400 shrink-0">
                      {item.autoAdded ? 'Added' : 'Matched'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-white/10 bg-[#181818] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={resolvedItems.length > 0 ? handleReset : handleClose}
            className="px-4 py-2 rounded-full border border-white/15 hover:border-white/30 text-xs font-bold text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            {resolvedItems.length > 0 ? 'Import Another' : 'Cancel'}
          </button>

          {autoImportedPlaylist ? (
            <button
              type="button"
              onClick={handleOpenAutoImported}
              className="px-6 py-2.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-[0_6px_20px_rgba(30,215,96,0.3)] transition-transform active:scale-95 cursor-pointer"
            >
              <span>Open Playlist Now</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          ) : (
            resolvedItems.length > 0 && (
              <button
                type="button"
                onClick={handleImportConfirm}
                disabled={selectedTracks.length === 0}
                className="px-6 py-2.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] disabled:opacity-50 text-black font-extrabold text-xs sm:text-sm shadow-[0_6px_20px_rgba(30,215,96,0.3)] transition-transform active:scale-95 cursor-pointer"
              >
                Import {selectedTracks.length} {selectedTracks.length === 1 ? 'Song' : 'Songs'}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};
