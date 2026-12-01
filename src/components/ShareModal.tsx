import React, { useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Share2,
  X,
  Code,
  MessageSquare,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { SpootifyLogo } from './SpootifyLogo';
import { getProfessionalAppUrl } from '../utils/api-client';
import { handleImageFallback, getTrackCover } from '../utils/player-logic';

export const ShareModal: React.FC = () => {
  const { isShareModalOpen, setIsShareModalOpen, trackToShare, currentTrack, showToast } =
    useMusic();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  const track = trackToShare || currentTrack;
  if (!isShareModalOpen || !track) return null;

  const baseUrl = getProfessionalAppUrl();
  const shareUrl = `${baseUrl}/track/${encodeURIComponent(track.id)}`;
  const shareText = `Listen to "${track.title}" by ${track.artist} on Spootify`;

  const copyTextToClipboard = async (text: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback to execCommand
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-999999px';
      textarea.style.top = '-999999px';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const successful = document.execCommand('copy');
      textarea.remove();
      return successful;
    } catch {
      return false;
    }
  };

  const handleCopyLink = async () => {
    await copyTextToClipboard(shareUrl);
    setCopiedLink(true);
    showToast('Link copied to clipboard');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyEmbed = async () => {
    const embedCode = `<iframe src="${shareUrl}?embed=true" width="100%" height="152" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
    await copyTextToClipboard(embedCode);
    setCopiedEmbed(true);
    showToast('Embed code copied');
    setTimeout(() => setCopiedEmbed(false), 2000);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: `${track.title} - ${track.artist}`,
          text: shareText,
          url: shareUrl,
        });
        setIsShareModalOpen(false);
      } catch {
        // User cancelled or share dismissed
      }
    } else {
      handleCopyLink();
    }
  };

  const shareToPlatform = async (platform: 'whatsapp' | 'twitter' | 'messages' | 'facebook') => {
    const encUrl = encodeURIComponent(shareUrl);
    const encText = encodeURIComponent(`${shareText}\n${shareUrl}`);

    let targetUrl = '';
    if (platform === 'whatsapp') {
      targetUrl = `https://api.whatsapp.com/send?text=${encText}`;
    } else if (platform === 'twitter') {
      targetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encUrl}`;
    } else if (platform === 'facebook') {
      targetUrl = `https://www.facebook.com/sharer/sharer.php?u=${encUrl}`;
    } else if (platform === 'messages') {
      targetUrl = `sms:?&body=${encText}`;
    }

    await copyTextToClipboard(`${shareText} ${shareUrl}`);
    showToast(`Share link copied (${shareUrl})`);

    if (targetUrl && typeof document !== 'undefined') {
      const link = document.createElement('a');
      link.href = targetUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  };

  // Soundwave heights for authentic Spootify Code barcode representation
  const soundwaveBars = [
    8, 16, 22, 12, 20, 26, 14, 24, 10, 26, 18, 28, 18, 24, 12, 20, 26, 14, 22, 12, 16, 8,
  ];

  return (
    <div
      role="dialog"
      aria-label="Share"
      onClick={() => setIsShareModalOpen(false)}
      className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] select-none animate-fadeIn overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#181818] border-t sm:border border-white/10 rounded-t-[28px] sm:rounded-2xl w-full sm:max-w-md max-h-[calc(100dvh-3.25rem)] sm:max-h-[88dvh] overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar p-5 sm:p-6 pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1.25rem))] shadow-2xl space-y-4 animate-sheet-up sm:animate-scaleUp"
      >
        {/* Mobile Grab Pill */}
        <div className="sm:hidden w-12 h-1 bg-white/20 rounded-full mx-auto -mt-1 mb-2" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-1">
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">Share</h2>
          <button
            onClick={() => setIsShareModalOpen(false)}
            aria-label="Close share"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Spootify Canvas Card with Official Spootify Code Barcode */}
        <div className="bg-[#121212] rounded-xl p-4 border border-white/5 flex flex-col items-center shadow-lg">
          <div className="w-44 h-44 sm:w-48 sm:h-48 rounded-[4px] overflow-hidden shadow-[0_16px_36px_rgba(0,0,0,0.8)] bg-[#282828]">
            <img
              src={getTrackCover(track)}
              alt={track.title}
              data-artist={track.artist}
              data-title={track.title}
              onError={handleImageFallback}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="w-full text-center mt-3 px-2 min-w-0">
            <p className="text-sm sm:text-base font-bold text-white truncate">
              {track.title}
            </p>
            <p className="text-xs text-[#b3b3b3] truncate mt-0.5">
              {track.artist}
            </p>
          </div>

          {/* Soundwave Code Bar */}
          <div className="w-full max-w-[280px] bg-black/80 rounded-full px-3.5 py-2.5 mt-3.5 border border-white/10 flex items-center gap-3 overflow-hidden shadow-inner">
            <SpootifyLogo className="w-6 h-6 shrink-0" />
            <div className="flex items-center justify-between flex-1 min-w-0 h-7">
              {soundwaveBars.map((height, i) => (
                <span
                  key={i}
                  className="w-[2.5px] rounded-full bg-white/90 shrink-0"
                  style={{ height: `${height}px` }}
                />
              ))}
            </div>
          </div>

          <div className="w-full max-w-[280px] mt-2.5 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-zinc-300 truncate">{shareUrl}</span>
            <button
              onClick={handleCopyLink}
              className="text-[10px] font-bold text-[#1ed760] hover:underline shrink-0 cursor-pointer"
            >
              {copiedLink ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Spootify Standard Share Action Grid */}
        <div className="grid grid-cols-4 gap-2 pt-1">
          {/* 1. Copy Link */}
          <button
            onClick={handleCopyLink}
            aria-label="Copy link"
            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer group"
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                copiedLink ? 'bg-[#1ed760] text-black' : 'bg-[#282828] text-white group-hover:bg-[#333]'
              }`}
            >
              {copiedLink ? <Check className="w-5 h-5 stroke-[2.5]" /> : <Link2 className="w-5 h-5" />}
            </div>
            <span className="text-[11px] font-medium text-white/90 truncate max-w-[70px]">
              {copiedLink ? 'Copied' : 'Copy link'}
            </span>
          </button>

          {/* 2. WhatsApp */}
          <button
            onClick={() => shareToPlatform('whatsapp')}
            aria-label="Share to WhatsApp"
            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-md">
              <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.97.531 1.77.813 2.796.813 3.179 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.768-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.694.074-2.029-.477-1.705-.705-2.799-2.451-2.884-2.565-.085-.114-.687-.912-.687-1.74 0-.829.434-1.237.589-1.408.155-.171.339-.214.453-.214.114 0 .227.001.326.006.104.005.244-.04.382.291.144.344.494 1.204.537 1.292.043.088.072.19.014.305-.058.115-.088.187-.174.288-.087.101-.183.226-.261.304-.088.087-.179.182-.077.357.101.174.45 0.742.966 1.202.664.591 1.224.773 1.398.86.174.088.277.073.38-.044.104-.117.447-.521.567-.7.119-.179.239-.149.4-.089.162.06 1.026.484 1.202.572.176.088.293.131.336.205.043.074.043.431-.101.836z" />
              </svg>
            </div>
            <span className="text-[11px] font-medium text-white/90 truncate max-w-[70px]">
              WhatsApp
            </span>
          </button>

          {/* 3. X (Twitter) */}
          <button
            onClick={() => shareToPlatform('twitter')}
            aria-label="Share to X"
            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-full bg-black border border-white/20 text-white flex items-center justify-center shadow-md">
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </div>
            <span className="text-[11px] font-medium text-white/90 truncate max-w-[70px]">
              X
            </span>
          </button>

          {/* 4. Messages / SMS */}
          <button
            onClick={() => shareToPlatform('messages')}
            aria-label="Send in Messages"
            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-full bg-[#34C759] text-white flex items-center justify-center shadow-md">
              <MessageSquare className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-medium text-white/90 truncate max-w-[70px]">
              Messages
            </span>
          </button>
        </div>

        {/* Secondary Row: Native Device Share & HTML Embed */}
        <div className="flex items-center gap-2 pt-2 border-t border-white/10">
          <button
            onClick={handleNativeShare}
            className="flex-1 py-2.5 px-3 rounded-full bg-white/10 hover:bg-white/15 active:scale-98 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>More options</span>
          </button>

          <button
            onClick={handleCopyEmbed}
            className="py-2.5 px-4 rounded-full bg-white/10 hover:bg-white/15 active:scale-98 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            title="Copy embed snippet"
          >
            {copiedEmbed ? <Check className="w-3.5 h-3.5 text-[#1ed760]" /> : <Code className="w-3.5 h-3.5" />}
            <span>{copiedEmbed ? 'Copied' : 'Embed'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
