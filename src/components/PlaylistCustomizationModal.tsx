import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Globe,
  Image as ImageIcon,
  Lock,
  Music,
  Palette,
  Upload,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { Playlist } from '../types/music';
import { SpootifyLogo } from './SpootifyLogo';

interface CoverPreset {
  id: string;
  name: string;
  url: string;
  accentColor: string;
}

const COVER_PRESETS: CoverPreset[] = [
  {
    id: 'emerald',
    name: 'Emerald Neon',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
    accentColor: '#1ed760',
  },
  {
    id: 'violet',
    name: 'Midnight Violet',
    url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=600&auto=format&fit=crop&q=80',
    accentColor: '#8b5cf6',
  },
  {
    id: 'sunset',
    name: 'Sunset Chill',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80',
    accentColor: '#f97316',
  },
  {
    id: 'vinyl',
    name: 'Retro Vinyl',
    url: 'https://images.unsplash.com/photo-1539375665275-f9de415ef9ac?w=600&auto=format&fit=crop&q=80',
    accentColor: '#eab308',
  },
  {
    id: 'crimson',
    name: 'Cyber Crimson',
    url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
    accentColor: '#f43f5e',
  },
  {
    id: 'cyan',
    name: 'Acoustic Cyan',
    url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
    accentColor: '#06b6d4',
  },
  {
    id: 'indigo',
    name: 'Dark Studio',
    url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
    accentColor: '#6366f1',
  },
  {
    id: 'velvet',
    name: 'Velvet Beats',
    url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
    accentColor: '#ec4899',
  },
];

const ACCENT_COLORS = [
  { label: 'Spootify Emerald', value: '#1ed760' },
  { label: 'Royal Violet', value: '#8b5cf6' },
  { label: 'Ocean Cyan', value: '#06b6d4' },
  { label: 'Sunset Orange', value: '#f97316' },
  { label: 'Fiery Crimson', value: '#f43f5e' },
  { label: 'Amber Gold', value: '#eab308' },
  { label: 'Deep Indigo', value: '#6366f1' },
  { label: 'Slate Smoke', value: '#475569' },
];

interface PlaylistCustomizationModalProps {
  onPlaylistCreated?: (playlist: Playlist) => void;
}

export const PlaylistCustomizationModal: React.FC<PlaylistCustomizationModalProps> = ({
  onPlaylistCreated,
}) => {
  const {
    isCreatePlaylistModalOpen,
    setIsCreatePlaylistModalOpen,
    setIsSpotifyImportOpen,
    editingPlaylist,
    setEditingPlaylist,
    userPlaylists,
    createPlaylist,
    updatePlaylist,
    showToast,
  } = useMusic();

  const isEditing = Boolean(editingPlaylist);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [accentColor, setAccentColor] = useState('#1ed760');
  const [isPrivate, setIsPrivate] = useState(false);
  const [activeTab, setActiveTab] = useState<'presets' | 'url' | 'upload'>('presets');
  const [customUrlInput, setCustomUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize or reset form state whenever modal opens or editing target changes
  useEffect(() => {
    if (isCreatePlaylistModalOpen) {
      if (editingPlaylist) {
        setName(editingPlaylist.name || '');
        setDescription(editingPlaylist.description || '');
        setCoverUrl(editingPlaylist.coverUrl || COVER_PRESETS[0].url);
        setAccentColor(editingPlaylist.accentColor || '#1ed760');
        setIsPrivate(Boolean(editingPlaylist.isPrivate));
      } else {
        const defaultIndex = userPlaylists.length + 1;
        setName(`My Playlist #${defaultIndex}`);
        setDescription('');
        setCoverUrl(COVER_PRESETS[(defaultIndex - 1) % COVER_PRESETS.length].url);
        setAccentColor(COVER_PRESETS[(defaultIndex - 1) % COVER_PRESETS.length].accentColor);
        setIsPrivate(false);
      }
      setCustomUrlInput('');
      setActiveTab('presets');
    }
  }, [isCreatePlaylistModalOpen, editingPlaylist, userPlaylists.length]);

  if (!isCreatePlaylistModalOpen) return null;

  const handleClose = () => {
    setIsCreatePlaylistModalOpen(false);
    setEditingPlaylist(null);
  };

  const handlePresetSelect = (preset: CoverPreset) => {
    setCoverUrl(preset.url);
    setAccentColor(preset.accentColor);
  };

  const handleCustomUrlApply = () => {
    if (customUrlInput.trim()) {
      setCoverUrl(customUrlInput.trim());
      showToast('Custom cover URL applied');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }

    // Limit to 5MB
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image file too large (max 5MB)');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverUrl(reader.result);
        showToast('Custom photo uploaded');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || `My Playlist #${userPlaylists.length + 1}`;
    const finalDescription = description.trim();
    const finalCover = coverUrl.trim() || COVER_PRESETS[0].url;

    if (isEditing && editingPlaylist) {
      updatePlaylist(editingPlaylist.id, {
        name: finalName,
        description: finalDescription,
        coverUrl: finalCover,
        accentColor,
        isPrivate,
      });
      handleClose();
    } else {
      const created = createPlaylist({
        name: finalName,
        description: finalDescription,
        coverUrl: finalCover,
        accentColor,
        isPrivate,
      });
      handleClose();
      if (onPlaylistCreated) {
        onPlaylistCreated(created);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-md flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden select-none animate-in fade-in duration-150"
      role="dialog"
      aria-label={isEditing ? 'Edit Playlist Details' : 'Create Playlist'}
    >
      <div className="fixed inset-0" onClick={handleClose} />

      <div className="relative z-10 bg-[#282828] border border-white/10 rounded-xl max-w-xl w-full max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] overflow-y-auto overscroll-contain p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)] text-white space-y-5">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <SpootifyLogo className="w-7 h-7" />
            <h2 className="text-xl font-bold tracking-tight text-white">
              {isEditing ? 'Edit details' : 'Create playlist'}
            </h2>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close"
            className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Main Layout: Cover Art on Left, Name & Description on Right (Classic Spootify Layout) */}
          <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-4 items-start">
            {/* Square Cover Art Preview + Click to Upload */}
            <div className="flex flex-col items-center sm:items-start gap-2">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="group relative w-40 h-40 rounded-lg overflow-hidden bg-[#181818] shadow-[0_12px_32px_rgba(0,0,0,0.5)] border border-white/10 cursor-pointer shrink-0"
                title="Click to change playlist photo"
              >
                <img
                  src={coverUrl || COVER_PRESETS[0].url}
                  alt="Playlist Artwork"
                  className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-200"
                />

                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 text-center p-2 text-white">
                  <Camera className="w-8 h-8 stroke-[1.5]" />
                  <span className="text-xs font-bold leading-tight">Choose photo</span>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                aria-label="Upload photo"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-bold text-[#b3b3b3] hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload image file</span>
              </button>
            </div>

            {/* Inputs: Name, Description */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#b3b3b3] mb-1">
                  Playlist Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Add a name"
                  maxLength={100}
                  className="w-full bg-[#3e3e3e]/60 focus:bg-[#333333] border border-transparent focus:border-[#535353] rounded-md px-3 py-2 text-sm text-white font-semibold outline-none transition-all placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#b3b3b3] mb-1">
                  Description <span className="font-normal text-zinc-500">(Optional)</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add an optional description"
                  rows={3}
                  maxLength={300}
                  className="w-full bg-[#3e3e3e]/60 focus:bg-[#333333] border border-transparent focus:border-[#535353] rounded-md px-3 py-2 text-xs text-white outline-none resize-none transition-all placeholder:text-zinc-500"
                />
              </div>

              {/* Public vs Private Playlist Toggle */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5 text-xs text-[#b3b3b3]">
                  {isPrivate ? (
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Globe className="w-3.5 h-3.5 text-[#1ed760]" />
                  )}
                  <span className="font-medium">
                    {isPrivate ? 'Private Playlist' : 'Public Playlist'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPrivate(!isPrivate)}
                  className={`text-xs font-bold px-3 py-1 rounded-full border transition-colors cursor-pointer ${
                    isPrivate
                      ? 'bg-amber-400/10 border-amber-400/40 text-amber-300'
                      : 'bg-[#1ed760]/10 border-[#1ed760]/40 text-[#1ed760]'
                  }`}
                >
                  {isPrivate ? 'Make Public' : 'Make Private'}
                </button>
              </div>
            </div>
          </div>

          {/* Artwork & Accent Color Customizer Tabs */}
          <div className="pt-2 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#1ed760]" />
                Customize Aesthetic & Theme
              </span>

              {/* Tabs */}
              <div className="flex items-center gap-1 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setActiveTab('presets')}
                  className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                    activeTab === 'presets'
                      ? 'bg-white text-black'
                      : 'text-[#b3b3b3] hover:text-white'
                  }`}
                >
                  Presets
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('url')}
                  className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                    activeTab === 'url'
                      ? 'bg-white text-black'
                      : 'text-[#b3b3b3] hover:text-white'
                  }`}
                >
                  Paste URL
                </button>
              </div>
            </div>

            {/* Presets Tab */}
            {activeTab === 'presets' && (
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {COVER_PRESETS.map((preset) => {
                  const isSelected = coverUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePresetSelect(preset)}
                      className={`relative aspect-square rounded-md overflow-hidden border-2 transition-all cursor-pointer group ${
                        isSelected
                          ? 'border-[#1ed760] scale-105 shadow-md shadow-[#1ed760]/20'
                          : 'border-transparent hover:border-white/30'
                      }`}
                      title={preset.name}
                    >
                      <img
                        src={preset.url}
                        alt={preset.name}
                        className="w-full h-full object-cover"
                      />
                      {isSelected && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <Check className="w-4 h-4 text-[#1ed760] stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Custom URL Tab */}
            {activeTab === 'url' && (
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="flex-1 bg-[#3e3e3e]/60 focus:bg-[#333333] border border-transparent focus:border-[#535353] rounded-md px-3 py-1.5 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={handleCustomUrlApply}
                  className="px-3 py-1.5 rounded-md bg-white text-black font-bold text-xs hover:bg-zinc-200 transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}

            {/* Accent Gradient Color Palette */}
            <div>
              <p className="text-[11px] font-semibold text-[#b3b3b3] mb-1.5">
                Spootify Ambient Gradient Color
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {ACCENT_COLORS.map((col) => {
                  const isSelected = accentColor.toLowerCase() === col.value.toLowerCase();
                  return (
                    <button
                      key={col.value}
                      type="button"
                      onClick={() => setAccentColor(col.value)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer border ${
                        isSelected
                          ? 'scale-110 border-white shadow-[0_0_12px_rgba(255,255,255,0.4)]'
                          : 'border-white/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: col.value }}
                      title={col.label}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
            {!isEditing ? (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  setIsSpotifyImportOpen(true);
                }}
                className="px-3.5 py-2 rounded-full bg-[#1ed760]/15 border border-[#1ed760]/40 text-xs font-bold text-[#1ed760] hover:bg-[#1ed760]/25 transition-colors cursor-pointer"
              >
                Import from Spotify Link
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 rounded-full text-xs font-bold text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="px-8 py-2.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black font-bold text-xs transition-transform hover:scale-105 active:scale-95 shadow-[0_4px_16px_rgba(30,215,96,0.3)] cursor-pointer"
              >
                {isEditing ? 'Save changes' : 'Create & Open'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
