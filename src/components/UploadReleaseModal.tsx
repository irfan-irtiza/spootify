import React, { useState, useRef } from 'react';
import { X, Upload, Music, Image as ImageIcon, FileText, CheckCircle2, Play } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { buildSyncedFromPlainClient } from '../utils/api-client';
import { getTrackCover, DEFAULT_TRACK_COVER } from '../utils/player-logic';
import { SpootifyLogo } from './SpootifyLogo';

export const UploadReleaseModal: React.FC = () => {
  const {
    isUploadReleaseOpen,
    setIsUploadReleaseOpen,
    uploadCustomRelease,
    playTrack,
  } = useMusic();

  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [genre, setGenre] = useState('Pop');
  const [audioUrl, setAudioUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [lyricsText, setLyricsText] = useState('');
  const [autoSyncLyrics, setAutoSyncLyrics] = useState(true);
  const [audioDuration, setAudioDuration] = useState<number>(210);
  const [fileName, setFileName] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const lrcInputRef = useRef<HTMLInputElement>(null);

  if (!isUploadReleaseOpen) return null;

  const handleAudioFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const objectUrl = URL.createObjectURL(file);
    setAudioUrl(objectUrl);

    // Auto-fill title from filename
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    if (!title) {
      if (cleanName.includes(' - ')) {
        const [a, t] = cleanName.split(' - ');
        setArtist(a.trim());
        setTitle(t.trim());
      } else {
        setTitle(cleanName);
      }
    }

    // Measure exact audio duration
    const tempAudio = new Audio(objectUrl);
    tempAudio.onloadedmetadata = () => {
      if (tempAudio.duration && isFinite(tempAudio.duration)) {
        setAudioDuration(Math.round(tempAudio.duration));
      }
    };
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setCoverUrl(objectUrl);
  };

  const handleLrcFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        setLyricsText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = (shouldPlayNow: boolean) => {
    const cleanT = title.trim();
    const cleanA = artist.trim() || 'Unknown Artist';
    if (!cleanT || !audioUrl) return;

    let finalLyrics = lyricsText.trim();
    if (finalLyrics && autoSyncLyrics && !finalLyrics.includes('[')) {
      finalLyrics = buildSyncedFromPlainClient(finalLyrics, cleanT, cleanA, audioDuration);
    }

    const created = uploadCustomRelease({
      title: cleanT,
      artist: cleanA,
      album: album.trim() || `${cleanT} - Single`,
      genre: genre.trim() || 'Custom Release',
      duration: audioDuration,
      audioUrl,
      coverUrl: getTrackCover(coverUrl, cleanA, cleanT),
      lyrics: finalLyrics || undefined,
    });

    if (shouldPlayNow) {
      playTrack(created);
    }

    setIsUploadReleaseOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Upload New Release"
      onClick={() => setIsUploadReleaseOpen(false)}
      className="fixed inset-0 z-[75] bg-black/85 backdrop-blur-md flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] animate-fadeIn overflow-hidden cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] bg-[#121212] border border-white/10 rounded-2xl p-5 sm:p-7 shadow-2xl relative text-left flex flex-col overflow-hidden cursor-default"
      >
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <SpootifyLogo className="w-9 h-9" />
            <div className="min-w-0">
              <h2 className="text-lg sm:text-2xl font-black text-white tracking-tight truncate">
                Upload New Release
              </h2>
              <p className="text-xs text-[#b3b3b3] mt-0.5 line-clamp-2">
                Full-length audio with automatic time-synchronized lyrics
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsUploadReleaseOpen(false)}
            aria-label="Close upload modal"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#b3b3b3] hover:text-white shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 py-4 pr-0.5 overscroll-contain">
          {/* Audio File Input / Dropzone */}
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1.5 flex items-center gap-1.5">
              <Music className="w-4 h-4 text-[#1ed760]" />
              Audio File (MP3, WAV, FLAC, M4A)
            </label>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleAudioFileChange}
              accept="audio/*"
              className="hidden"
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/15 hover:border-[#1ed760] bg-[#181818] rounded-xl p-4 text-center cursor-pointer transition-colors group"
            >
              {fileName ? (
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#1ed760]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="truncate max-w-[260px]">{fileName}</span>
                  <span className="text-zinc-500 font-normal">({audioDuration}s)</span>
                </div>
              ) : (
                <div className="space-y-1">
                  <Upload className="w-6 h-6 mx-auto text-zinc-400 group-hover:text-[#1ed760] transition-colors" />
                  <p className="text-xs font-bold text-white">Click to select audio file from your device</p>
                  <p className="text-[11px] text-zinc-500">Supports full-length lossless audio</p>
                </div>
              )}
            </div>
            {/* Direct audio URL alternative */}
            <input
              type="url"
              placeholder="Or paste direct audio URL (.mp3 / .mp4)"
              value={audioUrl.startsWith('blob:') ? '' : audioUrl}
              onChange={(e) => setAudioUrl(e.target.value)}
              className="mt-2 w-full bg-[#1e1e1e] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#1ed760]"
            />
          </div>

          {/* Title & Artist Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Song Title <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Bolna Tui Bolna"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full bg-[#1e1e1e] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#1ed760]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Artist Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Hridoy Khan"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                required
                className="w-full bg-[#1e1e1e] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#1ed760]"
              />
            </div>
          </div>

          {/* Album & Cover Image Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Album / Single Name
              </label>
              <input
                type="text"
                placeholder="e.g. Bolna Tui - Single"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                className="w-full bg-[#1e1e1e] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#1ed760]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1 flex items-center justify-between">
                <span>Cover Art</span>
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="text-[11px] text-[#1ed760] hover:underline cursor-pointer"
                >
                  Pick Image
                </button>
              </label>
              <input
                type="file"
                ref={imageInputRef}
                onChange={handleImageFileChange}
                accept="image/*"
                className="hidden"
              />
              <input
                type="url"
                placeholder="Paste image URL"
                value={coverUrl.startsWith('blob:') ? '' : coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="w-full bg-[#1e1e1e] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#1ed760]"
              />
            </div>
          </div>

          {/* Lyrics & Auto-Sync Section */}
          <div className="bg-[#181818] border border-white/10 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#1ed760]" />
                Lyrics (.LRC or Plain Text)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={lrcInputRef}
                  onChange={handleLrcFileChange}
                  accept=".lrc,.txt"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => lrcInputRef.current?.click()}
                  className="text-[11px] text-zinc-400 hover:text-white underline cursor-pointer"
                >
                  Upload .lrc
                </button>
              </div>
            </div>

            <textarea
              rows={4}
              placeholder="Paste song lyrics here... We will automatically synchronize every line to the audio playback!"
              value={lyricsText}
              onChange={(e) => setLyricsText(e.target.value)}
              className="w-full bg-[#242424] border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#1ed760] font-mono leading-relaxed resize-none"
            />

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={autoSyncLyrics}
                onChange={(e) => setAutoSyncLyrics(e.target.checked)}
                className="rounded text-[#1ed760] focus:ring-[#1ed760]"
              />
              <span className="text-[11px] text-zinc-300 font-medium">
                Auto-synchronize lyrics to song duration
              </span>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              onClick={() => handleSubmit(true)}
              disabled={!title.trim() || !audioUrl}
              className="flex-1 py-3 px-4 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] disabled:opacity-40 disabled:cursor-not-allowed text-black font-bold text-xs flex items-center justify-center gap-2 transition-transform hover:scale-[1.02] cursor-pointer shadow-lg"
            >
              <Play className="w-4 h-4 fill-black" />
              <span>Upload & Play Now</span>
            </button>
            <button
              onClick={() => handleSubmit(false)}
              disabled={!title.trim() || !audioUrl}
              className="py-3 px-5 rounded-full border border-white/20 hover:border-white disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Save to Library
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
