import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Flag,
  Link2,
  Loader2,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { formatTime, getTrackCover, handleImageFallback } from '../utils/player-logic';
import {
  fetchAllTrackVersions,
  resolveCustomYoutubeCandidate,
  resolvePreviewStreamUrl,
  TrackReportReason,
  TrackVersionCandidate,
} from '../utils/track-verification';
import { SpootifyLogo } from './SpootifyLogo';

export const ReportTrackModal: React.FC = () => {
  const {
    isReportModalOpen,
    closeReportTrackModal,
    trackToReport,
    applyReportedOriginalVersion,
    isPlaying,
    togglePlay,
    showToast,
  } = useMusic();

  const [reason, setReason] = useState<TrackReportReason>('mismatched');
  const [searchText, setSearchText] = useState('');
  const [versions, setVersions] = useState<TrackVersionCandidate[]>([]);
  const [isLoadingVersions, setIsLoadingVersions] = useState(false);
  const [selectedCandidateKey, setSelectedCandidateKey] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  const [showLinkInput, setShowLinkInput] = useState(false);
  const [youtubeLinkInput, setYoutubeLinkInput] = useState('');
  const [isResolvingLink, setIsResolvingLink] = useState(false);

  const [previewingKey, setPreviewingKey] = useState<string | null>(null);
  const [loadingPreviewKey, setLoadingPreviewKey] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const stopPreview = () => {
    if (previewAudioRef.current) {
      try {
        previewAudioRef.current.pause();
        previewAudioRef.current.src = '';
      } catch {}
    }
    setPreviewingKey(null);
    setLoadingPreviewKey(null);
  };

  useEffect(() => {
    if (!isReportModalOpen || !trackToReport) {
      stopPreview();
      return;
    }

    const cleanTitle = (trackToReport.title || '').replace(/\(.*?\)|\[.*?\]/g, '').trim();
    const primaryArtist = (trackToReport.artist || '').split(/,|&|\bfeat\.?|\bft\.?/i)[0].trim();
    const initialQuery = `${cleanTitle} ${primaryArtist}`.trim();
    setSearchText(initialQuery);
    setReason('mismatched');
    setSelectedCandidateKey(null);
    setShowLinkInput(false);
    setYoutubeLinkInput('');
    setVersions([]);

    const controller = new AbortController();
    fetchAbortRef.current = controller;
    setIsLoadingVersions(true);

    fetchAllTrackVersions(trackToReport, initialQuery, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setVersions(list);
      })
      .catch(() => {
        if (!controller.signal.aborted) setVersions([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingVersions(false);
      });

    return () => {
      controller.abort();
      stopPreview();
    };
  }, [isReportModalOpen, trackToReport]);

  if (!isReportModalOpen || !trackToReport) return null;

  const handleSearchVersions = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchText.trim();
    if (!q) return;

    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    setIsLoadingVersions(true);
    stopPreview();

    try {
      const list = await fetchAllTrackVersions(trackToReport, q, controller.signal);
      if (!controller.signal.aborted) {
        setVersions(list);
      }
    } catch {
      if (!controller.signal.aborted) {
        showToast('Could not search versions');
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingVersions(false);
      }
    }
  };

  const handleResolveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = youtubeLinkInput.trim();
    if (!raw) return;
    setIsResolvingLink(true);
    try {
      const candidate = await resolveCustomYoutubeCandidate(raw, trackToReport);
      if (!candidate) {
        showToast('Enter a valid YouTube or YouTube Music link');
        return;
      }
      setVersions((prev) => [
        candidate,
        ...prev.filter((v) => v.candidateKey !== candidate.candidateKey),
      ]);
      setSelectedCandidateKey(candidate.candidateKey);
      setYoutubeLinkInput('');
      setShowLinkInput(false);
    } finally {
      setIsResolvingLink(false);
    }
  };

  const handleTogglePreview = async (cand: TrackVersionCandidate) => {
    if (previewingKey === cand.candidateKey) {
      stopPreview();
      return;
    }

    stopPreview();
    setLoadingPreviewKey(cand.candidateKey);
    try {
      const streamUrl = await resolvePreviewStreamUrl(cand, 'high');
      if (!streamUrl) {
        showToast('Preview unavailable for this version');
        setLoadingPreviewKey(null);
        return;
      }

      if (isPlaying) {
        togglePlay();
      }

      if (!previewAudioRef.current) {
        previewAudioRef.current = new Audio();
      }
      const audio = previewAudioRef.current;
      audio.src = streamUrl;
      audio.volume = 0.85;
      audio.onended = () => setPreviewingKey(null);
      audio.onerror = () => {
        setPreviewingKey(null);
        setLoadingPreviewKey(null);
      };
      await audio.play();
      setLoadingPreviewKey(null);
      setPreviewingKey(cand.candidateKey);
    } catch {
      setLoadingPreviewKey(null);
      setPreviewingKey(null);
      showToast('Preview unavailable on this connection');
    }
  };

  const selectedCandidate = versions.find((v) => v.candidateKey === selectedCandidateKey) || null;

  const handleConfirmOriginal = async () => {
    if (!selectedCandidate || isApplying) return;
    setIsApplying(true);
    stopPreview();
    try {
      await applyReportedOriginalVersion(trackToReport, selectedCandidate, reason);
      closeReportTrackModal();
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Report mismatched or fake song"
      onClick={() => {
        stopPreview();
        closeReportTrackModal();
      }}
      className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-md flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden animate-fadeIn cursor-pointer select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] flex flex-col bg-[#181818] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.9)] space-y-4 cursor-default animate-in zoom-in-95 duration-150 text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <SpootifyLogo className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
                Report song & choose original
              </h2>
            </div>
          </div>
          <button
            onClick={() => {
              stopPreview();
              closeReportTrackModal();
            }}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Reported Track Pill */}
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] border border-white/5 shrink-0">
          <img
            src={getTrackCover(trackToReport)}
            alt={trackToReport.title}
            data-artist={trackToReport.artist}
            onError={handleImageFallback}
            className="w-11 h-11 rounded-lg object-cover bg-zinc-800 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white truncate">
              {trackToReport.title}
            </p>
            <p className="text-xs text-zinc-400 truncate">
              {trackToReport.artist}
            </p>
          </div>
          <Flag className="w-4 h-4 text-zinc-400 shrink-0 mr-1" />
        </div>

        {/* Reason Toggle */}
        <div className="grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReason('mismatched')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              reason === 'mismatched'
                ? 'bg-white/15 border-white/30 text-white'
                : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            Mismatched song
          </button>
          <button
            type="button"
            onClick={() => setReason('fake')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              reason === 'fake'
                ? 'bg-white/15 border-white/30 text-white'
                : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            Fake / wrong audio
          </button>
        </div>

        {/* Search All Available Versions + Optional YouTube Link */}
        <div className="space-y-2 shrink-0">
          <form onSubmit={handleSearchVersions} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search song name & artist..."
                className="w-full bg-[#242424] border border-white/10 focus:border-[#1ed760] rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isLoadingVersions}
              className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              Find
            </button>
          </form>

          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400">
              Select the original version
            </span>
            <button
              type="button"
              onClick={() => setShowLinkInput((v) => !v)}
              className="flex items-center gap-1 text-[11px] font-semibold text-[#1ed760] hover:underline cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              {showLinkInput ? 'Hide link input' : 'Paste YouTube link'}
            </button>
          </div>

          {showLinkInput && (
            <form onSubmit={handleResolveLink} className="flex items-center gap-2 pt-0.5">
              <input
                type="text"
                value={youtubeLinkInput}
                onChange={(e) => setYoutubeLinkInput(e.target.value)}
                placeholder="https://youtu.be/... or YouTube link"
                className="flex-1 bg-[#242424] border border-white/15 focus:border-[#1ed760] rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none"
              />
              <button
                type="submit"
                disabled={isResolvingLink}
                className="px-3 py-1.5 rounded-lg bg-[#1ed760] text-black font-bold text-xs cursor-pointer shrink-0 disabled:opacity-60"
              >
                {isResolvingLink ? 'Adding...' : 'Add'}
              </button>
            </form>
          )}
        </div>

        {/* Available Versions List */}
        <div className="flex-1 min-h-[180px] overflow-y-auto custom-scrollbar space-y-1.5 pr-1">
          {isLoadingVersions ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-zinc-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#1ed760]" />
              <p className="text-xs font-medium">Searching all available versions...</p>
            </div>
          ) : versions.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <p className="text-xs text-zinc-400">
                No matching versions found for that search.
              </p>
              <p className="text-[11px] text-zinc-500">
                Try editing the song name or paste a YouTube link above.
              </p>
            </div>
          ) : (
            versions.map((cand) => {
              const isSelected = selectedCandidateKey === cand.candidateKey;
              const isPreviewPlaying = previewingKey === cand.candidateKey;
              const isPreviewLoading = loadingPreviewKey === cand.candidateKey;

              return (
                <div
                  key={cand.candidateKey}
                  onClick={() => setSelectedCandidateKey(cand.candidateKey)}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1ed760]/15 border-[#1ed760]/60'
                      : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.07]'
                  }`}
                >
                  <img
                    src={cand.coverUrl || getTrackCover(trackToReport)}
                    alt={cand.title}
                    onError={handleImageFallback}
                    className="w-11 h-11 rounded-md object-cover bg-zinc-800 shrink-0"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {cand.title}
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {cand.artist} · {formatTime(cand.duration || 210)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePreview(cand);
                    }}
                    aria-label={isPreviewPlaying ? `Stop preview of ${cand.title}` : `Preview ${cand.title}`}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                      isPreviewPlaying
                        ? 'bg-[#1ed760] text-black'
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    {isPreviewLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isPreviewPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    )}
                  </button>

                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#1ed760] border-[#1ed760] text-black'
                        : 'border-zinc-600'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Confirm Action */}
        <div className="flex items-center justify-end gap-2.5 border-t border-white/10 pt-3.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              stopPreview();
              closeReportTrackModal();
            }}
            className="px-4 py-2 rounded-full text-xs font-bold text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedCandidate || isApplying}
            onClick={handleConfirmOriginal}
            className="px-5 py-2.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black text-xs font-extrabold flex items-center gap-2 transition-transform active:scale-95 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isApplying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isApplying ? 'Syncing Original & Lyrics...' : 'Use Original & Sync Lyrics'}
          </button>
        </div>
      </div>
    </div>
  );
};
