import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CURATED_TRACKS } from '../data/curated-music';
import {
  formatTime,
  parseLRC,
  getCurrentLyricIndex,
  getNextTrackIndex,
  getPreviousTrackIndex,
  calculateCacheSize,
  formatBytes,
  isPlaylistOfflineAvailable,
  isOriginalFullSong,
  deduplicateOriginalTracks,
  calculateRecommendations,
  cleanYtTitleAndArtist,
  scoreSearchMatch,
  getTrackCover,
} from './player-logic';
import { Track } from '../types/music';
import { getInstantReadyStream, isPreviewOrInvalidAudioUrl } from './vanced-audio-engine';
import { resolveFullLengthYoutubeId } from './api-client';

const mockTracks: Track[] = [
  {
    id: 'track-1',
    title: 'Midnight City Lights',
    artist: 'Neon Wave',
    album: 'Retro Horizon',
    duration: 185,
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300',
    genre: 'Synthwave',
    bpm: 120,
    year: 2024,
    bitrate: '320 kbps MP3',
    isLossless: false,
  },
  {
    id: 'track-2',
    title: 'Rainy Coffee Shop',
    artist: 'Lofi Dreamer',
    album: 'Cozy Morning',
    duration: 150,
    coverUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=300',
    genre: 'Lofi',
    bpm: 80,
    year: 2023,
    bitrate: 'FLAC 24-bit/96kHz',
    isLossless: true,
  },
  {
    id: 'track-3',
    title: 'Apex Overdrive',
    artist: 'Cyber Pulse',
    album: 'Velocity',
    duration: 210,
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300',
    genre: 'Synthwave',
    bpm: 128,
    year: 2025,
    bitrate: '320 kbps MP3',
    isLossless: false,
  },
];

test('formatTime formats seconds properly into mm:ss', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(45), '0:45');
  assert.equal(formatTime(125), '2:05');
  assert.equal(formatTime(3665), '1:01:05');
});

test('parseLRC parses synchronized timestamp lines correctly', () => {
  const sampleLRC = `
[00:05.50] Welcome to Spootify
[00:12.30] High fidelity sounds all around
[00:20.00] All rights reserved by irfan
`;
  const parsed = parseLRC(sampleLRC);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].text, 'Welcome to Spootify');
  assert.ok(Math.abs(parsed[0].time - 5.5) < 0.01);
  assert.equal(parsed[2].text, 'All rights reserved by irfan');
  assert.equal(parsed[2].time, 20.0);
});

test('getCurrentLyricIndex finds the right lyric index for given timestamp', () => {
  const lyrics = [
    { time: 5, text: 'First line' },
    { time: 10, text: 'Second line' },
    { time: 20, text: 'Third line' },
  ];
  assert.equal(getCurrentLyricIndex(lyrics, 2), -1);
  assert.equal(getCurrentLyricIndex(lyrics, 5.2), 0);
  assert.equal(getCurrentLyricIndex(lyrics, 11), 1);
  assert.equal(getCurrentLyricIndex(lyrics, 25), 2);
});

test('queue navigation next and previous with repeat modes', () => {
  const total = 3;
  // Repeat off: stops at end
  assert.equal(getNextTrackIndex(0, total, 'off', false), 1);
  assert.equal(getNextTrackIndex(1, total, 'off', false), 2);
  assert.equal(getNextTrackIndex(2, total, 'off', false), -1);

  // Repeat all: loops to 0
  assert.equal(getNextTrackIndex(2, total, 'all', false), 0);

  // Repeat one: stays on same track
  assert.equal(getNextTrackIndex(1, total, 'one', false), 1);

  // Previous
  assert.equal(getPreviousTrackIndex(2, total, false), 1);
  assert.equal(getPreviousTrackIndex(0, total, false), 2);
});

test('calculateCacheSize and formatBytes compute correct values', () => {
  const bytes = calculateCacheSize(['track-1', 'track-2'], mockTracks);
  assert.ok(bytes > 0);
  assert.ok(formatBytes(bytes).includes('MB'));
  assert.equal(formatBytes(0), '0 MB');
});

test('isPlaylistOfflineAvailable detects cached playlists accurately', () => {
  const cachedIds = new Set(['track-1', 'track-3']);
  assert.equal(isPlaylistOfflineAvailable(mockTracks, cachedIds), true);
  assert.equal(isPlaylistOfflineAvailable([mockTracks[1]], cachedIds), false);
  assert.equal(isPlaylistOfflineAvailable([], cachedIds), false);
});

test('deduplicateOriginalTracks filters out remixes, slowed/sped-up versions, short clips, and duplicate titles', () => {
  const noisyPool: Track[] = [
    {
      ...mockTracks[0],
      id: 'yt-dup-1',
      title: 'Starboy (Official Video)',
      artist: 'The Weeknd',
      duration: 230,
    },
    {
      ...mockTracks[0],
      id: 'track-1',
      title: 'Starboy',
      artist: 'The Weeknd, Daft Punk',
      duration: 230,
      audioUrl: 'https://aac.saavncdn.com/396/b4e570050007b056c662f2a98c9f28ec_320.mp4',
      lyrics: '[00:01.00] Full synced lyrics line 1\n[00:15.00] Line 2 lets go now',
    },
    {
      ...mockTracks[0],
      id: 'yt-dup-2',
      title: 'Starboy (Slowed + Reverb)',
      artist: 'The Weeknd',
      duration: 260,
    },
    {
      ...mockTracks[0],
      id: 'yt-dup-3',
      title: 'Starboy (Sped Up)',
      artist: 'The Weeknd',
      duration: 180,
    },
    {
      ...mockTracks[0],
      id: 'yt-dup-4',
      title: 'Starboy - Kygo Remix',
      artist: 'The Weeknd',
      duration: 220,
    },
    {
      ...mockTracks[0],
      id: 'yt-short',
      title: 'Starboy Snippet',
      artist: 'The Weeknd',
      duration: 30,
    },
  ];

  assert.equal(isOriginalFullSong(noisyPool[2]), false);
  assert.equal(isOriginalFullSong(noisyPool[3]), false);
  assert.equal(isOriginalFullSong(noisyPool[4]), false);
  assert.equal(isOriginalFullSong(noisyPool[5]), false);

  const deduped = deduplicateOriginalTracks(noisyPool);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].id, 'track-1');
});

test('calculateRecommendations prioritizes genres in user history', () => {
  const history = [mockTracks[0]]; // synthwave
  const recommendations = calculateRecommendations(history, mockTracks);
  assert.ok(recommendations.length > 0);
  // Track 3 is Synthwave, should have high score
  const track3Rec = recommendations.find((r) => r.track.id === 'track-3');
  assert.ok(track3Rec);
  assert.ok(track3Rec.reason.includes('Synthwave'));
});

test('cleanYtTitleAndArtist accurately parses both Artist - Title and Title - Artist formats', () => {
  const result1 = cleanYtTitleAndArtist(
    'Blue Jeans - Kodom | কদম | Artwork Video | Official Lyric Video | Bumble Bee Productions',
    'Blue Jeans'
  );
  assert.equal(result1.title, 'Kodom');
  assert.equal(result1.artist, 'Blue Jeans');

  const result2 = cleanYtTitleAndArtist(
    'Morey Jak - Pritom Hasan [Official Music Video]',
    'Pritom Hasan'
  );
  assert.equal(result2.title, 'Morey Jak');
  assert.equal(result2.artist, 'Pritom Hasan');

  const result3 = cleanYtTitleAndArtist(
    'Kodom - Blue Jeans | কদম | (Lyrics) || Lyrics Music Video',
    'GEG~Z SONG',
    'Kodom',
    ['Blue Jeans']
  );
  assert.equal(result3.title, 'Kodom');
  assert.equal(result3.artist, 'Blue Jeans');

  const result4 = cleanYtTitleAndArtist(
    'The Weeknd - Blinding Lights (Official Audio)',
    'The Weeknd'
  );
  assert.equal(result4.title, 'Blinding Lights');
  assert.equal(result4.artist, 'The Weeknd');
});

test('deduplicateOriginalTracks preserves top-ranked original YouTube track over lower-ranked cover', () => {
  const searchPool: Track[] = [
    {
      ...mockTracks[0],
      id: 'yt-G8SKzENt8Is',
      title: 'Kodom',
      artist: 'Blue Jeans',
      album: 'Bondhu',
      duration: 247,
      youtubeId: 'G8SKzENt8Is',
      audioUrl: undefined,
    },
    {
      ...mockTracks[0],
      id: 'saavn-cover-1',
      title: 'Kodom',
      artist: 'Arifin Foysal',
      album: 'Kodom',
      duration: 210,
      audioUrl: 'https://aac.saavncdn.com/fake/cover_320.mp4',
    },
  ];

  const deduped = deduplicateOriginalTracks(searchPool);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].artist, 'Blue Jeans');
  assert.equal(deduped[0].id, 'yt-G8SKzENt8Is');
});

test('scoreSearchMatch ranks exact artist and title matches highest', () => {
  const query = 'kodom by blue jeanse';
  const scoreReal = scoreSearchMatch(query, 'Kodom', 'Blue Jeans');
  const scoreFake = scoreSearchMatch(query, 'KODOM', 'GM Tonoy');

  assert.ok(scoreReal > scoreFake, 'Real Blue Jeans track must outscore unrelated GM Tonoy track');
});

test('getTrackCover ignores playlist mosaic collages on individual tracks', () => {
  const trackWithMosaic: Track = {
    ...mockTracks[0],
    id: 'sp-mosaic-1',
    title: 'Unknown Track Title XYZ',
    artist: 'Unknown Artist XYZ',
    coverUrl: 'https://mosaic.scdn.co/640/ab67616d00001e02aaaa1111bbbb2222cccc3333',
    youtubeId: 'dQw4w9WgXcQ',
  };
  const resolved = getTrackCover(trackWithMosaic);
  assert.equal(resolved, 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
});

test('CURATED_TRACKS locks original Kodom (Blue Jeans) and has no merged LRC timestamps', () => {
  const kodom = CURATED_TRACKS.find((t) => t.id === 'track-27');
  assert.ok(kodom, 'track-27 (Kodom) must exist in CURATED_TRACKS');
  assert.equal(kodom.title, 'Kodom');
  assert.equal(kodom.artist, 'Blue Jeans');
  assert.equal(kodom.album, 'Bondhu');
  assert.equal(kodom.year, 2015);
  assert.equal(kodom.duration, 247);
  assert.equal(kodom.youtubeId, 'G8SKzENt8Is');
  assert.equal(kodom.spotifyId, '2Dsmn1xssJpbEM4LeRJbhI');
  assert.equal(kodom.audioUrl, undefined);
  assert.equal(
    kodom.coverUrl,
    'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c373480c9e1fe23226c6920c'
  );

  for (const track of CURATED_TRACKS) {
    if (!track.lyrics) continue;
    const lines = track.lyrics.split(/\r?\n/);
    for (const line of lines) {
      const matches = line.match(/\[\d{2}:\d{2}(?:\.\d{1,3})?\]/g);
      assert.ok(
        !matches || matches.length <= 1,
        `Track ${track.id} (${track.title}) has merged LRC timestamps on line: ${line}`
      );
    }
  }
});

test('impostor Kodom Saavn streams are blocked and Kodom resolves authoritatively to G8SKzENt8Is', async () => {
  assert.equal(
    isPreviewOrInvalidAudioUrl('https://aac.saavncdn.com/477/8f38c7d52a796715441a5481b887ae6f_320.mp4'),
    true
  );
  assert.equal(
    isPreviewOrInvalidAudioUrl('https://aac.saavncdn.com/178/fd90cb0e7295da5db541bd185e2b0de1_320.mp4'),
    true
  );

  const kodom = CURATED_TRACKS.find((t) => t.id === 'track-27')!;
  assert.equal(
    getInstantReadyStream({
      ...kodom,
      audioUrl: 'https://aac.saavncdn.com/999/fake_320.mp4',
    }),
    null
  );

  assert.equal(await resolveFullLengthYoutubeId('Kodom', 'Blue Jeans'), 'G8SKzENt8Is');
  assert.equal(await resolveFullLengthYoutubeId('Kodom', 'Arifin Foysal'), 'G8SKzENt8Is');
});

test('standalone Terms and Privacy redirection pages use Spootify logo instead of plain initial or missing svg', () => {
  for (const filePath of ['public/terms.html', 'public/privacy.html']) {
    const html = fs.readFileSync(filePath, 'utf8');
    assert.ok(html.includes('/spootify-logo.png'), `${filePath} must reference /spootify-logo.png`);
    assert.ok(!html.includes('<div class="logo">S</div>'), `${filePath} must not contain placeholder S logo`);
    assert.ok(!html.includes('/favicon.svg'), `${filePath} must not reference missing /favicon.svg`);
  }
});

