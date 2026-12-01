import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyVerifiedOriginalsToTrack,
  buildCandidateKey,
  buildConsensusSongKey,
  extractYoutubeIdFromInput,
  mergeVerifiedOriginalsIntoSearch,
  tallyVersionVotes,
  TrackVersionCandidate,
  VerifiedOriginalRecord,
} from './track-verification';
import { Track } from '../types/music';

describe('track-verification consensus and search merging', () => {
  it('builds stable ASCII-safe song keys across punctuation and remix tags', () => {
    const k1 = buildConsensusSongKey('Kodom (Official Video)', 'Artcell');
    const k2 = buildConsensusSongKey('Kodom', 'Artcell feat. Someone');
    assert.equal(k1, k2);
    assert.match(k1, /^[a-zA-Z0-9_-]{1,128}$/);
  });

  it('extracts 11-character YouTube IDs from various YouTube and YT Music URLs', () => {
    assert.equal(
      extractYoutubeIdFromInput('https://youtu.be/G8SKzENt8Is?si=Qabb8l3Yy8LFEmwY'),
      'G8SKzENt8Is'
    );
    assert.equal(
      extractYoutubeIdFromInput('https://www.youtube.com/watch?v=G8SKzENt8Is&t=42s'),
      'G8SKzENt8Is'
    );
    assert.equal(
      extractYoutubeIdFromInput('https://music.youtube.com/watch?v=G8SKzENt8Is'),
      'G8SKzENt8Is'
    );
    assert.equal(extractYoutubeIdFromInput('G8SKzENt8Is'), 'G8SKzENt8Is');
    assert.equal(extractYoutubeIdFromInput('https://example.com/not-youtube'), null);
  });

  it('picks the majority-voted version and deduplicates repeated votes by the same voter', () => {
    const fakeCover: TrackVersionCandidate = {
      candidateKey: buildCandidateKey({
        youtubeId: 'AAAAAAAAAAA',
        title: 'Kodom',
        artist: 'Artcell',
      }),
      title: 'Kodom',
      artist: 'Artcell',
      album: 'Aniket Prantor',
      duration: 245,
      coverUrl: 'https://img.youtube.com/vi/AAAAAAAAAAA/hqdefault.jpg',
      youtubeId: 'AAAAAAAAAAA',
      source: 'youtube',
    };

    const originalSong: TrackVersionCandidate = {
      candidateKey: buildCandidateKey({
        youtubeId: 'G8SKzENt8Is',
        title: 'Kodom',
        artist: 'Artcell',
      }),
      title: 'Kodom',
      artist: 'Artcell',
      album: 'Oboshonno',
      duration: 280,
      coverUrl: 'https://img.youtube.com/vi/G8SKzENt8Is/hqdefault.jpg',
      youtubeId: 'G8SKzENt8Is',
      source: 'youtube',
    };

    const result = tallyVersionVotes([
      { voterId: 'user-1', candidateKey: fakeCover.candidateKey, candidate: fakeCover, updatedAtMs: 100 },
      // user-1 changes their vote to originalSong -> should replace user-1's old vote
      { voterId: 'user-1', candidateKey: originalSong.candidateKey, candidate: originalSong, updatedAtMs: 200 },
      { voterId: 'user-2', candidateKey: originalSong.candidateKey, candidate: originalSong, updatedAtMs: 150 },
      { voterId: 'user-3', candidateKey: fakeCover.candidateKey, candidate: fakeCover, updatedAtMs: 160 },
    ]);

    assert.ok(result);
    assert.equal(result.winningVersionKey, originalSong.candidateKey);
    assert.equal(result.winningVersion.votes, 2);
    assert.equal(result.totalVotes, 3);
  });

  it('applies verified original audio cleanly without adding tags or extra text to title/artist', () => {
    const winningVersion: TrackVersionCandidate = {
      candidateKey: 'yt_G8SKzENt8Is',
      title: 'Kodom',
      artist: 'Artcell',
      album: 'Oboshonno',
      duration: 280,
      coverUrl: 'https://img.youtube.com/vi/G8SKzENt8Is/hqdefault.jpg',
      youtubeId: 'G8SKzENt8Is',
      source: 'youtube',
      votes: 5,
    };

    const songKey = buildConsensusSongKey('Kodom', 'Artcell');
    const record: VerifiedOriginalRecord = {
      songKey,
      normalizedQuery: 'kodom artcell',
      reportedTitle: 'Kodom',
      reportedArtist: 'Artcell',
      winningVersionKey: winningVersion.candidateKey,
      winningVersion,
      versions: [winningVersion],
      totalVotes: 5,
      updatedAtMs: Date.now(),
    };
    const records = new Map<string, VerifiedOriginalRecord>([[songKey, record]]);

    const wrongTrack: Track = {
      id: 'wrong-kodom',
      title: 'Kodom',
      artist: 'Artcell',
      album: 'Single',
      duration: 210,
      coverUrl: 'https://img.youtube.com/vi/WRONGID1234/hqdefault.jpg',
      youtubeId: 'WRONGID1234',
      genre: 'Rock',
      bpm: 120,
      year: 2020,
      isLossless: true,
      bitrate: '320 kbps',
    };

    const fixed = applyVerifiedOriginalsToTrack(wrongTrack, records);
    assert.equal(fixed.youtubeId, 'G8SKzENt8Is');
    assert.equal(fixed.title, 'Kodom');
    assert.equal(fixed.artist, 'Artcell');
    assert.doesNotMatch(fixed.title, /verified|original|reported|votes/i);
    assert.doesNotMatch(fixed.artist, /verified|original|reported|votes/i);

    const searchMerged = mergeVerifiedOriginalsIntoSearch('Kodom', [wrongTrack], records);
    assert.equal(searchMerged.length, 1);
    assert.equal(searchMerged[0].youtubeId, 'G8SKzENt8Is');
    assert.equal(searchMerged[0].title, 'Kodom');
  });
});
