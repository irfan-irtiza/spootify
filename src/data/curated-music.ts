import { Playlist, Track } from '../types/music';
import { WORLD_ARTIST_PLAYLISTS } from './world-artists';

export const CURATED_TRACKS: Track[] = [
  {
    id: 'track-1',
    title: 'Starboy',
    artist: 'The Weeknd, Daft Punk',
    album: 'Starboy',
    duration: 230,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e2/61/f8/e261f8c1-73db-9a7a-c89e-1068f19970e0/16UMGIM67863.rgb.jpg/600x600bb.jpg',
    youtubeId: '34Na4j8AVgA',
    audioUrl: 'https://aac.saavncdn.com/396/b4e570050007b056c662f2a98c9f28ec_320.mp4',
    genre: 'R&B',
    bpm: 186,
    year: 2016,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    explicit: true,
    lyrics: `[00:00.50] Starboy — The Weeknd, Daft Punk
[00:15.40] I'm tryna put you in the worst mood, ah
[00:18.70] P1 cleaner than your church shoes, ah
[00:22.10] Milli point two just to hurt you, ah
[00:25.40] All red Lamb' just to tease you, ah
[00:28.60] None of these toys on lease too, ah
[00:31.90] Made your whole year in a week too, yah
[00:35.30] Main bitch out your league too, ah
[00:38.50] Side bitch out of your league too, ah
[00:41.90] House so empty, need a centerpiece
[00:45.20] Twenty racks a table cut from ebony
[00:48.50] Cut that ivory into skinny pieces
[00:51.80] Then she clean it with her face, man, I love my baby, ah
[00:55.10] You talking money, need a hearing aid
[00:58.40] You talking 'bout me, I don't see the shade
[01:01.70] Switch up my style, I take any lane
[01:05.00] I switch up my cup, I kill any pain
[01:08.30] Look what you've done
[01:11.60] I'm a motherfuckin' starboy
[01:14.90] Look what you've done
[01:18.20] I'm a motherfuckin' starboy
[01:21.50] Every day a nigga try to test me, ah
[01:24.80] Every day a nigga try to end me, ah
[01:28.10] Pull off in that Roadster SV, ah
[01:31.40] Pockets overweight, gettin' hefty, ah
[01:34.70] Coming for the king, that's a far cry, I
[01:38.00] I come alive in the fall time, I
[01:41.30] The competition, I don't really listen
[01:44.60] I'm in the blue Mulsanne bumping New Edition
[01:47.90] House so empty, need a centerpiece
[01:51.20] Twenty racks a table cut from ebony
[01:54.50] Cut that ivory into skinny pieces
[01:57.80] Then she clean it with her face, man, I love my baby, ah
[02:01.10] You talking money, need a hearing aid
[02:04.40] You talking 'bout me, I don't see the shade
[02:07.70] Switch up my style, I take any lane
[02:11.00] I switch up my cup, I kill any pain
[02:14.30] Look what you've done
[02:17.60] I'm a motherfuckin' starboy
[02:20.90] Look what you've done
[02:24.20] I'm a motherfuckin' starboy
[02:27.50] Let a nigga brag Pitt
[02:30.80] Legend of the fall, took the year like a bandit
[02:34.10] Bought mama a crib and a brand new wagon
[02:37.40] Now she hit the grocery shop looking lavish
[02:40.70] Star Trek roof in that Wraith of Khan
[02:44.00] Girls get loose when they hear this song
[02:47.30] A hundred on the dash get me close to God
[02:50.60] We don't pray for love, we just pray for cars
[02:53.90] House so empty, need a centerpiece
[02:57.20] Twenty racks a table cut from ebony
[03:00.50] Cut that ivory into skinny pieces
[03:03.80] Then she clean it with her face, man, I love my baby, ah
[03:07.10] You talking money, need a hearing aid
[03:10.40] You talking 'bout me, I don't see the shade
[03:13.70] Switch up my style, I take any lane
[03:17.00] I switch up my cup, I kill any pain
[03:20.30] Look what you've done
[03:23.60] I'm a motherfuckin' starboy
[03:26.90] Look what you've done
[03:30.20] I'm a motherfuckin' starboy
[03:33.50] Look what you've done
[03:36.80] I'm a motherfuckin' starboy
[03:40.10] Look what you've done
[03:43.40] I'm a motherfuckin' starboy`,
  },
  {
    id: 'track-2',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    album: 'After Hours',
    duration: 204,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/2b/b9/fe/2bb9fef5-d7f3-8345-25a9-db0e79fde4e4/20UMGIM11048.rgb.jpg/600x600bb.jpg',
    youtubeId: '4NRXx6U8ABQ',
    audioUrl: 'https://aac.saavncdn.com/820/5ddb9a79a5218f85ca9bef170f3a461d_320.mp4',
    genre: 'Synthpop',
    bpm: 171,
    year: 2020,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Blinding Lights — The Weeknd
[00:13.50] Yeah
[00:27.00] I've been tryna call
[00:29.80] I've been on my own for long enough
[00:32.60] Maybe you can show me how to love, maybe
[00:38.20] I'm going through withdrawals
[00:41.00] You don't even have to do too much
[00:43.80] You can turn me on with just a touch, baby
[00:49.40] I look around and Sin City's cold and empty (oh)
[00:55.00] No one's around to judge me (oh)
[01:00.60] I can't see clearly when you're gone
[01:06.20] I said, ooh, I'm blinded by the lights
[01:11.80] No, I can't sleep until I feel your touch
[01:17.40] I said, ooh, I'm drowning in the night
[01:23.00] Oh, when I'm like this, you're the one I trust
[01:28.60] Hey, hey, hey
[01:39.80] I'm running out of time
[01:42.60] 'Cause I can see the sun light up the sky
[01:45.40] So I hit the road in overdrive, baby, oh
[01:51.00] The city's cold and empty (oh)
[01:56.60] No one's around to judge me (oh)
[02:02.20] I can't see clearly when you're gone
[02:07.80] I said, ooh, I'm blinded by the lights
[02:13.40] No, I can't sleep until I feel your touch
[02:19.00] I said, ooh, I'm drowning in the night
[02:24.60] Oh, when I'm like this, you're the one I trust
[02:30.20] I'm just walking by to let you know (by to let you know)
[02:35.80] I can never say it on the phone (say it on the phone)
[02:41.40] Will never let you go this time (ooh)
[02:47.00] I said, ooh, I'm blinded by the lights
[02:52.60] No, I can't sleep until I feel your touch
[02:58.20] Hey, hey, hey
[03:09.40] Hey, hey, hey
[03:15.00] I said, ooh, I'm blinded by the lights
[03:20.00] No, I can't sleep until I feel your touch`,
  },
  {
    id: 'track-3',
    title: 'Midnight City',
    artist: 'M83',
    album: "Hurry Up, We're Dreaming",
    duration: 243,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/cb/7b/a9/cb7ba903-b5f1-cc21-90db-7a81b7aa0997/724596951057.jpg/600x600bb.jpg',
    youtubeId: 'dX3k_QDnzHE',
    audioUrl: 'https://aac.saavncdn.com/435/fd6aec8c4809549aa1c98cbec4786217_320.mp4',
    genre: 'Synthwave',
    bpm: 105,
    year: 2011,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Midnight City — M83
[00:18.00] Iconic synthwave lead intro
[00:36.50] Waiting in a car
[00:41.00] Waiting for a ride in the dark
[00:45.60] The night city grows
[00:50.20] Look and see her eyes, they glow
[00:54.80] Waiting in a car
[00:59.40] Waiting for a ride in the dark
[01:04.00] Drinking in the lounge
[01:08.50] Following the neon signs
[01:13.10] Waiting for a roar
[01:17.70] Looking at the mutating skyline
[01:22.30] The city is my church
[01:26.80] It wraps me in the blinding twilight
[01:49.50] Waiting in a car
[01:54.10] Waiting for the right time
[01:58.70] Waiting in a car
[02:03.20] Waiting for the right time
[02:26.00] Waiting in a car
[02:30.60] Waiting for the right time
[02:35.20] Waiting in a car
[02:39.80] Waiting for the right time
[02:44.40] Waiting in a car
[03:03.00] Euphoric saxophone solo & synth outro
[03:35.00] Midnight City — M83`,
  },
  {
    id: 'track-4',
    title: 'Die With A Smile',
    artist: 'Lady Gaga, Bruno Mars',
    album: 'Die With A Smile - Single',
    duration: 250,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/11/ae/f2/11aef294-f57c-bab9-c9fc-529162984e62/24UMGIM85348.rgb.jpg/600x600bb.jpg',
    youtubeId: 'kPa7bsKwL-c',
    audioUrl: 'https://aac.saavncdn.com/060/05bb6ae7a01edcbd8e0d859d2fa1d83d_320.mp4',
    genre: 'Pop',
    bpm: 158,
    year: 2024,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Die With A Smile — Lady Gaga, Bruno Mars
[00:04.50] (Ooh, ooh)
[00:09.70] I, I just woke up from a dream
[00:16.30] Where you and I had to say goodbye
[00:20.90] And I don't know what it all means
[00:25.90] But since I survived, I realized
[00:30.90] Wherever you go, that's where I'll follow
[00:35.60] Nobody's promised tomorrow
[00:40.20] So I'ma love you every night like it's the last night
[00:44.30] Like it's the last night
[00:46.80] If the world was ending, I'd wanna be next to you
[00:56.00] If the party was over and our time on Earth was through
[01:05.50] I'd wanna hold you just for a while and die with a smile
[01:14.70] If the world was ending, I'd wanna be next to you
[01:23.80] (Ooh, ooh)
[01:29.50] Ooh, lost, lost in the words that we scream
[01:36.60] I don't even wanna do this anymore
[01:41.20] 'Cause already know what you mean to me
[01:45.60] And our love's the only war worth fighting for
[01:51.00] Wherever you go, that's where I'll follow
[01:55.90] Nobody's promised tomorrow
[02:00.30] So I'ma love you every night like it's the last night
[02:04.50] Like it's the last night
[02:07.00] If the world was ending, I'd wanna be next to you
[02:16.20] If the party was over and our time on Earth was through
[02:25.60] I'd wanna hold you just for a while and die with a smile
[02:34.80] If the world was ending, I'd wanna be next to you
[02:44.10] Right next to you
[02:48.70] Next to you
[02:53.40] Right next to you
[02:57.90] Oh-oh
[03:11.90] If the world was ending, I'd wanna be next to you
[03:21.20] If the party was over and our time on Earth was through
[03:30.40] I'd wanna hold you just for a while and die with a smile
[03:39.70] If the world was ending, I'd wanna be next to you
[03:49.00] If the world was ending, I'd wanna be next to you
[03:58.20] (Ooh, ooh)
[04:01.90] I'd wanna be next to you`,
  },
  {
    id: 'track-5',
    title: 'BIRDS OF A FEATHER',
    artist: 'Billie Eilish',
    album: 'HIT ME HARD AND SOFT',
    duration: 210,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/92/9f/69/929f69f1-9977-3a44-d674-11f70c852d1b/24UMGIM36186.rgb.jpg/600x600bb.jpg',
    youtubeId: 'V9PVRfjEBTI',
    audioUrl: 'https://aac.saavncdn.com/707/761fa325ce0600e1463336f0431d82b3_320.mp4',
    genre: 'Alt-Pop',
    bpm: 105,
    year: 2024,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] BIRDS OF A FEATHER — Billie Eilish
[00:03.60] I want you to stay
[00:08.30] 'Til I'm in the grave
[00:12.80] 'Til I rot away, dead and buried
[00:17.50] 'Til I'm in the casket you carry
[00:21.90] If you go, I'm going too, uh
[00:26.60] 'Cause it was always you, alright
[00:31.10] And if I'm turning blue, please don't save me
[00:35.80] Nothing left to lose without my baby
[00:41.90] Birds of a feather, we should stick together, I know
[00:46.30] I said I'd never think I wasn't better alone
[00:50.90] Can't change the weather, might not be forever
[00:55.50] But if it's forever, it's even better
[01:00.20] And I don't know what I'm crying for
[01:04.80] I don't think I could love you more
[01:09.20] It might not be long, but baby, I
[01:15.10] I'll love you 'til the day that I die
[01:19.90] 'Til the day that I die
[01:24.50] 'Til the light leaves my eyes
[01:29.10] 'Til the day that I die
[01:33.70] I want you to see, hm
[01:38.20] How you look to me, hm
[01:42.80] You wouldn't believe if I told ya
[01:47.50] You would keep the compliments I throw ya
[01:52.10] But you're so full of shit, uh
[01:56.70] Tell me it's a bit, oh
[02:01.30] Say you don't see it, your mind's polluted
[02:06.00] Say you wanna quit, don't be stupid
[02:11.60] And I don't know what I'm crying for
[02:16.20] I don't think I could love you more
[02:20.60] Might not be long, but baby, I
[02:26.80] Don't wanna say goodbye
[02:30.20] Birds of a feather, we should stick together, I know ('til the day that I die)
[02:34.90] I said I'd never think I wasn't better alone ('til the light leaves my eyes)
[02:39.50] Can't change the weather, might not be forever ('til the day that I die)
[02:44.20] But if it's forever, it's even better
[02:48.90] I knew you in another life
[02:53.50] You had that same look in your eyes
[02:58.20] I love you, don't act so surprised`,
  },
  {
    id: 'track-6',
    title: 'Espresso',
    artist: 'Sabrina Carpenter',
    album: "Short n' Sweet",
    duration: 175,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/57/e8/7b/57e87ba0-5057-9bb9-c247-ce7dbe426e89/24UMGIM55213.rgb.jpg/600x600bb.jpg',
    youtubeId: 'eVli-tstM5E',
    audioUrl: 'https://aac.saavncdn.com/111/cf81f6eb5b6768fe2e1ddf9335124a5f_320.mp4',
    genre: 'Pop',
    bpm: 104,
    year: 2024,
    bitrate: '320 kbps AAC',
    isLossless: false,
    explicit: true,
    lyrics: `[00:00.50] Espresso — Sabrina Carpenter
[00:07.30] Now he's thinkin' 'bout me every night, oh
[00:11.90] Is it that sweet? I guess so
[00:16.10] Say you can't sleep, baby, I know
[00:19.90] That's that me, espresso
[00:25.70] Move it up, down, left, right, oh
[00:30.30] Switch it up like Nintendo
[00:34.60] Say you can't sleep, baby, I know
[00:38.40] That's that me, espresso
[00:43.70] I can't relate to desperation
[00:48.20] My 'give a fucks' are on vacation
[00:52.70] And I got this one boy and he won't stop calling
[00:57.40] When they act this way, I know I got 'em
[01:02.30] Too bad your ex don't do it for ya
[01:06.80] Walked in and dream-came-trued it for ya
[01:11.60] Soft skin and I perfumed it for ya
[01:16.00] Yes, I know I Mountain Dew it for ya
[01:20.60] That morning coffee, brewed it for ya
[01:25.20] One touch and I brand-newed it for ya
[01:30.30] Now he's thinkin' 'bout me every night, oh
[01:34.90] Is it that sweet? I guess so
[01:39.20] Say you can't sleep, baby, I know
[01:43.00] That's that me, espresso
[01:48.80] Move it up, down, left, right, oh
[01:53.40] Switch it up like Nintendo
[01:57.60] Say you can't sleep, baby, I know
[02:01.40] That's that me, espresso
[02:07.40] Thinkin' 'bout me every night, oh
[02:11.90] Is it that sweet? I guess so
[02:16.20] Say you can't sleep, baby, I know
[02:20.00] That's that me, espresso
[02:25.70] Move it up, down, left, right, oh
[02:30.30] Switch it up like Nintendo
[02:34.60] Say you can't sleep, baby, I know
[02:38.40] That's that me, espresso
[02:43.40] Is it that sweet? I guess so
[02:47.90] That's that me, espresso`,
  },
  {
    id: 'track-7',
    title: 'Levitating',
    artist: 'Dua Lipa',
    album: 'Future Nostalgia',
    duration: 203,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/6c/11/d6/6c11d681-aa3a-d59e-4c2e-f77e181026ab/190295092665.jpg/600x600bb.jpg',
    youtubeId: 'TUVcZfQe-Kw',
    audioUrl: 'https://aac.saavncdn.com/665/7790c3b9097592113008eaf1031d6e57_320.mp4',
    genre: 'Dance Pop',
    bpm: 103,
    year: 2020,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Levitating — Dua Lipa
[00:09.40] If you wanna run away with me, I know a galaxy
[00:13.90] And I can take you for a ride
[00:18.60] I had a premonition that we fell into a rhythm
[00:23.10] Where the music don't stop for life
[00:27.80] Glitter in the sky, glitter in my eyes
[00:32.40] Shining just the way I like
[00:37.10] If you're feeling like you need a little bit of company
[00:41.70] You met me at the perfect time
[00:46.20] You want me, I want you, baby
[00:50.90] My sugarboo, I'm levitating
[00:55.50] The Milky Way, we're renegading
[01:00.20] Yeah, yeah, yeah, yeah, yeah
[01:04.80] I got you, moonlight, you're my starlight
[01:09.50] I need you all night, come on, dance with me
[01:14.10] I'm levitating
[01:18.70] You, moonlight, you're my starlight
[01:23.40] I need you all night, come on, dance with me
[01:28.00] I'm levitating
[01:32.70] I believe that you're for me, I feel it in our energy
[01:37.30] I see us written in the stars
[01:42.00] We can go wherever, so let's do it now or never, baby
[01:46.60] Nothing's ever, ever too far
[01:51.30] Glitter in the sky, glitter in our eyes
[01:55.90] Shining just the way we are
[02:00.60] I feel like we're forever, every time we get together
[02:05.20] But whatever, let's get lost on Mars
[02:09.90] You want me, I want you, baby
[02:14.50] My sugarboo, I'm levitating
[02:19.20] The Milky Way, we're renegading
[02:23.80] Yeah, yeah, yeah, yeah, yeah
[02:28.50] I got you, moonlight, you're my starlight
[02:33.10] I need you all night, come on, dance with me
[02:37.80] I'm levitating
[02:42.40] You can fly away with me tonight
[02:47.10] Baby, let me take you for a ride
[02:51.70] Yeah, yeah, yeah, yeah, yeah
[02:56.40] I'm levitating (woo)
[03:05.70] Come on, dance with me, I'm levitating
[03:15.00] I got you, moonlight, you're my starlight`,
  },
  {
    id: 'track-8',
    title: 'Instant Crush',
    artist: 'Daft Punk, Julian Casablancas',
    album: 'Random Access Memories',
    duration: 337,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e8/43/5f/e8435ffa-b6b9-b171-40ab-4ff3959ab661/886443919266.jpg/600x600bb.jpg',
    youtubeId: 'a5uQMwRMHcs',
    audioUrl: 'https://aac.saavncdn.com/087/0c2734ca6b474323f4d5f7c28571a981_320.mp4',
    genre: 'Electronic',
    bpm: 110,
    year: 2013,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Instant Crush — Daft Punk, Julian Casablancas
[00:35.00] I didn't want to be the one to forget
[00:39.20] I thought of everything I'd never regret
[00:43.40] A little time with you is all that I get
[00:47.80] That's all we need because it's all we can take
[00:52.20] One thing I never see the same when you're 'round
[00:56.60] I don't believe in him—his lips on the ground
[01:01.00] I wanna take you to that place in the 'Roche'
[01:05.40] But no one gives us any time anymore
[01:09.80] He asks me once if I'd look in on his dog
[01:14.20] You made an offer for it, then you ran off
[01:18.60] I got this picture of us kids in my head
[01:23.00] And all I hear is the last thing that you said
[01:27.40] "I listened to your problems, now listen to mine"
[01:31.80] I didn't want to anymore, oh-oh-oh
[01:36.20] And we will never be alone again
[01:40.60] 'Cause it doesn't happen every day
[01:45.00] Kinda counted on you being a friend
[01:49.40] Can I give it up or give it away?
[01:53.80] Now I thought about what I wanna say
[01:58.20] But I never really know where to go
[02:02.60] So I chained myself to a friend
[02:07.00] 'Cause I know it unlocks like a door
[02:11.40] And we will never be alone again
[02:15.80] 'Cause it doesn't happen every day
[02:20.20] Kinda counted on you being a friend
[02:24.60] Can I give it up or give it away?
[02:29.00] Now I thought about what I wanna say
[02:33.40] But I never really know where to go
[02:37.80] So I chained myself to a friend
[02:42.20] Some more again...
[02:55.00] It didn't matter what they wanted to see
[02:59.40] He thought he saw someone that looked just like me
[03:03.80] The summer memory that just never dies
[03:08.20] We worked too long and hard to give it no time
[03:12.60] He sees right through me, it's so easy with lies
[03:17.00] Cracks in the road that I would try to disguise
[03:21.40] He runs his scissor at the seam in the wall
[03:25.80] He cannot break it down or else he will fall
[03:30.20] "I listened to your problems, now listen to mine"
[03:34.60] I didn't want to anymore, oh-oh-oh
[03:39.00] And we will never be alone again
[03:43.40] 'Cause it doesn't happen every day
[03:47.80] Kinda counted on you being a friend
[03:52.20] Can I give it up or give it away?
[03:56.60] Now I thought about what I wanna say
[04:01.00] But I never really know where to go
[04:05.40] So I chained myself to a friend
[04:09.80] 'Cause I know it unlocks like a door
[04:35.00] And we will never be alone again
[04:45.00] Kinda counted on you being a friend
[05:00.00] So I chained myself to a friend
[05:15.00] 'Cause I know it unlocks like a door`,
  },
  {
    id: 'track-9',
    title: 'HUMBLE.',
    artist: 'Kendrick Lamar',
    album: 'DAMN.',
    duration: 177,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/ab/16/ef/ab16efe9-e7f1-66ec-021c-5592a23f0f9e/17UMGIM88793.rgb.jpg/600x600bb.jpg',
    youtubeId: 'tvTRZJ-4EyI',
    audioUrl: 'https://aac.saavncdn.com/717/9e986333e516f97d57caf70faa2043de_320.mp4',
    genre: 'Hip-Hop',
    bpm: 150,
    year: 2017,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    explicit: true,
    lyrics: `[00:00.50] HUMBLE. — Kendrick Lamar
[00:01.60] Nobody pray for me
[00:04.20] It been that day for me
[00:06.20] Way (yeah, yeah!)
[00:07.60] Ayy, I remember syrup sandwiches and crime allowances
[00:10.90] Finesse a nigga with some counterfeits, but now I'm countin' this
[00:14.10] Parmesan where my accountant lives, in fact, I'm downin' this
[00:17.20] D'USSÉ with my boo bae tastes like Kool-Aid for the analysts
[00:20.40] Girl, I can buy your ass the world with my paystub
[00:23.60] Ooh, that pussy good, won't you sit it on my taste bloods?
[00:26.80] I get way too petty once you let me do the extras
[00:30.00] Pull up on your block, then break it down: we playin' Tetris
[00:33.20] A.M. to the P.M., P.M. to the A.M., funk
[00:36.40] Piss out your per diem, you just gotta hate 'em, funk
[00:39.60] If I quit your BM, I still ride Mercedes, funk
[00:42.80] If I quit this season, I still be the greatest, funk
[00:46.00] My left stroke just went viral
[00:49.20] Right stroke put lil' baby in a spiral
[00:52.40] Soprano C, we like to keep it on a high note
[00:55.60] It's levels to it, you and I know
[00:58.80] Bitch, be humble (hol' up, bitch)
[01:02.00] Sit down (hol' up, lil', hol' up, lil' bitch)
[01:05.20] Be humble (hol' up, bitch)
[01:08.40] Sit down (hol' up, sit down, lil', sit down, lil' bitch)
[01:11.60] Be humble (hol' up, hol' up)
[01:14.80] Bitch, sit down (hol' up, hol' up, lil' bitch)
[01:18.00] Be humble (lil' bitch, hol' up, bitch)
[01:21.20] Sit down (hol' up, hol' up, hol' up, hol' up)
[01:24.40] Who dat nigga thinkin' that he frontin' on Man-Man? (Man-Man)
[01:27.60] Get the fuck off my stage, I'm the Sandman (Sandman)
[01:30.80] Get the fuck off my dick, that ain't right
[01:34.00] I make a play fucking up your whole life
[01:37.20] I'm so fuckin' sick and tired of the Photoshop
[01:40.40] Show me somethin' natural like afro on Richard Pryor
[01:43.60] Show me somethin' natural like ass with some stretch marks
[01:46.80] Still will take you down right on your mama's couch in Polo socks
[01:50.00] Ayy, this shit way too crazy, ayy, you do not amaze me, ayy
[01:53.20] I blew cool from AC, ayy, Obama just paged me, ayy
[01:56.40] I don't fabricate it, ayy, most of y'all be fakin', ayy
[01:59.60] I stay modest 'bout it, ayy, she elaborate it, ayy
[02:02.80] This that Grey Poupon, that Evian, that TED Talk, ayy
[02:06.00] Watch my soul speak, you let the meds talk, ayy
[02:09.20] If I kill a nigga, it won't be the alcohol, ayy
[02:12.40] I'm the realest nigga after all
[02:15.60] Bitch, be humble (hol' up, bitch)
[02:18.80] Sit down (hol' up, lil', hol' up, lil' bitch)
[02:22.00] Be humble (hol' up, bitch)
[02:25.20] Sit down (hol' up, sit down, lil', sit down, lil' bitch)
[02:28.40] Be humble (hol' up, hol' up)
[02:31.60] Bitch, sit down (hol' up, hol' up, lil' bitch)
[02:34.80] Be humble (lil' bitch, hol' up, bitch)
[02:38.00] Sit down (hol' up, hol' up, hol' up, hol' up)`,
  },
  {
    id: 'track-10',
    title: 'SICKO MODE',
    artist: 'Travis Scott',
    album: 'ASTROWORLD',
    duration: 313,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e7/49/8f/e7498f65-df8f-bead-d6e3-2a8d4d642a79/886447235317.jpg/600x600bb.jpg',
    youtubeId: '6ONRf7h3Mdk',
    audioUrl: 'https://aac.saavncdn.com/169/bb0ae388f4ef98787d73495bf237ee25_320.mp4',
    genre: 'Hip-Hop',
    bpm: 155,
    year: 2018,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    explicit: true,
    lyrics: `[00:00.50] SICKO MODE — Travis Scott
[00:04.00] Astro, yeah
[00:09.50] Sun is down, freezin' cold
[00:13.00] That's how we already know winter's here
[00:16.50] My dawg would prolly do it for a Louis belt
[00:20.00] That's just all he know, he don't know nothin' else
[00:23.50] I tried to show 'em, yeah
[00:27.00] I tried to show 'em, yeah, yeah
[00:30.50] Goin' on you with the pick and roll
[00:34.00] Young LaFlame, he in sicko mode
[01:02.00] Made this here with all the ice on in the booth
[01:05.50] At the gate outside, when they pull up, they get me loose
[01:09.00] Yeah, Jump Out boys, that's Nike boys, hoppin' out coupes
[01:12.50] This shit way too big, when we pull up give me the loot
[01:16.00] Was off the Remy, had a Papoose
[01:19.50] Had to hit my old town to duck the news
[01:23.00] Two-four hour lockdown, we made no moves
[01:26.50] Now it's 4AM and I'm back up poppin' with the crew
[01:30.00] I just landed in, Chase B mixes pop like Jamba Juice
[01:33.50] Different colored chains, think my jeweler really sellin' fruits
[01:37.00] And they chokin', man, know the crackers wish it was a noose
[01:55.00] Some-some-some, someone said
[01:59.00] To win the retreat, we all in too deep
[02:03.00] P-p-playin' for keeps, don't play us for weak (someone said)
[02:15.00] Yeah, this shit way too formal, y'all know I don't follow suit
[02:19.00] Stacey Dash, most of these girls ain't got a clue
[02:23.00] All of these hoes I made off records I produced
[02:27.00] I might take all my exes and put 'em all in a group
[02:31.00] Hit my esés, I need the bootch
[02:35.00] 'Bout to turn this function to Bonnaroo
[03:05.00] She's in love with who I am
[03:09.00] Back in high school, I used to bus it to the dance (yeah)
[03:13.00] Now I hit the FBO with duffles in my hands
[03:17.00] I did half a Xan, thirteen hours 'til I land
[03:21.00] Had me out like a light, ayy, yeah
[03:25.00] Like a light, ayy, yeah
[03:35.00] Creez, yeah, Pass this to my daughter, I'ma show her what it took
[03:45.00] Baby mama cover Forbes, got these other bitches shook
[04:15.00] Yeah,astro, yeah, sicko mode
[04:45.00] Got me out like a light, yeah`,
  },
  {
    id: 'track-11',
    title: 'Bohemian Rhapsody',
    artist: 'Queen',
    album: 'A Night at the Opera (Deluxe Edition)',
    duration: 358,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8b/0a/ea/8b0aea60-6f4a-195b-5958-cdf459c2333b/602527644271.jpg/600x600bb.jpg',
    youtubeId: 'fJ9rUzIMcZQ',
    audioUrl: 'https://aac.saavncdn.com/285/d9149bb073b722d5b07e650d37ef574c_320.mp4',
    genre: 'Rock',
    bpm: 144,
    year: 1975,
    bitrate: '24-bit / 192kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Is this the real life? Is this just fantasy?
[00:08.00] Caught in a landslide, no escape from reality
[00:15.50] Open your eyes, look up to the skies and see
[00:24.00] I'm just a poor boy, I need no sympathy
[00:30.00] Because I'm easy come, easy go, little high, little low
[00:37.50] Any way the wind blows doesn't really matter to me, to me
[00:55.00] Mama, just killed a man
[01:01.00] Put a gun against his head, pulled my trigger, now he's dead
[01:08.50] Mama, life had just begun
[01:15.00] But now I've gone and thrown it all away
[01:22.50] Mama, ooh, didn't mean to make you cry
[01:29.50] If I'm not back again this time tomorrow
[01:34.50] Carry on, carry on as if nothing really matters
[01:51.00] Too late, my time has come
[01:57.50] Sends shivers down my spine, body's aching all the time
[02:04.50] Goodbye, everybody, I've got to go
[02:11.50] Gotta leave you all behind and face the truth
[02:18.50] Mama, ooh (any way the wind blows)
[02:25.50] I don't wanna die
[02:29.00] I sometimes wish I'd never been born at all
[03:05.50] I see a little silhouetto of a man
[03:09.00] Scaramouche, Scaramouche, will you do the Fandango?
[03:13.00] Thunderbolt and lightning, very, very frightening me
[03:17.50] (Galileo) Galileo, (Galileo) Galileo, Galileo Figaro, magnifico
[03:24.00] I'm just a poor boy, nobody loves me
[03:28.00] He's just a poor boy from a poor family
[03:31.50] Spare him his life from this monstrosity
[03:36.50] Easy come, easy go, will you let me go?
[03:40.00] Bismillah! No, we will not let you go (let him go!)
[03:45.00] Bismillah! We will not let you go (let him go!)
[03:50.00] Will not let you go (let me go!)
[03:55.00] No, no, no, no, no, no, no
[03:58.50] Oh, mamma mia, mamma mia, mamma mia, let me go
[04:03.00] Beelzebub has a devil put aside for me, for me, for me!
[04:14.50] So you think you can stone me and spit in my eye?
[04:20.50] So you think you can love me and leave me to die?
[04:26.50] Oh, baby, can't do this to me, baby
[04:31.50] Just gotta get out, just gotta get right outta here
[05:11.50] Nothing really matters, anyone can see
[05:18.50] Nothing really matters
[05:23.00] Nothing really matters to me
[05:43.00] Any way the wind blows...`,
  },
  {
    id: 'track-12',
    title: 'Clair de Lune, L. 75: No. 3',
    artist: 'Claude Debussy',
    album: 'Suite bergamasque – Masterworks',
    duration: 277,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/ef/1d/a5/ef1da57b-d7f9-fc43-c605-1ee2370d65bc/055120211263.png/600x600bb.jpg',
    youtubeId: 'WNcsUNKlAKw',
    audioUrl: 'https://aac.saavncdn.com/296/50e21db46bf2bae46c1a4e4df6dca934_320.mp4',
    genre: 'Classical',
    bpm: 66,
    year: 2020,
    bitrate: '24-bit / 192kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Clair de Lune, L. 75: No. 3 — Claude Debussy
[00:15.00] Movement I: Andante très expressif (pp, con sordina)
[00:35.00] Delicate impressionist chords in D-flat major (9/8 meter)
[00:55.00] Poetic inspiration: Paul Verlaine's "Clair de lune"
[01:15.00] "Votre âme est un paysage choisi..." (Your soul is a chosen landscape)
[01:40.00] Tempo rubato — ascending octaves and shimmering resonance
[02:05.00] Un poco mosso — flowing liquid arpeggios in pianissimo
[02:35.00] En animant — expressive lyrical melody in E-flat minor
[03:05.00] Calmato — gentle harmonic return to the opening theme
[03:35.00] Come prima — ethereal high-register bell tones
[04:10.00] Morendo — fading arpeggios into luminous moonlight`,
  },
  {
    id: 'track-13',
    title: 'Snowfall',
    artist: 'Øneheart, reidenshi',
    album: 'Snowfall - Single',
    duration: 124,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/c3/3d/f1/c33df11e-1244-3f80-672c-9b7f88010f17/1963620475841_cover.jpg/600x600bb.jpg',
    youtubeId: 'LlN8MPS7KQs',
    audioUrl: 'https://archive.org/download/oneheart-x-reidenshi-snowfall/%C3%B8neheart%20x%20reidenshi%20-%20snowfall.mp3',
    genre: 'Ambient',
    bpm: 92,
    year: 2022,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Snowfall — Øneheart, reidenshi
[00:10.00] Warm analog tape synth pad enters
[00:24.00] Distant nocturnal reverb & winter atmosphere
[00:38.00] Deep sub-bass resonance & slow melodic drift
[00:52.00] Ethereal ambient shimmer swells across stereo field
[01:08.00] Weightless harmonic progression in slow motion
[01:24.00] Peaceful late-night reflection & stillness
[01:40.00] Shimmering tape echoes across the quiet horizon
[01:58.00] Gentle ambient decay into winter silence`,
  },
  {
    id: 'track-14',
    title: 'Calm Down',
    artist: 'Rema, Selena Gomez',
    album: 'Rave & Roses Ultra',
    duration: 239,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b2/b4/7c/b2b47cf9-d8e2-53f6-5c62-c974d665c95b/22UMGIM08994.rgb.jpg/600x600bb.jpg',
    youtubeId: 'WcIcVapfqXw',
    audioUrl: 'https://aac.saavncdn.com/635/a6f90fa7e20fadde15e58b3acbef1b2b_320.mp4',
    genre: 'Afrobeats',
    bpm: 107,
    year: 2022,
    bitrate: '320 kbps AAC',
    isLossless: false,
    lyrics: `[00:00.50] Calm Down — Rema, Selena Gomez
[00:05.00] Another banger
[00:07.80] Baby, calm down, calm down
[00:11.60] Girl, this your body e put my heart for lockdown
[00:16.20] For lockdown, oh, lockdown
[00:20.40] Girl, you sweet like Fanta, ooh, Fanta, ooh
[00:24.80] If I tell you say I love you, no dey form yanga, oh, yanga, oh
[00:29.40] No tell me no, no, no, no, whoa, whoa, whoa, whoa
[00:34.20] Oh-oh-oh-oh-oh-oh-oh-oh-oh-oh-oh
[00:38.50] Baby, come gimme your lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-love
[00:43.00] You got me like whoa-whoa-whoa-whoa-whoa-whoa-whoa-whoa-whoa
[00:47.50] Shawty, come gimme your lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-love, mmm
[00:52.50] I see this fine girl, for my party, she wear yellow
[00:57.00] Every other girl they dey do too much, but this girl mellow
[01:01.50] Naim I dey find situation I go use take tell am hello
[01:06.00] Finally I find way to talk to the girl but she no wan follow
[01:10.50] Who you come dey form for? Why you no wan comform?
[01:15.00] Then I start to feel her bum-bum, love the way it drum-drum
[01:19.50] Girl, you sweet like Fanta, ooh, Fanta, ooh
[01:24.00] If I tell you say I love you, no dey form yanga, oh, yanga, oh
[01:28.50] Baby, come gimme your lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-love
[01:37.50] You got me like whoa-whoa-whoa-whoa-whoa-whoa-whoa-whoa-whoa
[01:46.50] Yeah, I know I look shy, but for you I get down, oh, whoa
[01:55.50] And my hips make you cry when I'm moving around you (yeah)
[02:04.50] Do it once, do it twice (do it twice)
[02:09.00] I push back, you hold me tight
[02:13.50] Get a taste for a night
[02:18.00] Baby, show me you can calm down, calm down
[02:27.00] Dance with me and take the lead now, lead now (lead now)
[02:36.00] Got you so high that you can't come down, come down
[02:45.00] Don't you ask, you know you're allowed, allowed
[02:54.00] Baby, come gimme your lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-love
[03:12.00] Shawty, come gimme your lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-lo-love
[03:30.00] Baby, calm down, calm down`,
  },
  {
    id: 'track-15',
    title: 'Kesariya',
    artist: 'Pritam, Arijit Singh, Amitabh Bhattacharya',
    album: 'Brahmastra (Original Motion Picture Soundtrack)',
    duration: 268,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/9f/13/ca/9f13ca3b-e533-03e0-f19a-f0aaa774581d/196589311191.jpg/600x600bb.jpg',
    youtubeId: 'BddP6PYo2gs',
    audioUrl: 'https://aac.saavncdn.com/423/852ad6cc81d7733c5e9bfc46d7b063e2_320.mp4',
    genre: 'Bollywood',
    bpm: 94,
    year: 2022,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Kesariya — Pritam, Arijit Singh
[00:11.67] Mujhko itna bataye koi
[00:16.92] Kaise tujhse dil na lagaye koi
[00:22.42] Rabba ne tujhko banane mein
[00:27.42] Kardi hai husn ki khaali tijoriyan
[00:32.92] Kaajal ki siyaahi se likhi
[00:37.92] Hai tune jaane kitno ki love storiyan
[00:43.42] Kesariya tera ishq hai piya
[00:47.92] Rang jaaun jo main haath lagaun
[00:53.92] Din beete saara teri fikar mein
[00:58.67] Rain saari teri khair manaun
[01:03.92] Kesariya tera ishq hai piya
[01:08.67] Rang jaaun jo main haath lagaun
[01:14.42] Din beete saara teri fikar mein
[01:19.67] Rain saari teri khair manaun
[01:46.42] Patjhad ke mausam mein bhi
[01:51.42] Rangi chanaron jaisi
[01:56.42] Jhanke sannaaton mein tu
[02:01.67] Veena ke taaron jaisi
[02:07.17] Hmm, sadiyon se bhi lambi ye
[02:12.67] Mann ki amavasein hain
[02:17.67] Aur tu phuljhadiyon waale
[02:22.92] Tyoharon jaisi
[02:27.92] Chanda bhi deewana hai tera
[02:32.92] Jalti hai tujhse saari chakoriyan
[02:38.17] Kaajal ki siyaahi se likhi
[02:43.42] Hai tune jaane kitno ki love storiyan
[02:48.67] Kesariya tera ishq hai piya
[02:53.42] Rang jaaun jo main haath lagaun
[02:58.92] Din beete saara teri fikar mein
[03:04.17] Rain saari teri khair manaun
[03:09.17] Kesariya tera ishq hai piya
[03:14.17] Rang jaaun jo main haath lagaun
[03:19.67] Din beete saara teri fikar mein
[03:24.92] Rain saari teri khair manaun
[03:30.67] Kesariya tera ishq hai piya, ishq hai piya
[03:40.92] Kesariya tera ishq hai piya, ishq hai piya
[03:51.42] Piya, ishq hai piya, ishq hai piya
[04:01.67] Kesariya tera ishq hai piya
[04:06.67] Rang jaaun jo main haath lagaun`,
  },
  {
    id: 'track-16',
    title: 'Seven (feat. Latto)',
    artist: 'Jung Kook, Latto',
    album: 'GOLDEN',
    duration: 183,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/86/78/b4/8678b4b3-2341-7239-b6cb-bcfdaef0e4e0/196922656545_Cover.jpg/600x600bb.jpg',
    youtubeId: 'QU9c0053UAU',
    audioUrl: 'https://aac.saavncdn.com/289/edd30ebb57c8c1949bcea754282acc33_320.mp4',
    genre: 'K-Pop',
    bpm: 125,
    year: 2023,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    explicit: true,
    lyrics: `[00:00.50] Seven (feat. Latto) — Jung Kook
[00:09.20] Weight of the world on your shoulders
[00:13.00] I kiss your waist and ease your mind
[00:16.80] I must be favored to know ya
[00:20.60] I take my hands and trace your lines
[00:24.40] It's the way that you can ride
[00:28.20] It's the way that you can ride (oh-oh, oh-oh)
[00:32.00] Think I met you in another life
[00:35.80] So break me off another time (oh-oh, oh-oh)
[00:39.60] You wrap around me and you give me life
[00:43.40] And that's why night after night
[00:46.20] I'll be lovin' you right
[00:48.00] Monday, Tuesday, Wednesday, Thursday, Friday
[00:51.80] Saturday, Sunday (a week)
[00:55.60] Monday, Tuesday, Wednesday, Thursday, Friday
[00:59.40] Seven days a week
[01:03.20] Every hour, every minute, every second
[01:07.00] You know night after night
[01:10.80] I'll be lovin' you right, seven days a week
[01:15.20] You love when I jump right in
[01:19.00] All of me I'm offering
[01:22.80] Show you what devotion is
[01:26.60] Deeper than the ocean is
[01:30.40] Wind it back, I'll take it slow
[01:34.20] Leave you with that afterglow
[01:38.00] Show you what devotion is
[01:41.80] Deeper than the ocean is
[01:45.60] Monday, Tuesday, Wednesday, Thursday, Friday
[01:49.40] Saturday, Sunday (a week)
[01:53.20] Monday, Tuesday, Wednesday, Thursday, Friday
[01:57.00] Seven days a week
[02:00.80] Tightly take control, tightly take his soul
[02:08.40] Take your phone and put it in the camera roll
[02:16.00] Leave them clothes at the door
[02:23.60] Whatchu waitin' for? Better come and hit ya goals
[02:31.20] Monday, Tuesday, Wednesday, Thursday, Friday
[02:35.00] Saturday, Sunday (a week)
[02:38.80] Monday, Tuesday, Wednesday, Thursday, Friday
[02:42.60] Seven days a week
[02:46.40] Every hour, every minute, every second
[02:50.20] You know night after night
[02:54.00] I'll be lovin' you right, seven days a week`,
  },
  {
    id: 'track-17',
    title: 'Memory Reboot',
    artist: 'VØJ, Narvent',
    album: 'Memory Reboot - Single',
    duration: 209,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/a7/ae/ac/a7aeace8-8bcc-700d-44d4-e2983248c054/197187819003.jpg/600x600bb.jpg',
    youtubeId: 'wL8DVHuWI7Y',
    audioUrl: 'https://aac.saavncdn.com/003/00035e166727b1f44eb50fe0a0f393ea_320.mp4',
    genre: 'Synthwave',
    bpm: 112,
    year: 2023,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Memory Reboot — VØJ, Narvent
[00:12.00] Driving analog synth arpeggio enters (112 BPM)
[00:26.00] Neon horizon & late-night retrowave bassline
[00:42.00] Soaring lead synthesizer melody builds tension
[00:58.00] Full-spectrum stereo synthwave drop
[01:16.00] Euphoric cybernetic harmonic progression
[01:36.00] Atmospheric breakdown — shimmering reverb pad
[01:56.00] Second analog bass & arpeggio drop
[02:18.00] Cruising through midnight city lights
[02:40.00] High-register synth lead variation
[03:02.00] Outro — analog synth arpeggio fading into night`,
  },
  {
    id: 'track-18',
    title: 'Experience',
    artist: 'Ludovico Einaudi, Daniel Hope, I Virtuosi Italiani',
    album: 'In a Time Lapse',
    duration: 315,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/13/fd/7b/13fd7bfd-125a-4493-dc85-96aef9c25562/12UMGIM65023.rgb.jpg/600x600bb.jpg',
    youtubeId: 'hNapt4getm8',
    audioUrl: 'https://aac.saavncdn.com/587/0335fee4fad2e5afacbfe1c31214f442_320.mp4',
    genre: 'Classical',
    bpm: 96,
    year: 2013,
    bitrate: '24-bit / 192kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Experience — Ludovico Einaudi & Daniel Hope
[00:16.00] Intimate solo piano ostinato in F-sharp minor
[00:38.00] Delicate solo violin enters — Daniel Hope
[01:02.00] Emotional neoclassical theme & rising arpeggios
[01:28.00] I Virtuosi Italiani string ensemble joins in crescendo
[01:56.00] Sweeping orchestral strings & rhythmic piano drive
[02:26.00] Virtuosic violin & grand piano dynamic climb
[02:58.00] Full ensemble climax — soaring harmonic release
[03:32.00] Passionate string counterpoint & cascading piano
[04:06.00] Sudden hush — return to intimate solo piano motif
[04:40.00] Final lyrical violin phrase & gentle resolution`,
  },
  {
    id: 'track-19',
    title: 'APT.',
    artist: 'ROSÉ, Bruno Mars',
    album: 'rosie',
    duration: 170,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/2d/14/66/2d14661b-345b-d0f3-4e86-56ef626e68aa/075679629203.jpg/600x600bb.jpg',
    youtubeId: 'ekr2nIex040',
    audioUrl: 'https://aac.saavncdn.com/138/25f8aa80e4d69e9d017c43b8b7e989a3_320.mp4',
    genre: 'Pop',
    bpm: 145,
    year: 2024,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.21]채영이가 좋아하는 랜덤 게임, 랜덤 게임
[00:05.06]Game start
[00:06.68]아파트, 아파트, 아파트, 아파트
[00:09.90]아파트, 아파트, uh, uh-huh, uh-huh
[00:13.07]아파트, 아파트, 아파트, 아파트
[00:16.31]아파트, 아파트, uh, uh-huh, uh-huh
[00:19.53]Kissy face, kissy face sent to your phone, but
[00:22.91]I'm tryna kiss your lips for real (uh-huh, uh-huh)
[00:25.91]Red hearts, red hearts, that's what I'm on, yeah
[00:29.38]Come give me somethin' I can feel, oh-oh-oh
[00:32.40]Don't you want me like I want you, baby?
[00:35.75]Don't you need me like I need you now?
[00:38.75]Sleep tomorrow, but tonight go crazy
[00:42.05]All you gotta do is just meet me at the
[00:45.35]아파트, 아파트, 아파트, 아파트
[00:48.58]아파트, 아파트, uh, uh-huh, uh-huh
[00:51.72]아파트, 아파트, 아파트, 아파트
[00:54.92]아파트, 아파트, uh, uh-huh, uh-huh
[00:57.73]It's whatever (whatever), it's whatever (whatever)
[00:59.38]It's whatever (whatever) you like (hoo)
[01:01.33]Turn this 아파트 into a club (uh-huh, uh-huh)
[01:04.00]I'm talking drink, dance, smoke, freak, party all night (come on)
[01:08.22]건배, 건배, girl, what's up? Oh-oh-oh
[01:11.04]Don't you want me like I want you, baby?
[01:14.28]Don't you need me like I need you now?
[01:17.38]Sleep tomorrow, but tonight go crazy
[01:20.75]All you gotta do is just meet me at the
[01:23.99]아파트, 아파트, 아파트, 아파트
[01:27.13]아파트, 아파트, uh, uh-huh, uh-huh
[01:30.47]아파트, 아파트, 아파트, 아파트
[01:33.66]아파트, 아파트, uh, uh-huh, uh-huh
[01:36.85]Hey, so now you know the game
[01:39.83]Are you ready? 'Cause I'm comin' to get ya, get ya, get ya
[01:43.25]Hold on, hold on, I'm on my way (yeah, yeah, yeah, yeah, yeah)
[01:49.74]Yeah, yeah, yeah, yeah, yeah, I'm on my way (yeah, yeah, yeah, yeah, yeah)
[01:56.10]Hold on, hold on, I'm on my way (yeah, yeah, yeah, yeah, yeah)
[02:02.66]Yeah, yeah, yeah, yeah, yeah, I'm on my way
[02:09.07]Don't you want me like I want you, baby?
[02:12.41]Don't you need me like I need you now?
[02:15.38]Sleep tomorrow, but tonight go crazy
[02:18.66]All you gotta do is just meet me at the
[02:21.91]아파트, 아파트, 아파트, 아파트
[02:25.13]아파트, 아파트 (just meet me at the), uh, uh-huh, uh-huh
[02:28.31]아파트, 아파트, 아파트, 아파트
[02:31.57]아파트, 아파트 (just meet me at the), uh, uh-huh, uh-huh
[02:34.79]아파트, 아파트, 아파트, 아파트
[02:37.99]아파트, 아파트 (just meet me at the), uh, uh-huh, uh-huh
[02:41.19]아파트, 아파트, 아파트, 아파트
[02:44.42]아파트, 아파트, uh, uh-huh, uh-huh
[02:46.93]`,
  },
  {
    id: 'track-20',
    title: 'Taste',
    artist: 'Sabrina Carpenter',
    album: "Short n' Sweet",
    duration: 157,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/f6/15/d0/f615d0ab-e0c4-575d-907e-1cc084642357/24UMGIM61704.rgb.jpg/600x600bb.jpg',
    youtubeId: 'yfS1s2K_pXo',
    audioUrl: 'https://aac.saavncdn.com/379/8b7cfbdf0de773c3b6b3560194184c7c_320.mp4',
    genre: 'Pop',
    bpm: 113,
    year: 2024,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.57]Oh, I leave quite an impression
[00:03.62]Five feet to be exact
[00:08.96]You're wonderin' why half his clothes went missin'
[00:12.40]My body's where they're at
[00:16.47]Now I'm gone, but you're still layin'
[00:20.63]Next to me, one degree of separation
[00:24.36]I heard you're back together and if that's true
[00:29.76]You'll just have to taste me when he's kissin' you
[00:33.91]If you want forever, and I bet you do
[00:37.99]Just know you'll taste me too
[00:43.39]
[00:46.03]Uh-huh, he pins you down on the carpet
[00:50.32]Makes paintings with his tongue (la-la-la-la-la-la-la)
[00:55.77]He's funny now, all his jokes hit different
[00:59.12]Guess who he learned that from
[01:03.13]Now I'm gone, but you're still layin'
[01:07.34]Next to me, one degree of separation
[01:11.03]I heard you're back together and if that's true
[01:16.50]You'll just have to taste me when he's kissin' you
[01:20.69]If you want forever, and I bet you do (I bet you do)
[01:24.59]Just know you'll taste me too
[01:31.76]La-la-la-la-la-la-la
[01:37.96]Every time you close your eyes
[01:39.83]And feel his lips, you're feelin' mine
[01:41.94]And every time you breathe his air
[01:44.04]Just know I was already there
[01:46.32]You can have him if you like
[01:48.27]I've been there, done that once or twice
[01:50.38]And singin' 'bout it don't mean I care
[01:52.50]Yeah, I know I've been known to share
[01:58.34]Well, I heard you're back together and if that's true
[02:03.10]You'll just have to taste me when he's kissin' you
[02:07.37]If you want forever, and I bet you do (I bet you do)
[02:11.36]Just know you'll taste me too (taste me too, oh)
[02:18.57]La-la-la-la-la-la-la
[02:20.07]You'll just have to taste me when he's kissin' you (you, no)
[02:27.03](La-la-la-la-la-la-la) yeah, ah-ah
[02:28.60]You'll just have to taste me when he's kissin' you
[02:31.73]`,
  },
  {
    id: 'track-21',
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    album: '÷ (Divide)',
    duration: 233,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/15/e6/e8/15e6e8a4-4190-6a8b-86c3-ab4a51b88288/190295851286.jpg/600x600bb.jpg',
    youtubeId: 'JGwWNGJdvx8',
    audioUrl: 'https://aac.saavncdn.com/126/da7cde34b008294e181842062530546d_320.mp4',
    genre: 'Pop',
    bpm: 96,
    year: 2017,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:15.82]The club isn't the best place to find a lover
[00:18.43]So the bar is where I go (mm-mm)
[00:21.04]Me and my friends at the table doing shots
[00:23.33]Drinking fast, and then we talk slow (mm-mm)
[00:25.99]You come over and start up a conversation with just me
[00:28.59]And trust me, I'll give it a chance now (mm-mm)
[00:30.99]Take my hand, stop, put "Van the Man" on the jukebox
[00:33.56]And then we start to dance
[00:35.16]And now I'm singing like
[00:36.44]Girl, you know I want your love
[00:38.24]Your love was handmade for somebody like me
[00:41.34]Come on now, follow my lead
[00:43.42]I may be crazy, don't mind me
[00:45.87]Say, "Boy, let's not talk too much
[00:48.48]Grab on my waist and put that body on me"
[00:51.40]Come on now, follow my lead
[00:53.54]Come, come on now, follow my lead
[00:55.40](Mm-mm)
[00:56.97]I'm in love with the shape of you
[00:59.26]We push and pull like a magnet do
[01:01.87]Although my heart is falling too
[01:04.37]I'm in love with your body
[01:06.73]Last night you were in my room
[01:09.31]And now my bed sheets smell like you
[01:11.43]Every day discovering something brand new
[01:14.20]Oh, I'm in love with your body
[01:16.33]Oh I, oh I, oh I, oh I
[01:19.24]Oh, I'm in love with your body
[01:21.24]Oh I, oh I, oh I, oh I
[01:24.04]Oh, I'm in love with your body
[01:26.21]Oh I, oh I, oh I, oh I
[01:29.26]Oh, I'm in love with your body
[01:31.38]Every day discovering something brand new
[01:34.46]I'm in love with the shape of you
[01:36.49]One week in we let the story begin
[01:38.37]We're going out on our first date (mm-mm)
[01:40.85]But you and me are thrifty, so go all-you-can-eat
[01:43.38]Fill up your bag, and I fill up a plate (mm-mm)
[01:45.74]We talk for hours and hours about the sweet and the sour
[01:48.42]And how your family is doing okay (mm-mm)
[01:50.72]And leave and get in a taxi, then kiss in the back seat
[01:53.48]Tell the driver make the radio play
[01:55.37]And I'm singing like
[01:56.54]Girl, you know I want your love
[01:58.46]Your love was handmade for somebody like me
[02:01.45]Come on now, follow my lead
[02:03.44]I may be crazy, don't mind me
[02:05.70]Say, "Boy, let's not talk too much
[02:08.47]Grab on my waist and put that body on me"
[02:11.51]Come on now, follow my lead
[02:13.47]Come, come on now, follow my lead
[02:15.33](Mm-mm)
[02:16.98]I'm in love with the shape of you
[02:19.31]We push and pull like a magnet do
[02:21.84]Although my heart is falling too
[02:24.42]I'm in love with your body
[02:26.81]Last night you were in my room
[02:29.36]And now my bed sheets smell like you
[02:31.56]Every day discovering something brand new
[02:34.35]Oh, I'm in love with your body
[02:36.21]Oh I, oh I, oh I, oh I
[02:39.18]Oh, I'm in love with your body
[02:41.32]Oh I, oh I, oh I, oh I
[02:44.29]Oh, I'm in love with your body
[02:46.23]Oh I, oh I, oh I, oh I
[02:49.12]Oh, I'm in love with your body
[02:51.27]Every day discovering something brand new
[02:54.39]I'm in love with the shape of you
[02:56.40]Come on, be my baby, come on
[02:58.91]Come on, be my baby, come on
[03:01.22]Come on, be my baby, come on
[03:03.72]Come on, be my baby, come on
[03:06.10]Come on, be my baby, come on
[03:08.69]Come on, be my baby, come on
[03:11.26]Come on, be my baby, come on
[03:13.76]Come on, be my baby, come on
[03:17.94]I'm in love with the shape of you
[03:20.51]We push and pull like a magnet do
[03:23.07]Although my heart is falling too
[03:25.51]I'm in love with your body
[03:27.92]Last night you were in my room
[03:30.54]And now my bed sheets smell like you
[03:32.64]Every day discovering something brand new
[03:35.51]Oh, I'm in love with your body
[03:37.55]Come on, be my baby, come on
[03:40.08]Come on, be my baby, come on (I'm in love with your body)
[03:42.63]Come on, be my baby, come on
[03:44.96]Come on, be my baby, come on (oh, I'm in love with your body)
[03:47.55]Come on, be my baby, come on
[03:49.99]Come on, be my baby, come on (I'm in love with your body)
[03:52.52]Every day discovering something brand new
[03:55.56]I'm in love with the shape of you
[03:57.23]`,
  },
  {
    id: 'track-22',
    title: 'Flowers',
    artist: 'Miley Cyrus',
    album: 'Endless Summer Vacation',
    duration: 200,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8c/67/ff/8c67ff91-31c3-3fef-1884-ce3ec89f3af4/196589946874.jpg/600x600bb.jpg',
    youtubeId: 'G7KNmW9a75Y',
    audioUrl: 'https://aac.saavncdn.com/361/76f4573834ee4db705e0a80818878dca_320.mp4',
    genre: 'Pop',
    bpm: 118,
    year: 2023,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:07.63]We were good, we were gold
[00:11.89]Kinda dream that can't be sold
[00:15.88]We were right 'til we weren't
[00:19.88]Built a home and watched it burn
[00:24.05]Mmm, I didn't wanna leave you, I didn't wanna lie
[00:28.40]Started to cry, but then remembered I
[00:33.23]I can buy myself flowers
[00:37.34]Write my name in the sand
[00:41.16]Talk to myself for hours
[00:45.29]Say things you don't understand
[00:49.58]I can take myself dancing
[00:53.30]And I can hold my own hand
[00:56.49]Yeah, I can love me better than you can
[01:01.46]Can love me better, I can love me better, baby
[01:05.64]Can love me better, I can love me better, baby
[01:08.79]Paint my nails cherry red
[01:12.79]Match the roses that you left
[01:16.83]No remorse, no regret
[01:21.00]I forgive every word you said
[01:24.96]Ooh, I didn't wanna leave you, baby, I didn't wanna fight
[01:29.49]Started to cry, but then remembered I
[01:34.37]I can buy myself flowers
[01:38.49]Write my name in the sand
[01:42.14]Talk to myself for hours, yeah
[01:46.20]Say things you don't understand
[01:50.41]I can take myself dancing, yeah
[01:54.69]I can hold my own hand
[01:57.51]Yeah, I can love me better than you can
[02:02.52]Can love me better, I can love me better, baby
[02:06.70]Can love me better, I can love me better, baby
[02:10.64]Can love me better, I can love me better, baby
[02:14.66]Can love me better, I- (ooh, I)
[02:18.30]I didn't wanna leave you, I didn't wanna fight
[02:22.22]Started to cry, but then remembered I
[02:27.22]I can buy myself flowers (uh-huh)
[02:31.25]Write my name in the sand
[02:35.02]Talk to myself for hours (yeah)
[02:39.16]Say things you don't understand (you never will)
[02:43.30]I can take myself dancing, yeah
[02:47.49]I can hold my own hand
[02:50.45]Yeah, I can love me better than
[02:54.58]Yeah, I can love me better than you can
[02:59.59]Can love me better, I can love me better, baby (oh, oh)
[03:03.55]Can love me better, I can love me better, baby (than you can)
[03:07.64]Can love me better, I can love me better, baby
[03:11.74]Can love me better, I-
[03:13.28]`,
  },
  {
    id: 'track-23',
    title: 'Good Luck, Babe!',
    artist: 'Chappell Roan',
    album: 'Good Luck, Babe! - Single',
    duration: 218,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/29/a7/c4/29a7c478-351d-25eb-a116-3e68118cdab8/24UMGIM31246.rgb.jpg/600x600bb.jpg',
    youtubeId: '1B8C_pW3LqU',
    audioUrl: 'https://aac.saavncdn.com/102/1b1e523113c14c2078dc7e58a607c9f1_320.mp4',
    genre: 'Pop',
    bpm: 117,
    year: 2024,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:12.67]It's fine, it's cool
[00:16.02]You can say that we are nothin', but you know the truth
[00:20.33]And guess I'm the fool
[00:24.44]With her arms out like an angel through the car sunroof
[00:29.66]I don't wanna call it off, but you don't wanna call it love
[00:33.67]You only wanna be the one that I call "Baby"
[00:37.09]You can kiss a hundred boys in bars
[00:41.18]Shoot another shot, try to stop the feeling
[00:45.22]You can say it's just the way you are
[00:49.32]Make a new excuse, another stupid reason
[00:53.38]Good luck, babe! (Well, good luck!)
[00:55.28]Well, good luck, babe! (Well, good luck!)
[00:57.40]You'd have to stop the world just to stop the feeling
[01:01.60]Good luck, babe! (Well, good luck!)
[01:03.56]Well, good luck, babe! (Well, good luck!)
[01:05.83]You'd have to stop the world just to stop the feeling
[01:10.16]I'm cliché, who cares?
[01:13.82]It's a sexually explicit kind of love affair
[01:17.85]And I cry, it's not fair
[01:21.95]I just need a little lovin', I just need a little air
[01:27.28]I think I'm gonna call it off even if you call it love
[01:31.47]I just wanna love someone who calls me "Baby"
[01:34.76]You can kiss a hundred boys in bars
[01:38.87]Shoot another shot, try to stop the feeling
[01:43.06]You can say it's just the way you are
[01:47.02]Make a new excuse, another stupid reason
[01:50.81]Good luck, babe! (Well, good luck!)
[01:52.85]Well, good luck, babe! (Well, good luck!)
[01:55.14]You'd have to stop the world just to stop the feeling
[01:59.28]Good luck, babe! (Well, good luck!)
[02:01.05]Well, good luck, babe! (Well, good luck!)
[02:03.39]You'd have to stop the world just to stop the feeling
[02:08.42]Ooh, yeah
[02:14.88]Ooh
[02:16.33]And when you wake up next to him in the middle of the night
[02:19.88]With your head in your hands, you're nothing more than his wife
[02:23.75]And when you think about me all of those years ago
[02:27.93]You're standing face-to-face with "I told you so"
[02:31.97]You know I hate to say it, "I told you so"
[02:36.07]You know I hate to say, but I told you so
[02:40.65]You can kiss a hundred boys in bars
[02:44.66]Shoot another shot, try to stop the feeling (well, I told you so)
[02:48.66]You can say it's just the way you are
[02:52.95]Make a new excuse, another stupid reason
[02:56.76]Good luck, babe! (Well, good luck!)
[02:58.52]Well, good luck, babe! (Well, good luck!)
[03:00.89]You'd have to stop the world just to stop the feeling
[03:04.73]Good luck, babe! (Well, good luck!)
[03:06.85]Well, good luck, babe! (Well, good luck!)
[03:09.14]You'd have to stop the world just to stop the feeling
[03:13.28]You'd have to stop the world just to stop the feeling
[03:17.63]You'd have to stop the world just to stop the feeling
[03:22.72]You'd have to stop the world just to stop the feeling
[03:26.74]`,
  },
  {
    id: 'track-24',
    title: 'As It Was',
    artist: 'Harry Styles',
    album: "Harry's House",
    duration: 167,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/2a/19/fb/2a19fb85-2f70-9e44-f2a9-82abe679b88e/886449990061.jpg/600x600bb.jpg',
    youtubeId: 'H5v3kku4y6Q',
    audioUrl: 'https://aac.saavncdn.com/061/3cd80564e24ad83245334f8a0e7fb126_320.mp4',
    genre: 'Indie Pop',
    bpm: 174,
    year: 2022,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.79]Come on, Harry, we wanna say goodnight to you
[00:05.00]
[00:14.05]Holdin' me back
[00:16.18]Gravity's holdin' me back
[00:18.79]I want you to hold out the palm of your hand
[00:21.95]Why don't we leave it at that?
[00:25.24]Nothin' to say
[00:27.84]When everything gets in the way
[00:29.74]Seems you cannot be replaced
[00:32.74]And I'm the one who will stay, oh-oh-oh
[00:37.48]In this world, it's just us
[00:44.04]You know it's not the same as it was
[00:48.91]In this world, it's just us
[00:54.97]You know it's not the same as it was
[01:00.02]As it was, as it was
[01:06.12]You know it's not the same
[01:09.34]Answer the phone
[01:11.16]"Harry, you're no good alone
[01:14.88]Why are you sitting at home on the floor?
[01:17.29]What kind of pills are you on?"
[01:19.98]Ringin' the bell
[01:22.62]And nobody's comin' to help
[01:25.22]Your daddy lives by himself
[01:27.98]He just wants to know that you're well, oh-oh-oh
[01:32.78]In this world, it's just us
[01:39.30]You know it's not the same as it was
[01:43.70]In this world, it's just us
[01:50.66]You know it's not the same as it was
[01:55.23]As it was, as it was
[02:01.36]You know it's not the same
[02:04.52]Go home, get ahead, light-speed internet
[02:07.65]I don't wanna talk about the way that it was
[02:10.46]Leave America, two kids follow her
[02:13.68]I don't wanna talk about who's doin' it first
[02:18.17]Hey
[02:21.17]
[02:23.56]As it was
[02:26.27]You know it's not the same as it was
[02:31.46]As it was, as it was
[02:35.02]`,
  },
  {
    id: 'track-25',
    title: 'Stay',
    artist: 'The Kid LAROI, Justin Bieber',
    album: 'F*CK LOVE 3: OVERKILL',
    duration: 141,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a8/3a/22/a83a22f7-af18-7ef6-a7de-74816c532a44/886449475421.jpg/600x600bb.jpg',
    youtubeId: 'kTJczUoc26U',
    audioUrl: 'https://aac.saavncdn.com/895/9a3f48fb98e9dd0b201f6cacfb554408_320.mp4',
    genre: 'Pop',
    bpm: 170,
    year: 2021,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:11.61]I do the same thing I told you that I never would
[00:14.77]I told you I'd change, even when I knew I never could
[00:17.33]I know that I can't find nobody else as good as you
[00:20.23]I need you to stay, need you to stay, hey (oh)
[00:23.73]I get drunk, wake up, I'm wasted still
[00:26.28]I realize the time that I wasted here
[00:29.15]I feel like you can't feel the way I feel
[00:31.79]Oh, I'll be f- up if you can't be right here
[00:34.24]Oh, ooh-woah (oh, ooh-woah, ooh-woah)
[00:37.29]Oh, ooh-woah (oh, ooh-woah, ooh-woah)
[00:40.07]Oh, ooh-woah (Oh, ooh-woah, ooh-woah)
[00:42.78]Oh, I'll be f- up if you can't be right here
[00:45.68]I do the same thing I told you that I never would
[00:48.50]I told you I'd change, even when I knew I never could
[00:51.23]I know that I can't find nobody else as good as you
[00:53.87]I need you to stay, need you to stay, hey
[00:57.06]I do the same thing I told you that I never would
[00:59.76]I told you I'd change, even when I knew I never could
[01:02.41]I know that I can't find nobody else as good as you
[01:05.25]I need you to stay, need you to stay, hey
[01:08.72]When I'm away from you, I miss your touch (ooh)
[01:11.07]You're the reason I believe in love
[01:14.01]It's been difficult for me to trust (ooh)
[01:17.15]And I'm afraid that I'ma f- it up
[01:19.78]Ain't no way that I can leave you stranded
[01:22.03]'Cause you ain't ever left me empty-handed
[01:25.29]And you know that I know that I can't live without you
[01:28.95]So, baby, stay
[01:30.96]Oh, ooh-woah (oh, ooh-woah, ooh-woah)
[01:33.71]Oh, ooh-woah (oh, ooh-woah, ooh-woah)
[01:36.38]Oh, ooh-woah (oh, ooh-woah, ooh-woah)
[01:39.07]I'll be f- up if you can't be right here
[01:41.99]I do the same thing I told you that I never would
[01:44.81]I told you I'd change, even when I knew I never could
[01:47.60]I know that I can't find nobody else as good as you
[01:50.42]I need you to stay, need you to stay, hey
[01:53.59]I do the same thing I told you that I never would
[01:56.06]I told you I'd change, even when I knew I never could
[01:59.02]I know that I can't find nobody else as good as you
[02:01.53]I need you to stay, need you to stay, hey
[02:05.37]
[02:09.96]Woah-oh
[02:13.10]I need you to stay, need you to stay, hey
[02:15.10]`,
  },
  {
    id: 'track-26',
    title: 'Bad Guy',
    artist: 'Billie Eilish',
    album: 'WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?',
    duration: 194,
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/1a/37/d1/1a37d1b1-8508-54f2-f541-bf4e437dda76/19UMGIM05028.rgb.jpg/600x600bb.jpg',
    youtubeId: 'DyDfgMOUjCI',
    audioUrl: 'https://aac.saavncdn.com/640/e310d23789c6bf1c70b8499610faf467_320.mp4',
    genre: 'Electropop',
    bpm: 135,
    year: 2019,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:27.93]White shirt now red, my bloody nose
[00:31.70]Sleepin', you're on your tippy toes
[00:35.13]Creepin' around like no one knows
[00:38.80]Think you're so criminal
[00:42.22]Bruises on both my knees for you
[00:45.83]Don't say thank you or please
[00:48.84]I do what I want when I'm wanting to
[00:52.94]My soul, so cynical
[00:56.01]So you're a tough guy
[00:57.56]Like it really rough guy
[00:59.38]Just can't get enough guy
[01:00.96]Chest always so puffed guy
[01:03.39]I'm that bad type
[01:04.78]Make your mama sad type
[01:06.35]Make your girlfriend mad tight
[01:08.18]Might seduce your dad type
[01:10.34]I'm the bad guy
[01:13.52]Duh
[01:15.94]
[01:21.02]I'm the bad guy
[01:28.68]I like it when you take control
[01:32.27]Even if you know that you don't
[01:35.74]Own me, I'll let you play the role
[01:39.36]I'll be your animal
[01:42.85]My mommy likes to sing along with me
[01:47.34]But she won't sing this song
[01:50.00]If she reads all the lyrics
[01:53.16]She'll pity the men I know
[01:56.51]So you're a tough guy
[01:58.07]Like it really rough guy
[01:59.83]Just can't get enough guy
[02:01.58]Chest always so puffed guy
[02:03.71]I'm that bad type
[02:05.24]Make your mama sad type
[02:06.92]Make your girlfriend mad tight
[02:08.62]Might seduce your dad type
[02:10.97]I'm the bad guy
[02:14.26]Duh
[02:16.78]
[02:21.16]I'm the bad guy
[02:25.05]
[02:28.51]Duh
[02:30.74]
[02:34.67]I'm only good at bein' bad, bad
[02:43.53]
[02:53.32]I like when you get mad
[02:57.49]I guess I'm pretty glad that you're alone
[03:01.43]You said she's scared of me?
[03:03.62]I mean, I don't see what she sees
[03:06.17]But maybe it's 'cause I'm wearing your cologne
[03:11.49]I'm a bad guy
[03:14.56]
[03:19.00]I'm-I'm a bad guy
[03:21.91]Bad guy, bad guy
[03:24.02]I'm a bad-
[03:24.40]`,
  },
  {
    id: 'track-27',
    title: 'Kodom',
    artist: 'Blue Jeans',
    album: 'Bondhu',
    duration: 247,
    coverUrl: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c373480c9e1fe23226c6920c',
    youtubeId: 'G8SKzENt8Is',
    spotifyId: '2Dsmn1xssJpbEM4LeRJbhI',
    audioUrl: undefined,
    genre: 'Bangla Rock',
    bpm: 122,
    year: 2015,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:00.50] Kodom (কদম) — Blue Jeans
[00:20.34] তবু এভাবে সময় আমার কেটে যাবে তোমাকে ভেবে
[00:29.30] তোমায় নিয়ে স্বপ্নগুলো ভোর হলে যায় যে ভেঙে
[00:40.70] আকাশ মেঘে বৃষ্টি হয়ে স্বপ্নগুলো দেয় ভিজিয়ে
[00:49.81] তুমিও কি আমার সাথে ভিজবে পথে হাত জড়িয়ে?
[01:00.22] এক গুচ্ছ কদম হাতে ভিজতে চাই তোমার সাথে
[01:09.33] এক গুচ্ছ কদম হাতে ভিজতে চাই তোমার সাথে
[01:47.29] দেখি তোমাকে আছো দাঁড়িয়ে আনমনে নীল শাড়িতে
[01:56.28] হাজার ভিড়ে সব ছাড়িয়ে শুধু তুমি আমার চোখে
[02:07.77] পথের ধারে তোমার আশায় ভালোবাসার ধূসর আলোতে
[02:16.96] আছি দাঁড়িয়ে স্বপ্ন নিয়ে তোমার আকাশে সুর ঝরাতে
[02:27.10] এক গুচ্ছ কদম হাতে ভিজতে চাই তোমার সাথে
[02:36.13] এক গুচ্ছ কদম হাতে ভিজতে চাই তোমার সাথে
[03:03.84] এক গুচ্ছ কদম হাতে ভিজতে চাই তোমার সাথে
[03:12.96] এক গুচ্ছ কদম হাতে ভিজতে চাই তোমার সাথে
[03:24.29] এক গুচ্ছ কদম হাতে ভিজতে চাই তোমার সাথে
[03:33.38] এক গুচ্ছ কদম হাতে ভিজতে চাই তোমার সাথে
[03:42.30] Roadside food আর বৃষ্টি, নীল শাড়িতে লাগছে মিষ্টি
[03:51.69] এক গুচ্ছ কদম হাতে ভিজতে চাই তোমার সাথে
[04:00.56] এক গুচ্ছ কদম হাতে...`,
  },
  {
    id: 'track-28',
    title: 'Avash',
    artist: 'Avash',
    album: 'Avash',
    duration: 254,
    coverUrl: 'https://c.saavncdn.com/362/Avash-Bengali-2019-20201006071853-500x500.jpg',
    youtubeId: 'U10nBuERNIA',
    audioUrl: 'https://aac.saavncdn.com/362/95a93b7adcb39de43fdb87278acc2525_320.mp4',
    genre: 'Bangla Rock',
    bpm: 115,
    year: 2019,
    bitrate: '24-bit / 96kHz FLAC',
    isLossless: true,
    lyrics: `[00:22.26] কত প্রশ্নের বনে হারিয়ে জড়িয়ে, বোঝে না তবু এ মন
[00:27.96] শান্ত নিবিড় পথে হেঁটে কাটে সারাদিন সারাক্ষণ
[00:33.21] শূন্যের পরে খুঁজেছি তোমায়, অসীমের পথে তুমি
[00:38.84] হও বলে সবে প্রাণ দিয়েছিল, সবে অনুগামী
[00:44.12] তুমি আভাস হয়ে আশা, হতাশা মুখের হাসি
[00:51.67] কত আদরে ভালোবেসেছি তোমার ঐ মিষ্টি হাসি
[00:57.01] তোমাকেই আজ বেঁধে নিয়েছি আমার হৃদয় মাঝে
[01:02.65] পথে যেতে হায় সে ভালোবাসায় দুরু দুরু বুকটা কেঁপে যায়
[01:08.28] ছুঁয়ে দিলে মন আজও আজীবন, হৃদয় সঁপেছি তোমায়
[01:13.49] 
[01:57.73] তুমি আরাধনে মোর সাধনা
[02:00.39] শত সূক্ষ্ম দুস্থ কামনা
[02:02.95] কত জল ছল, কত কোলাহল
[02:05.86] তুমি শান্ত আবেশে যাতনা
[02:09.01] থেমে থাক আজ কথা সব
[02:11.38] যত হাহাকার, আশা, কলরব
[02:14.17] পড়ে রবে সব যত সদ্ভাব
[02:16.69] প্রাণ সংহার গেছে হারিয়ে
[02:22.21] দু'হাত তুলে ধরি বাড়িয়ে
[02:27.50] আমি সৃষ্টি, তাই স্রষ্টায় ভালোবাসি
[02:33.38] 
[02:55.32] যুগে যুগে জড় জীব সবে পড়ে রবে নিবিড় অবেলায়
[03:00.49] ধুলি ধূসর পদচিহ্ন আঁকা মরুর বালুকায়
[03:05.46] এখানে পড়ে আছে কত শত প্রাণ
[03:09.42] জীবনের গান গেছে হারিয়ে
[03:12.33] একা দাঁড়িয়ে অপেক্ষায়
[03:16.65] অস্তিত্বের মিছিলে, খোলা দেয়ালের ওপারে
[03:22.50] রক্ত-প্লাবনে তোমার ক্ষীণ হাসি
[03:27.21] কত আদরে ভালোবেসেছি তোমার ঐ মিষ্টি হাসি
[03:32.54] তোমাকেই আজ বেঁধে নিয়েছি আমার হৃদয় মাঝে
[03:38.10] পথে যেতে হায় সে ভালোবাসায় দুরু দুরু বুকটা কেঁপে যায়
[03:43.54] ছুঁয়ে দিলে মন আজও আজীবন, হৃদয় সঁপেছি তোমায়
[03:49.02] কত আদরে ভালোবেসেছি তোমার ঐ মিষ্টি হাসি
[03:54.57] তোমাকেই আজ বেঁধে নিয়েছি আমার হৃদয় মাঝে
[03:59.91] পথে যেতে হায় সে ভালোবাসায় দুরু দুরু বুকটা কেঁপে যায়
[04:05.33] ছুঁয়ে দিলে মন আজও আজীবন, হৃদয় সঁপেছি তোমায়
[04:10.83] কত আদরে-`,
  },
];

export const CURATED_PLAYLISTS: Playlist[] = [
  {
    id: 'playlist-today-top-hits',
    name: "Today's Top Hits",
    description: 'The biggest songs in the world right now. Cover: Lady Gaga & Bruno Mars.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/11/ae/f2/11aef294-f57c-bab9-c9fc-529162984e62/24UMGIM85348.rgb.jpg/600x600bb.jpg',
    tracks: [
      CURATED_TRACKS[3],
      CURATED_TRACKS[4],
      CURATED_TRACKS[5],
      CURATED_TRACKS[0],
      CURATED_TRACKS[1],
      CURATED_TRACKS[6],
      CURATED_TRACKS[15],
    ],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#1ed760',
  },
  {
    id: 'playlist-top-50-global',
    name: 'Top 50 - Global',
    description: 'Your daily update of the most played tracks right now - Global. Cover: ROSÉ & Bruno Mars.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/2d/1a/7d/2d1a7d91-587e-0ceb-d434-327bd66d9e86/075679628312.jpg/600x600bb.jpg',
    tracks: [
      CURATED_TRACKS[18],
      CURATED_TRACKS[0],
      CURATED_TRACKS[1],
      CURATED_TRACKS[3],
      CURATED_TRACKS[4],
      CURATED_TRACKS[5],
      CURATED_TRACKS[6],
      CURATED_TRACKS[8],
    ],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#1ed760',
  },
  {
    id: 'playlist-rapcaviar',
    name: 'RapCaviar',
    description: 'New music from Kendrick Lamar, Travis Scott, and hip-hop heavyweights. Cover: Kendrick Lamar.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/31/3a/3f/313a3fbc-bb8f-80c7-b5a2-e226869a38cd/24UMGIM51924.rgb.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[8], CURATED_TRACKS[9], CURATED_TRACKS[0], CURATED_TRACKS[1]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#d97706',
  },
  {
    id: 'playlist-mint',
    name: 'mint',
    description: "The world's biggest dance & electronic tracks. Featuring Calvin Harris, Daft Punk & M83.",
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/91/2a/7b/912a7bdb-c2f6-b887-9392-49728fece0df/886447044360.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[7], CURATED_TRACKS[2], CURATED_TRACKS[0], CURATED_TRACKS[16]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#00d26a',
  },
  {
    id: 'playlist-rock-classics',
    name: 'Rock Classics',
    description: 'Rock legends & timeless anthems that define generations. Cover: Queen & Freddie Mercury.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8b/0a/ea/8b0aea60-6f4a-195b-5958-cdf459c2333b/602527644271.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[10], CURATED_TRACKS[27], CURATED_TRACKS[2], CURATED_TRACKS[1]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#e11d48',
  },
  {
    id: 'playlist-viva-latino',
    name: 'Viva Latino',
    description: 'Today’s top Latin hits, reggaeton, and urbano essentials. Cover: Bad Bunny.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e7/7d/47/e77d4736-b0d4-e2ee-5f81-fe8407f69eb8/1801.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[13], CURATED_TRACKS[6], CURATED_TRACKS[3]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#e8115b',
  },
  {
    id: 'playlist-all-out-2000s',
    name: 'All Out 2000s',
    description: 'The biggest hits of the decade. Nostalgia at max volume. Cover: Linkin Park.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/13/44/05/134405bd-9e27-a678-8953-b5f724201f95/093624948988.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[10], CURATED_TRACKS[7], CURATED_TRACKS[2], CURATED_TRACKS[0]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#4c1d95',
  },
  {
    id: 'playlist-all-out-80s',
    name: 'All Out 80s',
    description: 'The definitive synthpop, new wave, and rock sound of the 1980s. Cover: Michael Jackson.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/32/4f/fd/324ffda2-9e51-8f6a-0c2d-c6fd2b41ac55/074643811224.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[1], CURATED_TRACKS[2], CURATED_TRACKS[10]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#c026d3',
  },
  {
    id: 'playlist-beast-mode',
    name: 'Beast Mode',
    description: 'Get your beast mode on with high energy motivation beats. Cover: Travis Scott.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/7d/4f/94/7d4f9468-56e1-3a2d-7186-c8088170ef58/196871341899.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[8], CURATED_TRACKS[9], CURATED_TRACKS[0], CURATED_TRACKS[7]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#ea580c',
  },
  {
    id: 'playlist-sing-in-car',
    name: 'Songs to Sing in the Car',
    description: 'Sing along and enjoy the open road with timeless vocal anthems. Cover: Dua Lipa.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/6c/11/d6/6c11d681-aa3a-d59e-4c2e-f77e181026ab/190295092665.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[3], CURATED_TRACKS[4], CURATED_TRACKS[6], CURATED_TRACKS[10]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#f59e0b',
  },
  {
    id: 'playlist-deep-focus',
    name: 'Deep Focus',
    description: 'Keep calm and focus with ambient electronic, study beats, and calm piano. Cover: M83.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/73/c6/ed/73c6edb3-924c-27f0-28f8-1470906d6780/cover.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[12], CURATED_TRACKS[11], CURATED_TRACKS[17], CURATED_TRACKS[2]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#0d9488',
  },
  {
    id: 'playlist-peaceful-piano',
    name: 'Peaceful Piano',
    description: 'Relax and indulge with beautiful classical piano pieces by Debussy & Einaudi.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/17/94/2a/17942a74-8361-6b44-06fc-a763b889f69c/23UMGIM66913.rgb.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[11], CURATED_TRACKS[17], CURATED_TRACKS[12]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#0284c7',
  },
  {
    id: 'playlist-lofi-beats',
    name: 'Lo-Fi Beats',
    description: 'The chillest instrumentals to study, relax, or sleep to.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/d8/ac/68/d8ac6878-56c1-c1d8-44c5-839eccddd7a8/7316480199404.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[12], CURATED_TRACKS[16], CURATED_TRACKS[11]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#6366f1',
  },
  {
    id: 'playlist-kpop-on',
    name: 'K-Pop ON! (온)',
    description: 'The hottest tracks in K-Pop right now. From Jung Kook to worldwide chart-toppers. Cover: Jung Kook.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/f2/54/08/f254081d-c7e2-6cd6-f7c5-dedb56fd95bd/196922710582_Cover.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[15], CURATED_TRACKS[18], CURATED_TRACKS[6], CURATED_TRACKS[5]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#ec4899',
  },
  {
    id: 'playlist-bollywood-butter',
    name: 'Bollywood Butter',
    description: 'The finest Bollywood blockbusters, love songs & soulful melodies. Cover: Arijit Singh.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/26/6f/30/266f30f6-9502-24d9-60c7-eaae6b835058/196589413611.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[14], CURATED_TRACKS[13]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#f97316',
  },
  {
    id: 'playlist-afrobeats-hits',
    name: 'Afrobeats Hits',
    description: 'The definitive sound coming out of Africa. Rema, Burna Boy, and global grooves. Cover: Rema.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b2/b4/7c/b2b47cf9-d8e2-53f6-5c62-c974d665c95b/22UMGIM08994.rgb.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[13], CURATED_TRACKS[6], CURATED_TRACKS[3]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#10b981',
  },
  {
    id: 'playlist-mood-booster',
    name: 'Mood Booster',
    description: "Get happy with today's dose of feel-good music and infectious vibes. Cover: Sabrina Carpenter.",
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/57/e8/7b/57e87ba0-5057-9bb9-c247-ce7dbe426e89/24UMGIM55213.rgb.jpg/600x600bb.jpg',
    tracks: [CURATED_TRACKS[5], CURATED_TRACKS[6], CURATED_TRACKS[3], CURATED_TRACKS[1]],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#f59e0b',
  },
  {
    id: 'playlist-late-night-drive',
    name: 'Night Rider',
    description: 'Atmospheric synthwave, dark R&B, and electronic beats for late night drives. Cover: The Weeknd.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/61/e7/3f/61e73f94-018d-5f50-50ec-8521952bc72e/20UM1IM11629.rgb.jpg/600x600bb.jpg',
    tracks: [
      CURATED_TRACKS[0],
      CURATED_TRACKS[1],
      CURATED_TRACKS[2],
      CURATED_TRACKS[16],
      CURATED_TRACKS[7],
      CURATED_TRACKS[12],
    ],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#7c3aed',
  },
  {
    id: 'playlist-audiophile-lossless',
    name: 'Audiophile Reference',
    description: 'High-dynamic-range master recordings selected for studio headphones and DACs. Cover: Daft Punk.',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e8/43/5f/e8435ffa-b6b9-b171-40ab-4ff3959ab661/886443919266.jpg/600x600bb.jpg',
    tracks: [
      CURATED_TRACKS[7],
      CURATED_TRACKS[10],
      CURATED_TRACKS[11],
      CURATED_TRACKS[2],
      CURATED_TRACKS[0],
      CURATED_TRACKS[17],
    ],
    author: 'Spootify',
    isCurated: true,
    accentColor: '#0284c7',
  },
  // Every World Artist Official Playlist featuring their portrait picture on their playlist logo
  ...WORLD_ARTIST_PLAYLISTS,
];

export const POPULAR_ARTISTS = [
  {
    name: 'The Weeknd',
    query: 'The Weeknd',
    imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/2b/b9/fe/2bb9fef5-d7f3-8345-25a9-db0e79fde4e4/20UMGIM11048.rgb.jpg/600x600bb.jpg',
  },
  {
    name: 'Daft Punk',
    query: 'Daft Punk',
    imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e8/43/5f/e8435ffa-b6b9-b171-40ab-4ff3959ab661/886443919266.jpg/600x600bb.jpg',
  },
  {
    name: 'Billie Eilish',
    query: 'Billie Eilish',
    imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/92/9f/69/929f69f1-9977-3a44-d674-11f70c852d1b/24UMGIM36186.rgb.jpg/600x600bb.jpg',
  },
  {
    name: 'Kendrick Lamar',
    query: 'Kendrick Lamar',
    imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/ab/16/ef/ab16efe9-e7f1-66ec-021c-5592a23f0f9e/17UMGIM88793.rgb.jpg/600x600bb.jpg',
  },
  {
    name: 'Arijit Singh',
    query: 'Arijit Singh',
    imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bb/23/ee/bb23eeed-0c35-4f1d-2b11-485622777ae4/8902894353007_cover.jpg/600x600bb.jpg',
  },
  {
    name: 'Dua Lipa',
    query: 'Dua Lipa',
    imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/6c/11/d6/6c11d681-aa3a-d59e-4c2e-f77e181026ab/190295092665.jpg/600x600bb.jpg',
  },
];

export const GENRES_LIST = [
  { id: 'pop', name: 'Pop', query: 'top pop hits 2025', bg: '#e13300', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/57/e8/7b/57e87ba0-5057-9bb9-c247-ce7dbe426e89/24UMGIM55213.rgb.jpg/600x600bb.jpg' },
  { id: 'hip-hop', name: 'Hip-Hop', query: 'hip hop rap hits', bg: '#bc5900', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/31/3a/3f/313a3fbc-bb8f-80c7-b5a2-e226869a38cd/24UMGIM51924.rgb.jpg/600x600bb.jpg' },
  { id: 'rnb', name: 'R&B', query: 'r&b soul hits', bg: '#dc148c', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e2/61/f8/e261f8c1-73db-9a7a-c89e-1068f19970e0/16UMGIM67863.rgb.jpg/600x600bb.jpg' },
  { id: 'synthwave', name: 'Synthwave', query: 'synthwave retrowave', bg: '#8400e7', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/cb/7b/a9/cb7ba903-b5f1-cc21-90db-7a81b7aa0997/724596951057.jpg/600x600bb.jpg' },
  { id: 'bollywood', name: 'Desi & Bollywood', query: 'bollywood hindi hits arijit singh', bg: '#1e3264', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/26/6f/30/266f30f6-9502-24d9-60c7-eaae6b835058/196589413611.jpg/600x600bb.jpg' },
  { id: 'kpop', name: 'K-Pop', query: 'kpop hits bts jungkook blackpink', bg: '#148a08', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/f2/54/08/f254081d-c7e2-6cd6-f7c5-dedb56fd95bd/196922710582_Cover.jpg/600x600bb.jpg' },
  { id: 'rock', name: 'Rock Classics', query: 'classic rock queen linkin park nirvana', bg: '#e91429', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8b/0a/ea/8b0aea60-6f4a-195b-5958-cdf459c2333b/602527644271.jpg/600x600bb.jpg' },
  { id: 'lofi', name: 'Lo-Fi & Chill', query: 'lofi hip hop chill beats', bg: '#0d73ec', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/d8/ac/68/d8ac6878-56c1-c1d8-44c5-839eccddd7a8/7316480199404.jpg/600x600bb.jpg' },
  { id: 'afrobeats', name: 'Afrobeats', query: 'afrobeats burna boy rema tems', bg: '#b02897', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b2/b4/7c/b2b47cf9-d8e2-53f6-5c62-c974d665c95b/22UMGIM08994.rgb.jpg/600x600bb.jpg' },
  { id: 'electronic', name: 'Dance & EDM', query: 'electronic dance music daft punk calvin harris', bg: '#477d95', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/91/2a/7b/912a7bdb-c2f6-b887-9392-49728fece0df/886447044360.jpg/600x600bb.jpg' },
  { id: 'classical', name: 'Classical & Piano', query: 'classical piano debussy chopin ludovico', bg: '#7d4b32', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/17/94/2a/17942a74-8361-6b44-06fc-a763b889f69c/23UMGIM66913.rgb.jpg/600x600bb.jpg' },
  { id: 'latin', name: 'Latin', query: 'latin hits bad bunny peso pluma', bg: '#e8115b', cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e7/7d/47/e77d4736-b0d4-e2ee-5f81-fe8407f69eb8/1801.jpg/600x600bb.jpg' },
];

export const SAMPLE_FRIENDS_ACTIVITY = [
  {
    id: 'friend-1',
    name: 'Sarah Connor',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    trackTitle: 'Midnight City',
    artist: 'M83',
    playlistName: 'Night Rider',
    timeAgo: '2m',
    device: 'iPhone',
  },
  {
    id: 'friend-2',
    name: 'Marcus Vance',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    trackTitle: 'Starboy',
    artist: 'The Weeknd',
    playlistName: "Today's Top Hits",
    timeAgo: 'Now',
    device: 'MacBook Pro',
  },
  {
    id: 'friend-3',
    name: 'Elena Rostova',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    trackTitle: 'Clair de Lune, L. 75',
    artist: 'Claude Debussy',
    playlistName: 'Audiophile Reference',
    timeAgo: '12m',
    device: 'Nest Audio',
  },
];
