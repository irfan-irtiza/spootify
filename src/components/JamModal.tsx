import React, { useState } from 'react';
import {
  Copy,
  Music,
  Plus,
  Radio,
  Users,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { CURATED_TRACKS } from '../data/curated-music';
import { getProfessionalAppUrl } from '../utils/api-client';
import { handleImageFallback, getTrackCover } from '../utils/player-logic';
import { SpootifyLogo } from './SpootifyLogo';

export const JamModal: React.FC = () => {
  const {
    activeJam,
    isJamModalOpen,
    setIsJamModalOpen,
    startJamSession,
    joinJamSession,
    leaveJamSession,
    addToSharedQueue,
    currentUser,
  } = useMusic();

  const [inputCode, setInputCode] = useState('');
  const [userName, setUserName] = useState('');
  const [copied, setCopied] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  if (!isJamModalOpen) return null;

  const handleStart = async () => {
    setIsStarting(true);
    await startJamSession(userName || currentUser?.displayName || 'Host');
    setIsStarting(false);
  };

  const handleJoin = async () => {
    if (!inputCode.trim()) return;
    await joinJamSession(inputCode.trim(), userName || 'Friend');
  };

  const handleCopyLink = () => {
    if (activeJam) {
      const baseUrl = getProfessionalAppUrl();
      navigator.clipboard.writeText(
        `${baseUrl}/jam/${activeJam.roomCode}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden cursor-pointer"
      role="dialog"
      aria-label="Collaborative Jam Session"
      onClick={() => setIsJamModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#141414] border border-white/10 rounded-2xl max-w-lg w-full max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] overflow-y-auto overscroll-contain p-5 sm:p-8 shadow-2xl space-y-6 animate-in zoom-in-95 duration-150 cursor-default"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <SpootifyLogo className="w-9 h-9" />
            <div>
              <h2 className="text-lg font-bold text-white">
                Jam Session
              </h2>
              <p className="text-xs text-zinc-400">
                Listen together, share the queue, and sync playback with friends
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsJamModalOpen(false)}
            className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
            aria-label="Close Jam Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {activeJam ? (
          /* Active Room View */
          <div className="space-y-5">
            {/* Room Pin Banner */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-[var(--accent-color)]/20 via-white/5 to-transparent border border-[var(--accent-color)]/30 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Jam Room Code
                </p>
                <p className="text-3xl font-extrabold tracking-widest text-white font-mono mt-0.5">
                  {activeJam.roomCode}
                </p>
              </div>
              <button
                onClick={handleCopyLink}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent-color)] text-black font-bold text-xs hover:scale-105 active:scale-95 transition-all shadow-md shadow-[var(--accent-glow)]"
                aria-label="Copy Jam Invite Link"
              >
                <Copy className="w-4 h-4" />
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>

            {/* Synchronized Status */}
            <div className="flex items-center gap-2 text-xs text-zinc-300 bg-white/5 px-3 py-2 rounded-lg border border-white/5">
              <span>Listeners in this room are synced to the same playback position.</span>
            </div>

            {/* Connected Participants */}
            <div>
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                In The Room ({activeJam.participants.length})
              </p>
              <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                {activeJam.participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-white/5"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={p.avatar}
                        alt={p.name}
                        className="w-7 h-7 rounded-full object-cover border border-white/10"
                      />
                      <span className="text-xs font-semibold text-white">{p.name}</span>
                    </div>
                    {p.isHost && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent-color)]/20 text-[var(--accent-color)]">
                        HOST
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Add to Shared Queue Quick Picker */}
            <div>
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                Add to Shared Queue
              </p>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {CURATED_TRACKS.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => addToSharedQueue(t)}
                    className="shrink-0 flex items-center gap-2 p-1.5 pr-2.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-xs text-left transition-colors border border-white/5"
                  >
                    <img
                      src={getTrackCover(t)}
                      alt={t.title}
                      data-artist={t.artist}
                      data-title={t.title}
                      onError={handleImageFallback}
                      className="w-6 h-6 rounded object-cover"
                    />
                    <span className="truncate max-w-[90px] text-zinc-200">{t.title}</span>
                    <Plus className="w-3.5 h-3.5 text-[var(--accent-color)]" />
                  </button>
                ))}
              </div>
            </div>

            {/* Leave Room Button */}
            <button
              onClick={leaveJamSession}
              className="w-full py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold text-xs transition-colors border border-red-500/20"
            >
              Leave Jam Session
            </button>
          </div>
        ) : (
          /* Join or Start View */
          <div className="space-y-6">
            <div>
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                Your Display Name
              </label>
              <input
                type="text"
                placeholder="Your name"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 text-sm text-white placeholder-zinc-500 border border-white/10 focus:border-[var(--accent-color)] outline-none"
              />
            </div>

            {/* Start a new Jam */}
            <div className="p-4 rounded-xl bg-zinc-900 border border-white/5 space-y-3">
              <h3 className="text-sm font-bold text-white">
                Host a Jam
              </h3>
              <p className="text-xs text-zinc-400">
                You control playback, seek, and friends can add their favorite songs to the shared up-next queue.
              </p>
              <button
                onClick={handleStart}
                disabled={isStarting}
                className="w-full py-2.5 rounded-xl bg-[var(--accent-color)] hover:scale-[1.02] active:scale-[0.98] text-black font-extrabold text-sm transition-all shadow-lg shadow-[var(--accent-glow)]"
              >
                {isStarting ? 'Generating Room...' : 'Start a Jam Session'}
              </button>
            </div>

            {/* Join an existing Jam */}
            <div className="p-4 rounded-xl bg-zinc-900 border border-white/5 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-purple-400" />
                Join with a Code
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter 6-digit code"
                  maxLength={8}
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-800 text-sm text-white placeholder-zinc-500 border border-white/10 uppercase tracking-widest font-mono focus:border-[var(--accent-color)] outline-none"
                />
                <button
                  onClick={handleJoin}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black font-bold text-xs transition-colors shrink-0"
                >
                  Join
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
