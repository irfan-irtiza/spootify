import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  FileText,
  Lock,
  ExternalLink,
  Printer,
  Copy,
  Check,
  Scale,
  HelpCircle,
  Mail,
  ChevronRight,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { SpootifyLogo } from './SpootifyLogo';

interface LegalModalProps {
  initialTab?: 'terms' | 'privacy';
}

export const LegalModal: React.FC<LegalModalProps> = () => {
  const {
    isLegalModalOpen,
    setIsLegalModalOpen,
    legalModalTab,
    setLegalModalTab,
    showToast,
  } = useMusic();

  const [copiedLink, setCopiedLink] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  if (!isLegalModalOpen) return null;

  const currentTab = legalModalTab || 'terms';

  const handleCopyLink = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://spootify.web.app';
    const link = `${origin}/${currentTab}.html`;
    navigator.clipboard?.writeText(link);
    setCopiedLink(true);
    showToast(`Copied ${currentTab === 'terms' ? 'Terms of Service' : 'Privacy Policy'} link!`);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Spootify Legal Center"
      className="fixed inset-0 z-[95] bg-black/85 backdrop-blur-md flex items-center justify-center px-3 sm:px-5 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] animate-fadeIn select-text overflow-hidden"
      onClick={() => setIsLegalModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[calc(100dvh-4.5rem)] sm:max-h-[90dvh] bg-[#121212] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scaleUp"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-900/80 shrink-0">
          <div className="flex items-center gap-3">
            <SpootifyLogo className="w-8 h-8" />
            <div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                Terms &amp; Privacy
              </h2>
              <p className="text-[11px] text-zinc-400">
                Spootify
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              title="Copy public link"
              className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4 text-[#1ed760]" /> : <Copy className="w-4 h-4" />}
            </button>
            <button
              onClick={handlePrint}
              title="Print document"
              className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer hidden sm:block"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsLegalModalOpen(false)}
              aria-label="Close legal center"
              className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="px-5 pt-3 pb-2 bg-[#181818] border-b border-white/5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 bg-zinc-900 p-1 rounded-xl border border-white/5">
            <button
              onClick={() => setLegalModalTab('terms')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentTab === 'terms'
                  ? 'bg-[#1ed760] text-black shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Terms of Service</span>
            </button>
            <button
              onClick={() => setLegalModalTab('privacy')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentTab === 'privacy'
                  ? 'bg-[#1ed760] text-black shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Privacy Policy</span>
            </button>
          </div>

          <a
            href={currentTab === 'terms' ? '/terms.html' : '/privacy.html'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-[#1ed760] hover:underline font-semibold"
          >
            <span>Open standalone page</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Document Content Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 space-y-6 text-zinc-300 text-sm leading-relaxed">
          {currentTab === 'terms' ? (
            /* ================= TERMS OF SERVICE ================= */
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                <h1 className="text-xl sm:text-2xl font-black text-white mb-2">
                  Spootify Terms of Service
                </h1>
                <p className="text-xs text-zinc-400">
                  Last Updated: November 1, 2026 &bull; Applies to all users of Spootify Web (spootify.web.app) and Spootify for Android.
                </p>
                <p className="mt-3 text-xs text-zinc-300">
                  Please read these Terms of Service carefully before accessing or using Spootify. By accessing our services, installing the Android package, or streaming audio, you agree to be bound by these terms.
                </p>
              </div>

              {/* 1. Acceptance of Terms */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">1</span>
                  Acceptance of Terms &amp; Scope of Service
                </h3>
                <p className="text-zinc-300 text-xs sm:text-sm pl-8">
                  These Terms of Service (&quot;Terms&quot;) constitute a legally binding agreement between you (&quot;User&quot; or &quot;You&quot;) and Spootify (&quot;We&quot;, &quot;Us&quot;, or &quot;Our&quot;). These Terms govern your access to and use of the Spootify audio streaming application, web client, Android package, AI DJ Studio, and connected device control hub. If you do not agree to these Terms, you must not access or use Spootify.
                </p>
              </section>

              {/* 2. Service Description */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">2</span>
                  Description of Streaming Services
                </h3>
                <div className="text-zinc-300 text-xs sm:text-sm pl-8 space-y-2">
                  <p>
                    Spootify provides high-fidelity audio playback, time-synced karaoke lyrics, collaborative Jam rooms, personalized recommendations, and cross-device remote playback synchronization.
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-zinc-400 text-xs">
                    <li><strong>Personal License:</strong> We grant you a limited, non-exclusive, non-transferable, revocable license to stream audio content strictly for personal, non-commercial entertainment.</li>
                    <li><strong>Lossless &amp; High-Bitrate Audio:</strong> Audio streams are delivered at up to 320 kbps MP4 / 24-bit 96kHz FLAC depending on network connectivity and server cache availability.</li>
                    <li><strong>Offline Caching:</strong> Offline mode stores encrypted audio bytes in your device&apos;s local CacheStorage / IndexedDB strictly for playback within the Spootify client.</li>
                  </ul>
                </div>
              </section>

              {/* 3. User Accounts */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">3</span>
                  User Accounts, Google Authentication &amp; Multi-Device Sync
                </h3>
                <div className="text-zinc-300 text-xs sm:text-sm pl-8 space-y-2">
                  <p>
                    Users may access Spootify as a guest or sign in using Google Identity Services. Signing in enables Spootify Connect, allowing real-time cloud synchronization between your phone, tablet, and desktop browser on the same Google account.
                  </p>
                  <p className="text-xs text-zinc-400">
                    You are solely responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. Spootify Connect enforces single-stream playback per account—only one device may output live audio simultaneously, while other devices serve as remote controllers.
                  </p>
                </div>
              </section>

              {/* 4. Acceptable Use Policy */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">4</span>
                  Acceptable Use Policy &amp; Restrictions
                </h3>
                <div className="text-zinc-300 text-xs sm:text-sm pl-8 space-y-2">
                  <p>When using Spootify, you agree that you will NOT:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-zinc-900 border border-white/5">
                      <strong className="text-rose-400 block mb-0.5">No Audio Ripping or Scraping</strong>
                      Extract, rip, download for external distribution, or record digital audio streams outside the designated offline cache.
                    </div>
                    <div className="p-2.5 rounded-lg bg-zinc-900 border border-white/5">
                      <strong className="text-rose-400 block mb-0.5">No Commercial Redistribution</strong>
                      Broadcast audio in public venues for commercial admission or resell subscriptions.
                    </div>
                    <div className="p-2.5 rounded-lg bg-zinc-900 border border-white/5">
                      <strong className="text-rose-400 block mb-0.5">No Circumvention of Controls</strong>
                      Bypass rate limits, security tokens, audio proxy firewalls, or copyright protections.
                    </div>
                    <div className="p-2.5 rounded-lg bg-zinc-900 border border-white/5">
                      <strong className="text-rose-400 block mb-0.5">No Malicious Uploads</strong>
                      Upload custom audio files containing malware, automated spam, or infringing media.
                    </div>
                  </div>
                </div>
              </section>

              {/* 5. User-Generated Playlists */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">5</span>
                  User-Generated Playlists &amp; Collaborative Jam Rooms
                </h3>
                <p className="text-zinc-300 text-xs sm:text-sm pl-8">
                  Playlists marked as public by registered users are shared in the &quot;Created by Users&quot; catalog for discovery by all community listeners. By publishing a playlist or hosting a Jam session, you grant Spootify a worldwide, royalty-free license to display, broadcast metadata, and synchronize track orders to participants.
                </p>
              </section>

              {/* 6. Intellectual Property & DMCA */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">6</span>
                  Intellectual Property &amp; DMCA Copyright Notice
                </h3>
                <div className="text-zinc-300 text-xs sm:text-sm pl-8 space-y-2">
                  <p>
                    All sound recordings, cover artwork, and musical compositions remain the intellectual property of their respective artists, record labels, and copyright owners. Spootify operates in compliance with the Digital Millennium Copyright Act (17 U.S.C. &sect; 512).
                  </p>
                  <div className="p-3 rounded-lg bg-zinc-900 border border-[#1ed760]/30 text-xs">
                    <p className="font-bold text-white mb-1">Designated DMCA Agent for Copyright Takedowns:</p>
                    <p className="text-zinc-400">Attn: Legal &amp; Copyright Department</p>
                    <p className="text-[#1ed760] font-mono">Email: contact@spootify.app</p>
                    <p className="text-zinc-400 mt-1">Please include the specific URL, work title, proof of ownership, and physical/electronic signature.</p>
                  </div>
                </div>
              </section>

              {/* 7. Limitation of Liability */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">7</span>
                  Disclaimers &amp; Limitation of Liability
                </h3>
                <p className="text-zinc-300 text-xs sm:text-sm pl-8">
                  THE SPOOTIFY SERVICE IS PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; BASIS WITHOUT WARRANTIES OF ANY KIND. TO THE FULLEST EXTENT PERMITTED BY LAW, SPOOTIFY DISCLAIMS ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE. IN NO EVENT SHALL SPOOTIFY OR ITS DEVELOPER BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES ARISING OUT OF YOUR USE OF THE SERVICE.
                </p>
              </section>

              {/* 8. Governing Law & Termination */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">8</span>
                  Governing Law &amp; Account Termination
                </h3>
                <p className="text-zinc-300 text-xs sm:text-sm pl-8">
                  These Terms are governed by applicable national and international electronic commerce regulations. We reserve the right to suspend or terminate accounts that violate intellectual property or breach these Terms without prior notice.
                </p>
              </section>
            </div>
          ) : (
            /* ================= PRIVACY POLICY ================= */
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                <h1 className="text-xl sm:text-2xl font-black text-white mb-2">
                  Spootify Privacy Policy
                </h1>
                <p className="text-xs text-zinc-400">
                  Last Updated: November 1, 2026 &bull; Compliant with GDPR, CCPA/CPRA, and Google API Services User Data Policy.
                </p>
                <p className="mt-3 text-xs text-zinc-300">
                  Your privacy is fundamental to our architecture. This Privacy Policy details the exact categories of data we collect, how it is used to deliver continuous music streaming, and how you maintain complete control over your personal information.
                </p>
              </div>

              {/* 1. Information We Collect */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">1</span>
                  Information We Collect
                </h3>
                <div className="text-zinc-300 text-xs sm:text-sm pl-8 space-y-2">
                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-lg bg-zinc-900 border border-white/5">
                      <strong className="text-white block font-bold mb-1">A. Account Credentials (Google Sign-In)</strong>
                      When you sign in using Google Identity Services, we receive your public name, verified email address, and profile avatar URL. We never receive or store your Google password.
                    </div>
                    <div className="p-3 rounded-lg bg-zinc-900 border border-white/5">
                      <strong className="text-white block font-bold mb-1">B. Device &amp; Telemetry Data (Spootify Connect)</strong>
                      To enable cross-device playback control, we record device type (Phone, Web Browser, Desktop), operating system, volume level, active playback status, and last heartbeat timestamp.
                    </div>
                    <div className="p-3 rounded-lg bg-zinc-900 border border-white/5">
                      <strong className="text-white block font-bold mb-1">C. Listening History &amp; User Playlists</strong>
                      We store tracks in your Liked Songs library, custom user-authored playlists, and recent listening history to deliver seamless resume functionality across your devices.
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. How We Use Information */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">2</span>
                  How We Use Your Information
                </h3>
                <ul className="list-disc list-inside space-y-1.5 text-zinc-300 text-xs sm:text-sm pl-8">
                  <li><strong>Playback Routing:</strong> Routing audio streams to your designated active device (Phone or Web).</li>
                  <li><strong>AI DJ Studio Personalization:</strong> Searching, identifying, and adding worldwide artists and studio tracks tailored to your listening requests.</li>
                  <li><strong>Jam Synchronization:</strong> Synchronizing track queues and participant presence in shared collaborative rooms.</li>
                  <li><strong>Security &amp; Abuse Prevention:</strong> Enforcing rate limits and protecting against unauthorized automated scraping.</li>
                </ul>
              </section>

              {/* 3. Zero Sale of Data */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">3</span>
                  Zero Sale of Personal Data
                </h3>
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 ml-8">
                  <strong>Strict Privacy Guarantee:</strong> Spootify does NOT sell, rent, monetize, or disclose your personal data, email address, or listening habits to third-party advertisers, data brokers, or marketing networks under any circumstances.
                </div>
              </section>

              {/* 4. Security & Encryption */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">4</span>
                  Data Storage, Security &amp; Cloud Encryption
                </h3>
                <div className="text-zinc-300 text-xs sm:text-sm pl-8 space-y-2">
                  <p>
                    All account metadata and device states are stored in Google Cloud Firestore with enterprise-grade AES-256 encryption at rest and Transport Layer Security (TLS 1.3) during transit.
                  </p>
                  <p className="text-xs text-zinc-400">
                    Offline audio files downloaded to your device remain strictly within your browser&apos;s private sandboxed cache and are never accessible to external applications.
                  </p>
                </div>
              </section>

              {/* 5. User Rights & Data Deletion */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">5</span>
                  User Rights (GDPR &amp; CCPA Compliance)
                </h3>
                <div className="text-zinc-300 text-xs sm:text-sm pl-8 space-y-2">
                  <p>Regardless of your geographic location, you enjoy the following rights:</p>
                  <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400">
                    <li><strong>Right to Access:</strong> You may inspect all your profile data and listening preferences in Settings.</li>
                    <li><strong>Right to Deletion:</strong> You can delete any device, clear your offline downloads, or request complete account erasure at any time.</li>
                    <li><strong>Private Session:</strong> You can enable &quot;Private Session&quot; in Settings to temporarily stop broadcasting playback to Friend Activity.</li>
                  </ul>
                </div>
              </section>

              {/* 6. Children's Privacy */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">6</span>
                  Children&apos;s Privacy (COPPA Compliance)
                </h3>
                <p className="text-zinc-300 text-xs sm:text-sm pl-8">
                  Spootify is not directed to children under 13 years of age. We do not knowingly collect personal identifiable information from children under 13. If you believe a child has provided us with personal data, please contact us for immediate deletion.
                </p>
              </section>

              {/* 7. Contact Details */}
              <section className="space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1ed760]/20 text-[#1ed760] text-xs font-black flex items-center justify-center">7</span>
                  Data Protection Officer &amp; Contact Inquiries
                </h3>
                <div className="p-3 rounded-lg bg-zinc-900 border border-white/10 text-xs pl-4 ml-8">
                  <p className="text-white font-bold mb-0.5">Spootify Data Protection Office</p>
                  <p className="text-zinc-400">Developer &amp; Platform Controller: Irfan Ul Islam</p>
                  <p className="text-[#1ed760] font-mono mt-0.5">Email: contact@spootify.app</p>
                  <p className="text-zinc-500 mt-1">Direct inquiries regarding GDPR requests or data exports will receive responses within 48 business hours.</p>
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-zinc-900/90 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400 shrink-0">
          <div className="flex items-center gap-3">
            <span>&copy; 2026 Spootify</span>
            <span>&bull;</span>
            <button
              onClick={() => setLegalModalTab(currentTab === 'terms' ? 'privacy' : 'terms')}
              className="text-[#1ed760] hover:underline cursor-pointer font-semibold"
            >
              Switch to {currentTab === 'terms' ? 'Privacy Policy' : 'Terms of Service'}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsLegalModalOpen(false)}
              className="px-4 py-1.5 rounded-full bg-white text-black font-bold hover:scale-105 transition-transform cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
