import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCleanSpotifySearchQuery,
  formatSpotifyArtistList,
  parseManualTrackList,
  parseSpotifyEmbedNextData,
  parseSpotifyJinaMarkdown,
  parseSpotifyUrl,
} from './spotify-import';

test('parseSpotifyUrl supports playlists, albums, tracks, intl paths, embeds, and URIs', () => {
  assert.deepEqual(
    parseSpotifyUrl('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc123'),
    {
      type: 'playlist',
      id: '37i9dQZF1DXcBWIGoYBM5M',
      canonicalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
    }
  );

  assert.deepEqual(
    parseSpotifyUrl('https://open.spotify.com/intl-en/album/4aawyAB9vmqN3uQ7FjRGTy'),
    {
      type: 'album',
      id: '4aawyAB9vmqN3uQ7FjRGTy',
      canonicalUrl: 'https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy',
    }
  );

  assert.deepEqual(parseSpotifyUrl('spotify:track:0VjIjW4GlUZAMYd2vXMi3b'), {
    type: 'track',
    id: '0VjIjW4GlUZAMYd2vXMi3b',
    canonicalUrl: 'https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b',
  });

  assert.equal(parseSpotifyUrl('https://example.com/playlist/123456789012'), null);
  assert.equal(parseSpotifyUrl('not a link'), null);
});

test('parseSpotifyJinaMarkdown parses numbered tracks, explicit badges, and durations cleanly', () => {
  const sampleMarkdown = `
### Spotify

1. ### Die With A Smile

   #### Lady Gaga, Bruno Mars

   04:11

2. ### APT.

   #### E ROSÉ, Bruno Mars

   02:49

3. ### [Blinding Lights](https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b)

   #### E\u00A0The Weeknd

   03:20
`;

  const parsed = parseSpotifyJinaMarkdown(sampleMarkdown);
  assert.equal(parsed.length, 3);
  assert.deepEqual(parsed[0], {
    title: 'Die With A Smile',
    artist: 'Lady Gaga, Bruno Mars',
    durationSec: 251,
  });
  assert.deepEqual(parsed[1], {
    title: 'APT.',
    artist: 'ROSÉ, Bruno Mars',
    durationSec: 169,
    isExplicit: true,
  });
  assert.deepEqual(parsed[2], {
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    durationSec: 200,
    isExplicit: true,
  });
});

test('parseSpotifyEmbedNextData parses __NEXT_DATA__ JSON for playlist and single track', () => {
  const html = `<html><head><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
    props: {
      pageProps: {
        state: {
          data: {
            entity: {
              type: 'playlist',
              name: "Today's Top Hits",
              coverArt: { sources: [{ url: 'https://i.scdn.co/image/cover123' }] },
              trackList: [
                {
                  title: 'Espresso',
                  subtitle: 'Sabrina Carpenter',
                  duration: 175000,
                  isExplicit: true,
                },
                {
                  title: 'BIRDS OF A FEATHER',
                  subtitle: 'Billie Eilish',
                  duration: 210000,
                  isExplicit: false,
                },
              ],
            },
          },
        },
      },
    },
  })}</script></head></html>`;

  const res = parseSpotifyEmbedNextData(html);
  assert.equal(res.name, "Today's Top Hits");
  assert.equal(res.coverUrl, 'https://i.scdn.co/image/cover123');
  assert.equal(res.tracks.length, 2);
  assert.equal(res.tracks[0].title, 'Espresso');
  assert.equal(res.tracks[0].durationSec, 175);
  assert.equal(res.tracks[0].isExplicit, true);
});

test('parseManualTrackList handles Exportify CSV and plain text lists', () => {
  const csv = `Track URI,Track Name,Album Name,Artist Name(s),Track Duration (ms)
spotify:track:1,"Hello, World",Album,"Adele;Someone",295000
spotify:track:2,Starboy,Starboy,The Weeknd,230000`;

  const csvTracks = parseManualTrackList(csv);
  assert.equal(csvTracks.length, 2);
  assert.equal(csvTracks[0].title, 'Hello, World');
  assert.equal(csvTracks[0].artist, 'Adele, Someone');
  assert.equal(csvTracks[0].durationSec, 295);

  const plain = `1. Blinding Lights - The Weeknd (3:20)
2. Kesariya by Arijit Singh`;
  const plainTracks = parseManualTrackList(plain);
  assert.equal(plainTracks.length, 2);
  assert.deepEqual(plainTracks[0], { title: 'Blinding Lights', artist: 'The Weeknd' });
  assert.deepEqual(plainTracks[1], { title: 'Kesariya', artist: 'Arijit Singh' });
});

test('formatSpotifyArtistList and buildCleanSpotifySearchQuery normalize Spotify artist credits & titles', () => {
  assert.equal(
    formatSpotifyArtistList('KAROL G,Judeline,rusowsky'),
    'KAROL G, Judeline, rusowsky'
  );

  assert.deepEqual(
    buildCleanSpotifySearchQuery(
      'Flower In A Hurricane (feat. Tame Impala, SZA) [From GTAVI]',
      'Justice,Tame Impala,SZA'
    ),
    {
      cleanTitle: 'Flower In A Hurricane',
      primaryArtist: 'Justice',
      query: 'Flower In A Hurricane Justice',
    }
  );

  const parsedJina = parseSpotifyJinaMarkdown(
    `1. ### BbY WOW\n\n#### KAROL G,Judeline,rusowsky\n\n03:45`
  );
  assert.equal(parsedJina.length, 1);
  assert.equal(parsedJina[0].artist, 'KAROL G, Judeline, rusowsky');
});

test('parseSpotifyUrl extracts canonical track info from Spotify embed iframe snippets', () => {
  const iframeHtml =
    '<iframe data-testid="embed-iframe" style="border-radius:12px" src="https://open.spotify.com/embed/track/2Dsmn1xssJpbEM4LeRJbhI?utm_source=generator&si=b165f379db574e5d" width="100%" height="352" frameBorder="0" allowfullscreen="" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>';
  assert.deepEqual(parseSpotifyUrl(iframeHtml), {
    type: 'track',
    id: '2Dsmn1xssJpbEM4LeRJbhI',
    canonicalUrl: 'https://open.spotify.com/track/2Dsmn1xssJpbEM4LeRJbhI',
  });
});
