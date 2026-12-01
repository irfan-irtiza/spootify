import test from 'node:test';
import assert from 'node:assert/strict';
import { expandAudioCandidateUrls, isLikelyNonCorsStreamUrl } from './offline-storage';
import { scoreAudiusCandidate } from './vanced-audio-engine';

test('isLikelyNonCorsStreamUrl identifies googlevideo vs CORS-friendly CDNs', () => {
  assert.equal(
    isLikelyNonCorsStreamUrl('https://rr4---sn-ajab55-5c.googlevideo.com/videoplayback?itag=140'),
    true
  );
  assert.equal(
    isLikelyNonCorsStreamUrl('https://aac.saavncdn.com/820/5ddb9a79a5218f85ca9bef170f3a461d_320.mp4'),
    false
  );
  assert.equal(
    isLikelyNonCorsStreamUrl('https://api.audius.co/v1/tracks/WgVR9W0/stream?app_name=Spootify'),
    false
  );
  assert.equal(isLikelyNonCorsStreamUrl(''), false);
});

test('expandAudioCandidateUrls adds Saavn bitrate fallbacks, filters previews, and deduplicates', () => {
  const input = [
    'https://aac.saavncdn.com/123/abc_320.mp4',
    'https://audio-ssl.itunes.apple.com/preview.m4a',
    'https://aac.saavncdn.com/123/abc_320.mp4',
    'https://aac.saavncdn.com/456/def_160.mp4',
  ];
  const expanded = expandAudioCandidateUrls(input, false);
  assert.deepEqual(expanded, [
    'https://aac.saavncdn.com/123/abc_320.mp4',
    'https://aac.saavncdn.com/123/abc_160.mp4',
    'https://aac.saavncdn.com/123/abc_96.mp4',
    'https://aac.saavncdn.com/456/def_160.mp4',
    'https://aac.saavncdn.com/456/def_96.mp4',
  ]);
});

test('expandAudioCandidateUrls orders CORS-friendly URLs before googlevideo when preferCorsFirst=true', () => {
  const input = [
    'https://rr4---sn-ajab55-5c.googlevideo.com/videoplayback?itag=140',
    'https://api.audius.co/v1/tracks/WgVR9W0/stream?app_name=Spootify',
    'https://aac.saavncdn.com/123/abc_320.mp4',
  ];
  const webOrder = expandAudioCandidateUrls(input, true);
  assert.equal(webOrder[0], 'https://api.audius.co/v1/tracks/WgVR9W0/stream?app_name=Spootify');
  assert.equal(webOrder[1], 'https://aac.saavncdn.com/123/abc_320.mp4');
  assert.equal(webOrder[4], 'https://rr4---sn-ajab55-5c.googlevideo.com/videoplayback?itag=140');
});

test('scoreAudiusCandidate accepts matching full-length track and rejects lofi, short, and unrelated tracks', () => {
  const valid = {
    id: 'WgVR9W0',
    title: 'AFREEN AFREEN - RAHAT FATEH ALI KHAN',
    user: { name: 'SHANE WADHAWA' },
    description: 'Momina Mustehsan and Rahat Fateh Ali Khan',
    duration: 405,
  };
  const validScore = scoreAudiusCandidate(valid, 'afreen afreen', 'rahat fateh ali khan', 404, true);
  assert.ok(validScore >= 65, `expected score >= 65, got ${validScore}`);

  const lofi = {
    id: 'Lofi1',
    title: 'Afreen Afreen (Lofi Remix)',
    user: { name: 'Rahat Fateh Ali Khan' },
    duration: 210,
  };
  assert.equal(scoreAudiusCandidate(lofi, 'afreen afreen', 'rahat fateh ali khan', 404, true), -1);

  const shortClip = {
    id: 'Short1',
    title: 'Afreen Afreen',
    user: { name: 'Rahat Fateh Ali Khan' },
    duration: 28,
  };
  assert.equal(scoreAudiusCandidate(shortClip, 'afreen afreen', 'rahat fateh ali khan', 404, true), -1);

  const wrongArtist = {
    id: 'Wrong1',
    title: 'Afreen Afreen',
    user: { name: 'Random Cover Artist' },
    description: 'Acoustic guitar cover',
    duration: 300,
  };
  assert.equal(scoreAudiusCandidate(wrongArtist, 'afreen afreen', 'rahat fateh ali khan', 404, true), -1);
});
