import { Playlist, Track } from '../types/music';

export interface WorldArtistSong {
  id: string;
  audioUrl?: string;
  youtubeId?: string;
  title: string;
  album: string;
  duration: number; // in seconds
  coverUrl: string;
  year?: string;
  explicit?: boolean;
}

export interface WorldArtist {
  id: string;
  name: string;
  query: string;
  region: string;
  country: string;
  monthlyListeners: string;
  imageUrl: string;
  bannerUrl: string;
  bio: string;
  topHit: string;
  songs: WorldArtistSong[];
}

export const WORLD_REGIONS = [
  { id: 'all', label: 'All Artists Around the World' },
  { id: 'bangla', label: 'Bangla & South Asian' },
  { id: 'bollywood', label: 'Bollywood & Desi' },
  { id: 'pop', label: 'Global Pop' },
  { id: 'hiphop', label: 'Hip-Hop & Rap' },
  { id: 'kpop', label: 'K-Pop' },
  { id: 'latin', label: 'Latin & Reggaeton' },
  { id: 'afrobeats', label: 'Afrobeats' },
  { id: 'rock', label: 'Rock & Metal' },
  { id: 'edm', label: 'Electronic & Dance' },
];

export const WORLD_ARTISTS: WorldArtist[] = [
  {
    "id": "anupam-roy",
    "name": "Anupam Roy",
    "query": "Anupam Roy",
    "region": "bangla",
    "country": "🇧🇩 / 🇮🇳 Bengal",
    "monthlyListeners": "3.8M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/a7/81/cb/a781cb19-1bf6-f76b-1ca9-3d80c424b458/840123914354.png/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop&q=80",
    "bio": "Celebrated Indian lyricist, music director, and playback singer known for timeless melancholic ballads and Bengali indie anthems.",
    "topHit": "Amake Amar Moto Thakte Dao",
    "songs": [
      {
        "id": "ar-1",
        "title": "Amake Amar Moto Thakte Dao",
        "album": "Autograph",
        "duration": 298,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/50/53/91/505391c7-53c2-2488-e97d-0003c47fe3d4/840123901446.png/600x600bb.jpg",
        "year": "2010",
        "audioUrl": "https://aac.saavncdn.com/541/79f6b20a51e330764e131ee5cad649be_320.mp4"
      },
      {
        "id": "ar-2",
        "title": "Boba Tunnel",
        "album": "Chotushkone",
        "duration": 254,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/93/34/39/93343931-7772-a418-63c5-ed8cda6f6548/8902894356305_cover.jpg/600x600bb.jpg",
        "year": "2014",
        "audioUrl": "https://aac.saavncdn.com/097/b6f9b99f80d3a76d96af9e469f9bf0b8_320.mp4"
      },
      {
        "id": "ar-3",
        "title": "Beche Thakar Gaan",
        "album": "Autograph",
        "duration": 312,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/50/53/91/505391c7-53c2-2488-e97d-0003c47fe3d4/840123901446.png/600x600bb.jpg",
        "year": "2010",
        "audioUrl": "https://aac.saavncdn.com/656/34e43dc645089c774d002af82d0a3547_320.mp4"
      },
      {
        "id": "ar-4",
        "title": "Boba Rajotto",
        "album": "Dwirukto",
        "duration": 280,
        "coverUrl": "https://c.saavncdn.com/606/Dawshom-Awbotaar-Bengali-2023-20231103204404-500x500.jpg",
        "year": "2013",
        "youtubeId": "5fKAPeIpU1w"
      },
      {
        "id": "ar-5",
        "title": "Tumi Jaake Bhalobasho",
        "album": "Praktan",
        "duration": 320,
        "coverUrl": "https://c.saavncdn.com/606/Dawshom-Awbotaar-Bengali-2023-20231103204404-500x500.jpg",
        "year": "2016",
        "youtubeId": "jRY4m2IR4f8"
      },
      {
        "id": "ar-6",
        "title": "Gobhire Jao",
        "album": "Baishe Srabon",
        "duration": 275,
        "coverUrl": "https://c.saavncdn.com/606/Dawshom-Awbotaar-Bengali-2023-20231103204404-500x500.jpg",
        "year": "2011",
        "audioUrl": "https://aac.saavncdn.com/618/2997f0b94c19aa515e82d84208e4ccf5_320.mp4"
      },
      {
        "id": "ar-7",
        "title": "Ekhon Onek Raat",
        "album": "Baishe Srabon",
        "duration": 260,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/49/74/66/49746607-fa14-00c5-eec8-dcdb0c0440d4/840123905024.png/600x600bb.jpg",
        "year": "2011",
        "audioUrl": "https://aac.saavncdn.com/907/ebca34c0925011a64af87e7fd4741322_320.mp4"
      },
      {
        "id": "ar-8",
        "title": "Phanka Frame",
        "album": "Dwirukto",
        "duration": 245,
        "coverUrl": "https://c.saavncdn.com/606/Dawshom-Awbotaar-Bengali-2023-20231103204404-500x500.jpg",
        "year": "2013",
        "audioUrl": "https://aac.saavncdn.com/197/1181f8ae8d0331df6e65beb35d93553f_320.mp4"
      },
      {
        "id": "ar-9",
        "title": "Kolkatar Rasogolla",
        "album": "Single",
        "duration": 230,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/f3/2b/b6/f32bb647-530b-3339-df71-5d5d91272cad/cover.jpg/600x600bb.jpg",
        "year": "2018",
        "youtubeId": "rbct3LnWyXY"
      },
      {
        "id": "ar-10",
        "title": "Bondhu Chol",
        "album": "Open Tee Bioscope",
        "duration": 285,
        "coverUrl": "https://c.saavncdn.com/606/Dawshom-Awbotaar-Bengali-2023-20231103204404-500x500.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/405/93a6c2e6f58a8af4343b362085820077_320.mp4"
      },
      {
        "id": "ar-11",
        "title": "Bari Phirey Esho",
        "album": "Autograph",
        "duration": 290,
        "coverUrl": "https://c.saavncdn.com/606/Dawshom-Awbotaar-Bengali-2023-20231103204404-500x500.jpg",
        "year": "2010",
        "youtubeId": "kaT8WNmQCgQ"
      },
      {
        "id": "ar-12",
        "title": "Abar Phirey Ele",
        "album": "Dwitiyo Purush",
        "duration": 270,
        "coverUrl": "https://c.saavncdn.com/197/Dwitiyo-Purush-Bengali-2013-20251216012803-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/197/0c4f09f1bf3bbc49c3444385e60d536c_320.mp4"
      }
    ]
  },
  {
    "id": "tahsan",
    "name": "Tahsan Khan",
    "query": "Tahsan",
    "region": "bangla",
    "country": "🇧🇩 Bangladesh",
    "monthlyListeners": "2.9M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80",
    "bio": "Bangladeshi music sensation, songwriter, and composer recognized for defining modern romantic soul in contemporary Bangla music.",
    "topHit": "Premtumi",
    "songs": [
      {
        "id": "th-1",
        "title": "Premtumi",
        "album": "Prematmi",
        "duration": 260,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg",
        "year": "2006",
        "youtubeId": "F9DstkJDyXw"
      },
      {
        "id": "th-2",
        "title": "Alo",
        "album": "Kothopokothon",
        "duration": 288,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/0a/6d/4c/0a6d4cbb-65a4-068b-c7e3-8e2bb8fe529f/cover.jpg/600x600bb.jpg",
        "year": "2004",
        "audioUrl": "https://api.audius.co/v1/tracks/mkmbA/stream?app_name=Spootify",
        "youtubeId": "QWIfFyVRK2U"
      },
      {
        "id": "th-3",
        "title": "Keu Na Januk",
        "album": "Single",
        "duration": 275,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/ff/c7/00/ffc7007a-101c-c073-6120-b893debf71fc/cover.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/181/b23cbf1ed684ca811895c4b45b09d1a5_320.mp4"
      },
      {
        "id": "th-4",
        "title": "Eri Majhe",
        "album": "Krittodasher Nirban",
        "duration": 304,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg",
        "year": "2005",
        "youtubeId": "_N1sqw2mCKM"
      },
      {
        "id": "th-5",
        "title": "Irsha",
        "album": "Kothopokothon",
        "duration": 310,
        "coverUrl": "https://c.saavncdn.com/576/Kothopokothon-Bengali-2004-20230228180855-500x500.jpg",
        "year": "2004",
        "audioUrl": "https://aac.saavncdn.com/576/2fa483ffc54b3d410bfd1ae056677ec7_320.mp4"
      },
      {
        "id": "th-6",
        "title": "Durey Tumi Hariye",
        "album": "Krittodasher Nirban",
        "duration": 290,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg",
        "year": "2005",
        "youtubeId": "4lDvmc6eEoI"
      },
      {
        "id": "th-7",
        "title": "Ghum",
        "album": "Single",
        "duration": 265,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg",
        "year": "2017",
        "youtubeId": "MAvWVqrikxI"
      },
      {
        "id": "th-8",
        "title": "Kotodur",
        "album": "Ichche Manush",
        "duration": 280,
        "coverUrl": "https://c.saavncdn.com/018/Uddessho-Nei-Bengali-2014-20230216222051-500x500.jpg",
        "year": "2008",
        "audioUrl": "https://aac.saavncdn.com/018/4b21c112e675f871e1c37bb4334b4d6f_320.mp4"
      },
      {
        "id": "th-9",
        "title": "Bhalobashar Mane",
        "album": "Single",
        "duration": 270,
        "coverUrl": "https://c.saavncdn.com/668/Trikonomiti-Zero-Degree-Bengali-2019-20230118151303-500x500.jpg",
        "year": "2018",
        "youtubeId": "oNqj3-jrBic"
      },
      {
        "id": "th-10",
        "title": "Mon Karigor",
        "album": "Single",
        "duration": 255,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg",
        "year": "2019",
        "youtubeId": "XQ6srk84pnQ"
      },
      {
        "id": "th-11",
        "title": "Protidan",
        "album": "Shresto",
        "duration": 295,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg",
        "year": "2012",
        "youtubeId": "6NfzXjxdkh8"
      },
      {
        "id": "th-12",
        "title": "Keno Michhe Smriti",
        "album": "Single",
        "duration": 278,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg",
        "year": "2020",
        "youtubeId": "Jh0K4qHXku0"
      }
    ]
  },
  {
    "id": "habib-wahid",
    "name": "Habib Wahid",
    "query": "Habib Wahid",
    "region": "bangla",
    "country": "🇧🇩 Bangladesh",
    "monthlyListeners": "3.1M monthly listeners",
    "imageUrl": "https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&auto=format&fit=crop&q=80",
    "bio": "Pioneering Bangladeshi music producer and singer who modernized folk fusion and introduced electronic textures to Bangla pop.",
    "topHit": "Din Gelo",
    "songs": [
      {
        "id": "hw-1",
        "title": "Din Gelo",
        "album": "Shono",
        "duration": 272,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/25/cf/6c/25cf6c00-e2cc-08e9-43cb-0d44622cbe2c/b45601ba-ba43-4a6f-b3ed-4176bb982d2a.jpg/600x600bb.jpg",
        "year": "2006",
        "youtubeId": "S7DxwCNw3y4"
      },
      {
        "id": "hw-2",
        "title": "Bhalobashbo",
        "album": "Krishno",
        "duration": 290,
        "coverUrl": "https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg",
        "year": "2003",
        "youtubeId": "mGN0V70bV9g"
      },
      {
        "id": "hw-3",
        "title": "Tomar Akash",
        "album": "Ahoban",
        "duration": 245,
        "coverUrl": "https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg",
        "year": "2011",
        "youtubeId": "NHj_IoIX208"
      },
      {
        "id": "hw-4",
        "title": "Jadu",
        "album": "Shono",
        "duration": 260,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e9/48/dd/e948dd4c-4e29-8a4e-64bc-730d6c331d08/f9f0bcbf-b632-4373-960d-354b3472546b.jpg/600x600bb.jpg",
        "year": "2006",
        "audioUrl": "https://aac.saavncdn.com/852/4cc3213cb330901ef18283affa392058_320.mp4"
      },
      {
        "id": "hw-5",
        "title": "Krishno",
        "album": "Krishno",
        "duration": 320,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/79/63/54/796354d0-a5b3-09d2-fb22-7ff84b073a9b/8909423481354.jpg/600x600bb.jpg",
        "year": "2003",
        "audioUrl": "https://aac.saavncdn.com/354/aff5fb988d282b02ac4b92bb33ab3d52_320.mp4"
      },
      {
        "id": "hw-6",
        "title": "Dosh Mash Dosh Din",
        "album": "Maya",
        "duration": 285,
        "coverUrl": "https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg",
        "year": "2004",
        "youtubeId": "7M6aHnHY09k"
      },
      {
        "id": "hw-7",
        "title": "Hridoyer Kotha",
        "album": "Hridoyer Kotha",
        "duration": 310,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/9a/6f/75/9a6f75a4-231b-55a5-07a6-2316738a36f9/cover.jpg/600x600bb.jpg",
        "year": "2006",
        "audioUrl": "https://aac.saavncdn.com/536/8d41ed87174c13f33f0af25dcf26f8cf_320.mp4"
      },
      {
        "id": "hw-8",
        "title": "Bhalobashbo Bashbore Bondhu",
        "album": "Hridoyer Kotha",
        "duration": 295,
        "coverUrl": "https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg",
        "year": "2006",
        "youtubeId": "S5gcMwh8ayI"
      },
      {
        "id": "hw-9",
        "title": "Shono",
        "album": "Shono",
        "duration": 268,
        "coverUrl": "https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg",
        "year": "2006",
        "youtubeId": "KRwsy48c72I"
      },
      {
        "id": "hw-10",
        "title": "Swapner Deshe",
        "album": "Ahoban",
        "duration": 250,
        "coverUrl": "https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg",
        "year": "2011",
        "youtubeId": "c8-4xlGHA-Q"
      },
      {
        "id": "hw-11",
        "title": "Ei Shomoy",
        "album": "Single",
        "duration": 240,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e9/48/dd/e948dd4c-4e29-8a4e-64bc-730d6c331d08/f9f0bcbf-b632-4373-960d-354b3472546b.jpg/600x600bb.jpg",
        "year": "2018",
        "youtubeId": "clOYeJQioTY"
      },
      {
        "id": "hw-12",
        "title": "Tor Namey",
        "album": "Single",
        "duration": 255,
        "coverUrl": "https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg",
        "year": "2021",
        "youtubeId": "QgshwQ98qnA"
      }
    ]
  },
  {
    "id": "arnob",
    "name": "Shayan Chowdhury Arnob",
    "query": "Arnob",
    "region": "bangla",
    "country": "🇧🇩 Bangladesh",
    "monthlyListeners": "2.5M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/77/ae/01/77ae0118-5748-21e9-f247-507786179a88/197187363902.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80",
    "bio": "Acoustic maestro and alternative folk innovator known for soul-stirring melodies and evocative songwriting.",
    "topHit": "Shey Je Boshe Ache",
    "songs": [
      {
        "id": "ar-s1",
        "title": "Shey Je Boshe Ache",
        "album": "Chaina Bhabish",
        "duration": 258,
        "coverUrl": "https://c.saavncdn.com/096/Shey-Je-Boshe-Ache-Bengali-2023-20241218200453-500x500.jpg",
        "year": "2005",
        "youtubeId": "nDMZA5yRM0U"
      },
      {
        "id": "ar-s2",
        "title": "Hok Kolorob",
        "album": "Hok Kolorob",
        "duration": 302,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2006",
        "audioUrl": "https://aac.saavncdn.com/223/ba6cd57ffb8dcf32abee7c7e1b9dbd52_320.mp4"
      },
      {
        "id": "ar-s3",
        "title": "Tomar Jonno",
        "album": "Doob",
        "duration": 284,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2008",
        "audioUrl": "https://aac.saavncdn.com/056/b5dd0feab1dde8c1c7a222a2826f6a20_320.mp4"
      },
      {
        "id": "ar-s4",
        "title": "Bhalobasha Tarpor",
        "album": "Chaina Bhabish",
        "duration": 290,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2005",
        "audioUrl": "https://aac.saavncdn.com/610/ce4f13b0db7e3b662b9bcf44c429e141_320.mp4"
      },
      {
        "id": "ar-s5",
        "title": "Cholo Shobai",
        "album": "Chaina Bhabish",
        "duration": 275,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2005",
        "youtubeId": "sMwKrxZKUSc"
      },
      {
        "id": "ar-s6",
        "title": "Nam Chhilo Na",
        "album": "Hok Kolorob",
        "duration": 315,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2006",
        "youtubeId": "OHLmh7fqcNA"
      },
      {
        "id": "ar-s7",
        "title": "Shona Diye Bandhano",
        "album": "Doob",
        "duration": 260,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2008",
        "youtubeId": "42b-U1xrmsI"
      },
      {
        "id": "ar-s8",
        "title": "Shopno Churi",
        "album": "Chaina Bhabish",
        "duration": 280,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2005",
        "youtubeId": "pNNS5aIwIwQ"
      },
      {
        "id": "ar-s9",
        "title": "Adhkhana Bhalo Chele",
        "album": "Doob",
        "duration": 295,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2008",
        "audioUrl": "https://aac.saavncdn.com/943/a740422faf309af2550ffe11fbcff967_320.mp4"
      },
      {
        "id": "ar-s10",
        "title": "Majhe Majhe Tobo",
        "album": "Arnob & Friends",
        "duration": 310,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2009",
        "youtubeId": "Uo-KSHBQYyM"
      },
      {
        "id": "ar-s11",
        "title": "Pother Gaan",
        "album": "Hok Kolorob",
        "duration": 265,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2006",
        "youtubeId": "FP5HbCVQqGE"
      },
      {
        "id": "ar-s12",
        "title": "Ami Shunechi Shedin",
        "album": "Chaina Bhabish",
        "duration": 290,
        "coverUrl": "https://c.saavncdn.com/965/Hei-Samalo-Bengali-2022-20221104064110-500x500.jpg",
        "year": "2005",
        "youtubeId": "IF9GJstin2g"
      }
    ]
  },
  {
    "id": "shironamhin",
    "name": "Shironamhin",
    "query": "Shironamhin",
    "region": "bangla",
    "country": "🇧🇩 Bangladesh",
    "monthlyListeners": "3.4M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/2d/8b/cb/2d8bcb0f-328f-97ce-715b-d92599cd0972/659783263531_cover.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop&q=80",
    "bio": "Legendary Bangladeshi rock band celebrated for poetic lyrics, cello harmonies, and iconic rock anthems.",
    "topHit": "Hashimukhe",
    "songs": [
      {
        "id": "sh-1",
        "title": "Hashimukhe",
        "album": "Jahaji",
        "duration": 260,
        "coverUrl": "https://c.saavncdn.com/017/Shironamhin-Rabindranath-Bengali-2023-20231214151608-500x500.jpg",
        "year": "2004",
        "youtubeId": "60M4NlUuSD0"
      },
      {
        "id": "sh-2",
        "title": "Abar Hashimukhe",
        "album": "Bondho Janala",
        "duration": 339,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/06/3f/6f/063f6f76-d741-07bb-0cb0-9915d31245d2/cover.jpg/600x600bb.jpg",
        "year": "2009",
        "audioUrl": "https://aac.saavncdn.com/129/c1beca28de4eca4f899b0defe2501e9e_320.mp4"
      },
      {
        "id": "sh-3",
        "title": "Pakhi",
        "album": "Ichche Ghuri",
        "duration": 295,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/de/55/22/de5522a3-32ce-53bb-399c-5cfb30b84612/cover.jpg/600x600bb.jpg",
        "year": "2006",
        "audioUrl": "https://aac.saavncdn.com/720/7427d48dd875e1346f5469b76808f0a9_320.mp4"
      },
      {
        "id": "sh-4",
        "title": "Jahaji",
        "album": "Jahaji",
        "duration": 340,
        "coverUrl": "https://c.saavncdn.com/017/Shironamhin-Rabindranath-Bengali-2023-20231214151608-500x500.jpg",
        "year": "2004",
        "audioUrl": "https://aac.saavncdn.com/670/f2675a2e6b2ed2340a71d6c4186e15c8_320.mp4"
      },
      {
        "id": "sh-5",
        "title": "Bondho Janala",
        "album": "Bondho Janala",
        "duration": 305,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/64/d9/57/64d95787-c71b-a6bf-c0da-bba0ae9ff778/cover.jpg/600x600bb.jpg",
        "year": "2009",
        "audioUrl": "https://aac.saavncdn.com/000/8a81a552431793831c58e09f3d7fde01_320.mp4"
      },
      {
        "id": "sh-6",
        "title": "Shurjo",
        "album": "Ichche Ghuri",
        "duration": 280,
        "coverUrl": "https://c.saavncdn.com/017/Shironamhin-Rabindranath-Bengali-2023-20231214151608-500x500.jpg",
        "year": "2006",
        "youtubeId": "Lf8-0L5lNw0"
      },
      {
        "id": "sh-7",
        "title": "Bhalobasha Megh",
        "album": "Bondho Janala",
        "duration": 290,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/64/d9/57/64d95787-c71b-a6bf-c0da-bba0ae9ff778/cover.jpg/600x600bb.jpg",
        "year": "2009",
        "audioUrl": "https://aac.saavncdn.com/000/9e25e00186df6dd0e291f84a9c0ff5c0_320.mp4"
      },
      {
        "id": "sh-8",
        "title": "Bullet Kingba Kobita",
        "album": "Bondho Janala",
        "duration": 315,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/64/d9/57/64d95787-c71b-a6bf-c0da-bba0ae9ff778/cover.jpg/600x600bb.jpg",
        "year": "2009",
        "audioUrl": "https://aac.saavncdn.com/000/495e79ee7634845d799f984ad44c1d14_320.mp4"
      },
      {
        "id": "sh-9",
        "title": "Ichche Ghuri",
        "album": "Ichche Ghuri",
        "duration": 285,
        "coverUrl": "https://c.saavncdn.com/017/Shironamhin-Rabindranath-Bengali-2023-20231214151608-500x500.jpg",
        "year": "2006",
        "youtubeId": "hLb5UPeROkc"
      },
      {
        "id": "sh-10",
        "title": "Ei Obelay",
        "album": "Single",
        "duration": 275,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/2d/8b/cb/2d8bcb0f-328f-97ce-715b-d92599cd0972/659783263531_cover.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/531/416df8e929911f879afbe1d009287d2d_320.mp4"
      },
      {
        "id": "sh-11",
        "title": "Cafeteria",
        "album": "Single",
        "duration": 265,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/fb/62/c2/fb62c2cc-eb29-5ac1-ee4a-3617ac4510fb/659783355670_cover.jpg/600x600bb.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/531/5fcf6496806f54cce313f43e2453cb29_320.mp4"
      },
      {
        "id": "sh-12",
        "title": "Jadukor",
        "album": "Single",
        "duration": 290,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/fb/62/c2/fb62c2cc-eb29-5ac1-ee4a-3617ac4510fb/659783355670_cover.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/670/ca9ba73867f12953005fe05b88a6e301_320.mp4"
      }
    ]
  },
  {
    "id": "avash",
    "name": "Avash",
    "query": "Avash Band",
    "region": "bangla",
    "country": "🇧🇩 Bangladesh",
    "monthlyListeners": "1.8M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a1/83/86/a18386c7-7f5d-7123-2a91-39e92416ae92/783515015362.png/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop&q=80",
    "bio": "Iconic Bangladeshi rock band fronted by Tanzir Tuhin, renowned for introspective philosophy, surging alternative rock guitars, and anthems like Avash and Bastob.",
    "topHit": "Avash",
    "songs": [
      {
        "id": "avash-1",
        "title": "Avash",
        "album": "Avash",
        "duration": 254,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a1/83/86/a18386c7-7f5d-7123-2a91-39e92416ae92/783515015362.png/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/362/95a93b7adcb39de43fdb87278acc2525_320.mp4"
      },
      {
        "id": "avash-2",
        "title": "Bastob",
        "album": "Single",
        "duration": 310,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/e5/7a/73/e57a73fe-e100-2107-3766-4cf2131261fc/759528230252.png/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/252/b1bcba42fbe252650058658894b4f97b_320.mp4"
      },
      {
        "id": "avash-3",
        "title": "Anath",
        "album": "Single",
        "duration": 338,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/e2/6f/e4/e26fe4dd-7ffb-710c-b0e1-bab48d584ca4/384927522099.png/600x600bb.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/099/1cec380df5bb6c405d32a95b44dd2c35_320.mp4"
      },
      {
        "id": "avash-4",
        "title": "Manush - 1",
        "album": "Single",
        "duration": 325,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/79/1c/db/791cdb04-1cd8-f202-cf8e-bacadf404032/779108483748.png/600x600bb.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/748/398ee550e608cc0aac27a223c6b520a5_320.mp4"
      }
    ]
  },
  {
    "id": "artcell",
    "name": "Artcell",
    "query": "Artcell",
    "region": "bangla",
    "country": "🇧🇩 Bangladesh",
    "monthlyListeners": "3.0M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/bb/29/c2/bb29c23f-8e69-4647-119e-4851f465e83d/151235.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=1200&auto=format&fit=crop&q=80",
    "bio": "Pioneers of progressive rock and metal in South Asia with sprawling sonic compositions and lyrical depth.",
    "topHit": "Oniket Prantor",
    "songs": [
      {
        "id": "art-1",
        "title": "Oniket Prantor",
        "album": "Oniket Prantor",
        "duration": 980,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/bb/29/c2/bb29c23f-8e69-4647-119e-4851f465e83d/151235.jpg/600x600bb.jpg",
        "year": "2006",
        "audioUrl": "https://aac.saavncdn.com/865/7e7b53bcbf1e22f821e8ff27d666be5b_320.mp4"
      },
      {
        "id": "art-2",
        "title": "Dukkho Bilash",
        "album": "Onno Shomoy",
        "duration": 420,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/56/40/4d/56404dc0-3379-8301-053c-bdfac238cf89/cover.jpg/600x600bb.jpg",
        "year": "2002",
        "audioUrl": "https://aac.saavncdn.com/760/786f2733d71d0846988987c499e0a211_320.mp4"
      },
      {
        "id": "art-3",
        "title": "Ei Brikkhe",
        "album": "Oniket Prantor",
        "duration": 375,
        "coverUrl": "https://c.saavncdn.com/760/The-Platform-Live-Artcell-Season-1-Vol-1-Bengali-2022-20221004201514-500x500.jpg",
        "year": "2006",
        "youtubeId": "54rgIQmrAKM"
      },
      {
        "id": "art-4",
        "title": "Rahu",
        "album": "Onno Shomoy",
        "duration": 451,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/0e/d4/d0/0ed4d012-3547-c170-0455-eb09c9d3d414/cover.jpg/600x600bb.jpg",
        "year": "2002",
        "audioUrl": "https://aac.saavncdn.com/189/5dc25b30ddb381c865aa6a75cbc3bd39_320.mp4"
      },
      {
        "id": "art-5",
        "title": "Utshob er Uthshob",
        "album": "Onno Shomoy",
        "duration": 395,
        "coverUrl": "https://c.saavncdn.com/760/The-Platform-Live-Artcell-Season-1-Vol-1-Bengali-2022-20221004201514-500x500.jpg",
        "year": "2002",
        "youtubeId": "KSXwM19oamM"
      },
      {
        "id": "art-6",
        "title": "Poth Chola",
        "album": "Onno Shomoy",
        "duration": 410,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/0e/d4/d0/0ed4d012-3547-c170-0455-eb09c9d3d414/cover.jpg/600x600bb.jpg",
        "year": "2002",
        "audioUrl": "https://aac.saavncdn.com/760/afa88de9a3c1c522414113da8c944cf8_320.mp4"
      },
      {
        "id": "art-7",
        "title": "Chilekothar Shepai",
        "album": "Oniket Prantor",
        "duration": 430,
        "coverUrl": "https://c.saavncdn.com/760/The-Platform-Live-Artcell-Season-1-Vol-1-Bengali-2022-20221004201514-500x500.jpg",
        "year": "2006",
        "youtubeId": "ZI0TYzNuSq4"
      },
      {
        "id": "art-8",
        "title": "Smriti Sharok",
        "album": "Oniket Prantor",
        "duration": 460,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/62/7f/e5/627fe531-16ae-3419-17a9-2bd0252f6fa8/cover.jpg/600x600bb.jpg",
        "year": "2006",
        "audioUrl": "https://aac.saavncdn.com/865/49b01180d69ede555a0f687cc3e7beb9_320.mp4"
      },
      {
        "id": "art-9",
        "title": "Ashirbaad",
        "album": "Single",
        "duration": 360,
        "coverUrl": "https://c.saavncdn.com/760/The-Platform-Live-Artcell-Season-1-Vol-1-Bengali-2022-20221004201514-500x500.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/587/c26d7955a8bbbbd6fb4081e59dbc2656_320.mp4"
      },
      {
        "id": "art-10",
        "title": "Otritio",
        "album": "Otritio",
        "duration": 415,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/07/42/08/07420819-c569-3cca-9b3f-861467d0c3e3/cover.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/785/8acbe65cdd081855776c95d5ad4055ae_320.mp4"
      },
      {
        "id": "art-11",
        "title": "Anushochanar Gaan",
        "album": "Oniket Prantor",
        "duration": 380,
        "coverUrl": "https://c.saavncdn.com/760/The-Platform-Live-Artcell-Season-1-Vol-1-Bengali-2022-20221004201514-500x500.jpg",
        "year": "2006",
        "audioUrl": "https://aac.saavncdn.com/189/2ae066980b2179f75ddb352b3777b759_320.mp4",
        "youtubeId": "87sVn3kbVn0"
      },
      {
        "id": "art-12",
        "title": "Bhogobashe Chhilo",
        "album": "Onno Shomoy",
        "duration": 390,
        "coverUrl": "https://c.saavncdn.com/760/The-Platform-Live-Artcell-Season-1-Vol-1-Bengali-2022-20221004201514-500x500.jpg",
        "year": "2002",
        "audioUrl": "https://aac.saavncdn.com/189/a7cf48a943a955810481218072926d99_320.mp4",
        "youtubeId": "0r8BzQrnXwY"
      }
    ]
  },
  {
    "id": "pritom-hasan",
    "name": "Pritom Hasan",
    "query": "Pritom Hasan",
    "region": "bangla",
    "country": "🇧🇩 Bangladesh",
    "monthlyListeners": "4.2M monthly listeners",
    "imageUrl": "https://c.saavncdn.com/268/Local-Bus-Bengali-2016-20210401141821-500x500.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80",
    "bio": "Modern hitmaker blending contemporary pop, hip-hop, and Bengali folk traditions into explosive viral masterpieces.",
    "topHit": "Deora",
    "songs": [
      {
        "id": "ph-1",
        "title": "Deora",
        "album": "Coke Studio Bangla",
        "duration": 275,
        "coverUrl": "https://c.saavncdn.com/030/Toofan-Original-Motion-Picture-Soundtrack-Bengali-2024-20240924152702-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/794/b3f9bf492f2c53a5cc52f4b4c14a40b8_320.mp4"
      },
      {
        "id": "ph-2",
        "title": "Shoroter Shesh Theke",
        "album": "Single",
        "duration": 250,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/9e/78/d4/9e78d404-3ad3-32e1-558c-4f10c102bfdd/5059950277463_cover.jpg/600x600bb.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/463/2f35564debb9cd9b01e0447769e44e40_320.mp4"
      },
      {
        "id": "ph-3",
        "title": "Morey Jaak",
        "album": "Single",
        "duration": 240,
        "coverUrl": "https://c.saavncdn.com/030/Toofan-Original-Motion-Picture-Soundtrack-Bengali-2024-20240924152702-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/972/cd66cdc32daea86a08e633352bba5034_320.mp4"
      },
      {
        "id": "ph-4",
        "title": "Bhenge Poro Na",
        "album": "Single",
        "duration": 260,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a5/6d/85/a56d857e-2f8a-f780-7d10-d18b7c932005/8718857391746.png/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/746/d50bf08a965c779a2e1d39ef386dc01f_320.mp4"
      },
      {
        "id": "ph-5",
        "title": "Jadukor",
        "album": "Single",
        "duration": 280,
        "coverUrl": "https://c.saavncdn.com/030/Toofan-Original-Motion-Picture-Soundtrack-Bengali-2024-20240924152702-500x500.jpg",
        "year": "2018",
        "youtubeId": "YXaF54XVS9U"
      },
      {
        "id": "ph-6",
        "title": "Shongkolpo",
        "album": "Single",
        "duration": 235,
        "coverUrl": "https://c.saavncdn.com/030/Toofan-Original-Motion-Picture-Soundtrack-Bengali-2024-20240924152702-500x500.jpg",
        "year": "2019",
        "youtubeId": "AClKpRYuVYc"
      },
      {
        "id": "ph-7",
        "title": "Rajkumar",
        "album": "Single",
        "duration": 245,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e0/86/98/e08698be-351c-0d40-acee-16c41d519de4/cover.jpg/600x600bb.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/111/bf6eba4a4565512e1bdb4a7ceb566753_320.mp4"
      },
      {
        "id": "ph-8",
        "title": "Ma Lo Ma",
        "album": "Coke Studio Bangla",
        "duration": 300,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/36/be/5c/36be5c9f-948b-d6c9-8c37-0e0f9d301330/cover.jpg/600x600bb.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/355/0b9cafbbd77a01fd04a9411835c6477d_320.mp4"
      },
      {
        "id": "ph-9",
        "title": "Sreemoti",
        "album": "Single",
        "duration": 250,
        "coverUrl": "https://c.saavncdn.com/030/Toofan-Original-Motion-Picture-Soundtrack-Bengali-2024-20240924152702-500x500.jpg",
        "year": "2021",
        "youtubeId": "uyQs0V13xb0"
      },
      {
        "id": "ph-10",
        "title": "Laage Ura Dhura",
        "album": "Toofan",
        "duration": 193,
        "coverUrl": "https://c.saavncdn.com/030/Toofan-Original-Motion-Picture-Soundtrack-Bengali-2024-20240924152702-500x500.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/030/72d60b1c3806db5cd8b9dda638a6af3b_320.mp4"
      }
    ]
  },
  {
    "id": "arijit-singh",
    "name": "Arijit Singh",
    "query": "Arijit Singh",
    "region": "bollywood",
    "country": "🇮🇳 India",
    "monthlyListeners": "42.5M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bb/23/ee/bb23eeed-0c35-4f1d-2b11-485622777ae4/8902894353007_cover.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80",
    "bio": "The undisputed voice of Indian romantic cinema, known for heartfelt vocal delivery and record-shattering global streams.",
    "topHit": "Kesariya",
    "songs": [
      {
        "id": "as-1",
        "title": "Kesariya",
        "album": "Brahmastra",
        "duration": 268,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/9f/13/ca/9f13ca3b-e533-03e0-f19a-f0aaa774581d/196589311191.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/871/c2febd353f3a076a406fa37510f31f9f_320.mp4"
      },
      {
        "id": "as-2",
        "title": "Tum Hi Ho",
        "album": "Aashiqui 2",
        "duration": 262,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bb/23/ee/bb23eeed-0c35-4f1d-2b11-485622777ae4/8902894353007_cover.jpg/600x600bb.jpg",
        "year": "2013",
        "audioUrl": "https://aac.saavncdn.com/430/5c5ea5cc00e3bff45616013226f376fe_320.mp4"
      },
      {
        "id": "as-3",
        "title": "Channa Mereya",
        "album": "Ae Dil Hai Mushkil",
        "duration": 289,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bc/6e/4d/bc6e4d0c-adec-b431-7b60-16f5689f9664/886446201597.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/597/6da0627cfcc4b937160f664841e4572d_320.mp4"
      },
      {
        "id": "as-4",
        "title": "Apna Bana Le",
        "album": "Bhediya",
        "duration": 261,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/2e/0b/c0/2e0bc070-112f-a827-6ad8-6bc64f7caaff/840214460180.png/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/228/bed7fe5f8fe04ae6432bcb0717e2b74e_320.mp4"
      },
      {
        "id": "as-5",
        "title": "Agar Tum Saath Ho",
        "album": "Tamasha",
        "duration": 341,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/cb/ac/67/cbac673a-9213-7118-bb4e-2440273afb03/8902894357470_cover.jpg/600x600bb.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/994/2e6b47719cea3e7c9f971a3f1ddc9b0a_320.mp4"
      },
      {
        "id": "as-6",
        "title": "Gerua",
        "album": "Dilwale",
        "duration": 345,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/dd/c8/ee/ddc8ee1d-baeb-0c8b-383f-1eb21bd172c2/886445593280.jpg/600x600bb.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/297/73b17eaff28c9857ae8a5371726c208c_320.mp4"
      },
      {
        "id": "as-7",
        "title": "Shayad",
        "album": "Love Aaj Kal",
        "duration": 247,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/4d/7c/9e/4d7c9e55-4ed7-ee60-83c8-49bc452227b3/886448257929.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/862/e277c1b441b562640c6b264aa3335a83_320.mp4"
      },
      {
        "id": "as-8",
        "title": "Chaleya",
        "album": "Jawan",
        "duration": 200,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/1e/ff/32/1eff3216-190d-6fd9-8f68-acbba846e6ee/8903431956026_cover.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/179/1be373323edc90024d93873d85f644ec_320.mp4"
      },
      {
        "id": "as-9",
        "title": "O Maahi",
        "album": "Dunki",
        "duration": 233,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/9e/fb/28/9efb2892-c3b1-0c1c-f7a3-3bcccce6346e/8903431975058_cover.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/139/61036495c7ba45adf72a856b60f054fd_320.mp4"
      },
      {
        "id": "as-10",
        "title": "Hawayein",
        "album": "Jab Harry Met Sejal",
        "duration": 290,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/41/aa/e3/41aae321-0a81-2762-e0eb-c60844109fe7/886446683584.jpg/600x600bb.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/423/6aea1a20329cc974b77f9bef13a37f64_320.mp4"
      },
      {
        "id": "as-11",
        "title": "Ae Dil Hai Mushkil",
        "album": "Ae Dil Hai Mushkil",
        "duration": 269,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bc/6e/4d/bc6e4d0c-adec-b431-7b60-16f5689f9664/886446201597.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/597/3b003e3fd083bad975ca12ca6f83c94d_320.mp4"
      },
      {
        "id": "as-12",
        "title": "Tera Yaar Hoon Main",
        "album": "Sonu Ke Titu Ki Sweety",
        "duration": 299,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/81/a5/b0/81a5b084-89f7-7ed8-372e-aefd67504922/8902894360074_cover.jpg/600x600bb.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/074/1f7370aa302c7fec4d6b2bec451abbae_320.mp4"
      },
      {
        "id": "as-13",
        "title": "Ilahi",
        "album": "Yeh Jawaani Hai Deewani",
        "duration": 229,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/62/d6/74/62d67432-0670-631f-db6a-d4bac3adae4b/8902894353328_cover.jpg/600x600bb.jpg",
        "year": "2013",
        "audioUrl": "https://aac.saavncdn.com/440/a784bdaf2e6e4faba7b8282b8612f829_320.mp4"
      },
      {
        "id": "as-14",
        "title": "Zaalima",
        "album": "Raees",
        "duration": 299,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/58/2a/e9/582ae978-da45-65c7-2fff-ac7031a29d19/8909024126784.png/600x600bb.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/229/f4e09fdb0538ec8e0f799435c7fbe0fa_320.mp4"
      }
    ]
  },
  {
    "id": "atif-aslam",
    "name": "Atif Aslam",
    "query": "Atif Aslam",
    "region": "bollywood",
    "country": "🇵🇰 Pakistan / Global",
    "monthlyListeners": "21.8M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/43/fb/d8/43fbd870-9a3b-ccd9-8866-2a2c6dc48287/8901854003792.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop&q=80",
    "bio": "Pakistani superstar and playback legend celebrated for unmatched vocal range and generation-defining hits.",
    "topHit": "Dil Diyan Gallan",
    "songs": [
      {
        "id": "aa-1",
        "title": "Dil Diyan Gallan",
        "album": "Tiger Zinda Hai",
        "duration": 260,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/55/16/15/5516155a-733c-800c-1081-e5e982e8a603/849486091696_cover.jpg/600x600bb.jpg",
        "year": "2017",
        "audioUrl": "https://api.audius.co/v1/tracks/x23Q8R2/stream?app_name=Spootify",
        "youtubeId": "POvFEQaK634"
      },
      {
        "id": "aa-2",
        "title": "Tera Hone Laga Hoon",
        "album": "Ajab Prem Ki Ghazab Kahani",
        "duration": 300,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/43/fb/d8/43fbd870-9a3b-ccd9-8866-2a2c6dc48287/8901854003792.jpg/600x600bb.jpg",
        "year": "2009",
        "youtubeId": "rTuxUAuJRyY"
      },
      {
        "id": "aa-3",
        "title": "Woh Lamhe",
        "album": "Zeher",
        "duration": 321,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/9d/4e/5a/9d4e5a11-1eb8-ae96-eb4b-cf01c89f583c/0602465590869.jpg/600x600bb.jpg",
        "year": "2005",
        "youtubeId": "1DBhic8SSKs"
      },
      {
        "id": "aa-4",
        "title": "Aadat",
        "album": "Jal Pari",
        "duration": 268,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/27/41/48/27414810-2929-aa34-e145-000948a5c8b7/0602465586596.jpg/600x600bb.jpg",
        "year": "2004",
        "youtubeId": "AKUk1v3rBvc"
      },
      {
        "id": "aa-5",
        "title": "Pehli Nazar Mein",
        "album": "Race",
        "duration": 312,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/38/44/21/384421ca-69a0-83f2-0a34-88653d45db97/8901854001385.jpg/600x600bb.jpg",
        "year": "2008",
        "youtubeId": "BadBAMnPX0I"
      },
      {
        "id": "aa-6",
        "title": "Tu Jaane Na",
        "album": "Ajab Prem Ki Ghazab Kahani",
        "duration": 341,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/43/fb/d8/43fbd870-9a3b-ccd9-8866-2a2c6dc48287/8901854003792.jpg/600x600bb.jpg",
        "year": "2009",
        "audioUrl": "https://api.audius.co/v1/tracks/aAzm3Gw/stream?app_name=Spootify",
        "youtubeId": "EHCG8kno2Lg"
      },
      {
        "id": "aa-7",
        "title": "Jeena Jeena",
        "album": "Badlapur",
        "duration": 229,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/35/85/12/358512ee-128b-977f-40bc-669beb1bcc8d/196871079747.jpg/600x600bb.jpg",
        "year": "2015",
        "youtubeId": "zFdi834FiZ4"
      },
      {
        "id": "aa-8",
        "title": "Tajdar-e-Haram",
        "album": "Coke Studio",
        "duration": 610,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/41/67/ad/4167ad0c-1dfd-6655-d62d-61d3059cdd10/7316476372880.jpg/600x600bb.jpg",
        "year": "2015",
        "audioUrl": "https://api.audius.co/v1/tracks/2j3JkJ0/stream?app_name=Spootify",
        "youtubeId": "a18py61_F_w"
      },
      {
        "id": "aa-9",
        "title": "Tere Sang Yaara",
        "album": "Rustom",
        "duration": 290,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/58/2a/e9/582ae978-da45-65c7-2fff-ac7031a29d19/8909024126784.png/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://api.audius.co/v1/tracks/EvKx8/stream?app_name=Spootify",
        "youtubeId": "bJ-UNIO_LJk"
      },
      {
        "id": "aa-10",
        "title": "Be Intehaan",
        "album": "Race 2",
        "duration": 289,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/07/79/f6/0779f68f-462f-e8d5-7de1-84ca6be69888/8901854022311.jpg/600x600bb.jpg",
        "year": "2013",
        "youtubeId": "I2JM92yfs7g"
      },
      {
        "id": "aa-11",
        "title": "Bakhuda Tumhi Ho",
        "album": "Kismat Konnection",
        "duration": 290,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/03/c8/e4/03c8e4d9-d521-09b2-610f-1ea075e5cae2/8901854001989.jpg/600x600bb.jpg",
        "year": "2008",
        "youtubeId": "PP7WOMnT288"
      },
      {
        "id": "aa-12",
        "title": "Doorie",
        "album": "Doorie",
        "duration": 295,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/b3/ee/06/b3ee06b8-b90f-af94-543f-cf5df81a1142/8901854004799.jpg/600x600bb.jpg",
        "year": "2006",
        "audioUrl": "https://api.audius.co/v1/tracks/9OqWXqo/stream?app_name=Spootify",
        "youtubeId": "Jv2Z9KJgYjU"
      }
    ]
  },
  {
    "id": "diljit-dosanjh",
    "name": "Diljit Dosanjh",
    "query": "Diljit Dosanjh",
    "region": "bollywood",
    "country": "🇮🇳 India",
    "monthlyListeners": "22.4M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8a/89/e4/8a89e445-d2c6-f8ac-a828-27818b0c1afe/859749638209_cover.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80",
    "bio": "Punjabi music and film superstar taking Desi sounds to world stages from Coachella to stadium tours worldwide.",
    "topHit": "Lover",
    "songs": [
      {
        "id": "dd-1",
        "title": "Lover",
        "album": "MoonChild Era",
        "duration": 236,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8a/89/e4/8a89e445-d2c6-f8ac-a828-27818b0c1afe/859749638209_cover.jpg/600x600bb.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/209/88cd9a1cc0af8768d67272876bb09851_320.mp4"
      },
      {
        "id": "dd-2",
        "title": "Naina",
        "album": "Crew",
        "duration": 180,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bd/7b/bf/bd7bbfbd-8711-b6da-473a-7dd35b2d753b/8901854099214.jpg/600x600bb.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/689/8d3652ec569abd891db7782f2c7164fd_320.mp4"
      },
      {
        "id": "dd-3",
        "title": "Kinni Kinni",
        "album": "Ghost",
        "duration": 215,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/94/80/be/9480bec1-6ca2-5bae-a7da-d0e7c45633ce/859779847831_cover.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/276/a1e6d109921403e271945d03ea1c3766_320.mp4"
      },
      {
        "id": "dd-4",
        "title": "Born to Shine",
        "album": "G.O.A.T.",
        "duration": 213,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d2/89/ac/d289ac98-749e-3822-6b6e-b06aa4815715/859740651597_cover.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/945/b509ce839059a03d7fa023630236b568_320.mp4"
      },
      {
        "id": "dd-5",
        "title": "G.O.A.T.",
        "album": "G.O.A.T.",
        "duration": 223,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d2/89/ac/d289ac98-749e-3822-6b6e-b06aa4815715/859740651597_cover.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/597/ce842951d6cde3c4355046ca5e250809_320.mp4"
      },
      {
        "id": "dd-6",
        "title": "Lemonade",
        "album": "Drive",
        "duration": 195,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/1b/2b/c5/1b2bc5ce-f6c1-c6c2-69bc-d5bc804701c7/859763661467_cover.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/467/c1f149509d4ee7d20c0c4474090ab5f1_320.mp4"
      },
      {
        "id": "dd-7",
        "title": "Peaches",
        "album": "Drive",
        "duration": 200,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/1b/2b/c5/1b2bc5ce-f6c1-c6c2-69bc-d5bc804701c7/859763661467_cover.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/400/71ef4aa2a6e17a50b228d6e2ba7adb70_320.mp4"
      },
      {
        "id": "dd-8",
        "title": "Hass Hass (feat. Sia)",
        "album": "Single",
        "duration": 154,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/af/11/f9/af11f978-7b08-8025-eb57-25682c8d9acb/5054197842245.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/245/fd196de0f557e19e2e8d42150d34cf5b_320.mp4"
      },
      {
        "id": "dd-9",
        "title": "Do You Know",
        "album": "Single",
        "duration": 235,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/a6/dd/42/a6dd42c7-5948-93bb-f641-b5ce1208818b/859718245810_cover.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/810/6ab2db0d5f2068440989e7c03ae5adc2_320.mp4"
      },
      {
        "id": "dd-10",
        "title": "Proper Patola",
        "album": "Namaste England",
        "duration": 178,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a9/f7/b4/a9f7b4e7-6ec1-5c95-1d56-ec08e038ca5a/886447356036.jpg/600x600bb.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/036/4b3640bd0d281f1f94a858e0850fd733_320.mp4"
      },
      {
        "id": "dd-11",
        "title": "Case",
        "album": "Ghost",
        "duration": 190,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/94/80/be/9480bec1-6ca2-5bae-a7da-d0e7c45633ce/859779847831_cover.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/276/46bc7c0f5697a092f71803dd9aa81d09_320.mp4"
      },
      {
        "id": "dd-12",
        "title": "Clash",
        "album": "G.O.A.T.",
        "duration": 174,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d2/89/ac/d289ac98-749e-3822-6b6e-b06aa4815715/859740651597_cover.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/597/ca8b021cbf46303647fc40fc6c9cea99_320.mp4"
      }
    ]
  },
  {
    "id": "ap-dhillon",
    "name": "AP Dhillon",
    "query": "AP Dhillon",
    "region": "bollywood",
    "country": "🇨🇦 / 🇮🇳 Punjabi Global",
    "monthlyListeners": "14.6M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/47/47/ac/4747ac85-1658-64ae-bc82-220a4d6213d5/859747478890_cover.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&auto=format&fit=crop&q=80",
    "bio": "Pioneering Indo-Canadian fusion artist shaping the global Punjabi trap and synthwave revolution.",
    "topHit": "Brown Munde",
    "songs": [
      {
        "id": "ap-1",
        "title": "Brown Munde",
        "album": "Single",
        "duration": 265,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/26/a3/ac/26a3ac64-69e4-95ec-80ab-1f5a477537d2/859742042973_cover.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/973/76216adb3df5ef476f948891b40efb7a_320.mp4"
      },
      {
        "id": "ap-2",
        "title": "Excuses",
        "album": "Single",
        "duration": 176,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/47/47/ac/4747ac85-1658-64ae-bc82-220a4d6213d5/859747478890_cover.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/890/a18aabc4681dc6c334d5d29b67e84a0f_320.mp4"
      },
      {
        "id": "ap-3",
        "title": "With You",
        "album": "Single",
        "duration": 154,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/5a/ac/00/5aac005f-9403-70e4-bce0-cf452017476e/197189606472.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/671/50b256cc8e60dc8b0243f5e0767e8467_320.mp4"
      },
      {
        "id": "ap-4",
        "title": "Insane",
        "album": "Single",
        "duration": 206,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/16/d6/94/16d6949f-6072-0b42-f88b-a61ffb129952/859747110851_cover.jpg/600x600bb.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/851/23ba415310e4b119a8452cba3cbbf509_320.mp4"
      },
      {
        "id": "ap-5",
        "title": "Dil Nu",
        "album": "Single",
        "duration": 232,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/67/37/31/67373108-1018-da3f-7220-4515137e5e5e/859766525070_cover.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/070/962686d17e2504378f5270cb2a64632d_320.mp4"
      },
      {
        "id": "ap-6",
        "title": "Majhail",
        "album": "Single",
        "duration": 204,
        "coverUrl": "https://c.saavncdn.com/890/Excuses-English-2021-20210930112054-500x500.jpg",
        "year": "2020",
        "youtubeId": "yzIyufV6ADk"
      },
      {
        "id": "ap-7",
        "title": "Summer High",
        "album": "Single",
        "duration": 177,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/50/0e/72/500e728f-d6d1-ec66-c994-9a98e1acb892/859764488018_cover.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/018/d1b68be5defb0c324bf7659119297918_320.mp4"
      },
      {
        "id": "ap-8",
        "title": "True Stories",
        "album": "Single",
        "duration": 147,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/4f/ac/d0/4facd049-ce90-a9ff-4857-f29fa38d1d5d/197189125010.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/010/f61b0801d36ff63f5748815b0c7faaef_320.mp4"
      },
      {
        "id": "ap-9",
        "title": "Saada Pyaar",
        "album": "Single",
        "duration": 202,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/ff/f9/49/fff94931-2476-9de6-7c74-ab60b67f29a7/artwork.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://api.audius.co/v1/tracks/am11A11/stream?app_name=Spootify",
        "youtubeId": "L6fr053Z_pU"
      },
      {
        "id": "ap-10",
        "title": "Toxic",
        "album": "Single",
        "duration": 188,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/ce/2f/d2/ce2fd2ac-bc2c-e754-e378-eb3ebdef9759/artwork.jpg/600x600bb.jpg",
        "year": "2020",
        "youtubeId": "7v0_uipNGao"
      }
    ]
  },
  {
    "id": "the-weeknd",
    "name": "The Weeknd",
    "query": "The Weeknd",
    "region": "pop",
    "country": "🇨🇦 Canada",
    "monthlyListeners": "109.8M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/2b/b9/fe/2bb9fef5-d7f3-8345-25a9-db0e79fde4e4/20UMGIM11048.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=1200&auto=format&fit=crop&q=80",
    "bio": "Canadian visionary and the undisputed king of modern synth-pop and cinematic alternative R&B.",
    "topHit": "Blinding Lights",
    "songs": [
      {
        "id": "wk-1",
        "title": "Blinding Lights",
        "album": "After Hours",
        "duration": 200,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/6f/bc/e6/6fbce6c4-c38c-72d8-4fd0-66cfff32f679/20UMGIM12176.rgb.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/396/eca27e31e93211051fa0de18160ea825_320.mp4"
      },
      {
        "id": "wk-2",
        "title": "Starboy (feat. Daft Punk)",
        "album": "Starboy",
        "duration": 230,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/b5/92/bb/b592bb72-52e3-e756-9b26-9f56d08f47ab/16UMGIM67864.rgb.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/396/b4e570050007b056c662f2a98c9f28ec_320.mp4"
      },
      {
        "id": "wk-3",
        "title": "Save Your Tears",
        "album": "After Hours",
        "duration": 215,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/bb/35/39/bb353980-b0c7-eac5-9509-267feb48d1b3/21UMGIM33221.rgb.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/396/8c2a3d6abc2b1133062e5082b9a00766_320.mp4"
      },
      {
        "id": "wk-4",
        "title": "Die For You",
        "album": "Starboy",
        "duration": 260,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e2/61/f8/e261f8c1-73db-9a7a-c89e-1068f19970e0/16UMGIM67863.rgb.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/133/33c238d0adc1d5af8171bf88c967e76f_320.mp4"
      },
      {
        "id": "wk-5",
        "title": "Can't Feel My Face",
        "album": "Beauty Behind the Madness",
        "duration": 213,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/30/05/1e/30051e57-a63a-3acc-4b30-42568293f5f7/15UMGIM36514.rgb.jpg/600x600bb.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/396/babadc8507c4c27d5272faf6acabc23b_320.mp4"
      },
      {
        "id": "wk-6",
        "title": "The Hills",
        "album": "Beauty Behind the Madness",
        "duration": 242,
        "coverUrl": "https://c.saavncdn.com/464/The-Hills-English-2015-500x500.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/396/8a6100060823f664014983c80e58f59f_320.mp4"
      },
      {
        "id": "wk-7",
        "title": "I Feel It Coming (feat. Daft Punk)",
        "album": "Starboy",
        "duration": 269,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e2/61/f8/e261f8c1-73db-9a7a-c89e-1068f19970e0/16UMGIM67863.rgb.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/372/7fc4aa2140ec01407319c8c4ab196242_320.mp4"
      },
      {
        "id": "wk-8",
        "title": "Call Out My Name",
        "album": "My Dear Melancholy,",
        "duration": 228,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/2a/aa/b4/2aaab42a-a4cb-a600-4a25-d78961495960/18UMGIM17204.rgb.jpg/600x600bb.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/396/3614b1b3c7e7c63d394b12f44992dbb0_320.mp4"
      },
      {
        "id": "wk-9",
        "title": "Out of Time",
        "album": "Dawn FM",
        "duration": 214,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/2f/22/a9/2f22a9a6-5af1-5846-a44e-ba016724ed69/21UM1IM58860.rgb.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/120/0c8a841ca2af904c655886cbf07d8bfe_320.mp4"
      },
      {
        "id": "wk-10",
        "title": "Take My Breath",
        "album": "Dawn FM",
        "duration": 220,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/b1/1b/10/b11b1074-5109-7bfc-32f0-8b49eaaeb9ac/21UMGIM75290.rgb.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/120/4b8bd45bcc4cc310097d9a2b5134fcd4_320.mp4"
      },
      {
        "id": "wk-11",
        "title": "Earned It",
        "album": "Beauty Behind the Madness",
        "duration": 252,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/fd/7a/13/fd7a1394-5ce1-6da6-93ad-977533762a1f/15UMGIM00463.rgb.jpg/600x600bb.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/396/d5571f5eca9fffea8a4f1f45175dbac9_320.mp4"
      },
      {
        "id": "wk-12",
        "title": "Heartless",
        "album": "After Hours",
        "duration": 200,
        "coverUrl": "https://c.saavncdn.com/396/The-Highlights-English-2021-20240207045714-500x500.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/396/d804dd7d32d862cab354bef516d9390e_320.mp4"
      }
    ]
  },
  {
    "id": "taylor-swift",
    "name": "Taylor Swift",
    "query": "Taylor Swift",
    "region": "pop",
    "country": "🇺🇸 USA",
    "monthlyListeners": "98.5M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/49/3d/ab/493dab54-f920-9043-6181-80993b8116c9/19UMGIM53909.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80",
    "bio": "Unrivaled cultural force, master storyteller, and multi-Grammy winner redefining global music history.",
    "topHit": "Cruel Summer",
    "songs": [
      {
        "id": "ts-1",
        "title": "Cruel Summer",
        "album": "Lover",
        "duration": 178,
        "coverUrl": "https://c.saavncdn.com/228/Lover-English-2019-20250731010741-500x500.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/228/a4c61b868434d166db4171d7ff4292f2_320.mp4"
      },
      {
        "id": "ts-2",
        "title": "Anti-Hero",
        "album": "Midnights",
        "duration": 200,
        "coverUrl": "https://c.saavncdn.com/126/The-Life-of-a-Showgirl-English-2025-20251003103620-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/793/aef49e92684137cf6af00b77dc823f76_320.mp4"
      },
      {
        "id": "ts-3",
        "title": "Blank Space",
        "album": "1989",
        "duration": 231,
        "coverUrl": "https://c.saavncdn.com/886/1989-English-2014-20240119005634-500x500.jpg",
        "year": "2014",
        "audioUrl": "https://aac.saavncdn.com/886/2cff670001153e5468ab9341e20fc0d9_320.mp4"
      },
      {
        "id": "ts-4",
        "title": "Shake It Off",
        "album": "1989",
        "duration": 219,
        "coverUrl": "https://c.saavncdn.com/126/The-Life-of-a-Showgirl-English-2025-20251003103620-500x500.jpg",
        "year": "2014",
        "audioUrl": "https://aac.saavncdn.com/886/a6192fc2cdb0744e5e397d17cd40b5e4_320.mp4"
      },
      {
        "id": "ts-5",
        "title": "Cardigan",
        "album": "Folklore",
        "duration": 239,
        "coverUrl": "https://c.saavncdn.com/126/The-Life-of-a-Showgirl-English-2025-20251003103620-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/048/aaa064b302927adb3a974ae7e3511633_320.mp4"
      },
      {
        "id": "ts-6",
        "title": "Lover",
        "album": "Lover",
        "duration": 221,
        "coverUrl": "https://c.saavncdn.com/155/The-More-Lover-Chapter-English-2023-20230317133236-500x500.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/155/5af1ccf550f7c49105a7b9ac016e4597_320.mp4"
      },
      {
        "id": "ts-7",
        "title": "Love Story",
        "album": "Fearless",
        "duration": 235,
        "coverUrl": "https://c.saavncdn.com/531/Fearless-Big-Machine-Radio-Release-Special-English-2018-20231130020201-500x500.jpg",
        "year": "2008",
        "audioUrl": "https://aac.saavncdn.com/531/437e4c91a0986b75ea4704bacd693b4b_320.mp4"
      },
      {
        "id": "ts-8",
        "title": "Style",
        "album": "1989",
        "duration": 231,
        "coverUrl": "https://c.saavncdn.com/886/1989-English-2014-20240119005634-500x500.jpg",
        "year": "2014",
        "audioUrl": "https://aac.saavncdn.com/886/125a8cc6a7ae3bec90644a27b9dccfd4_320.mp4"
      },
      {
        "id": "ts-9",
        "title": "Fortnight (feat. Post Malone)",
        "album": "The Tortured Poets Department",
        "duration": 228,
        "coverUrl": "https://c.saavncdn.com/126/The-Life-of-a-Showgirl-English-2025-20251003103620-500x500.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/223/934bcccf1a3ee3677ddc1dde28fe6bd5_320.mp4"
      },
      {
        "id": "ts-10",
        "title": "Don't Blame Me",
        "album": "Reputation",
        "duration": 236,
        "coverUrl": "https://c.saavncdn.com/126/The-Life-of-a-Showgirl-English-2025-20251003103620-500x500.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/140/28cfe42a78a3adbf818b0fec0d1db7a6_320.mp4"
      },
      {
        "id": "ts-11",
        "title": "August",
        "album": "Folklore",
        "duration": 261,
        "coverUrl": "https://c.saavncdn.com/023/the-ladies-lunching-chapter-English-2021-20260614135013-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/633/61a9e9512dac0a8d0d82ecd9e2e02bf9_320.mp4"
      },
      {
        "id": "ts-12",
        "title": "You Belong With Me",
        "album": "Fearless",
        "duration": 231,
        "coverUrl": "https://c.saavncdn.com/126/The-Life-of-a-Showgirl-English-2025-20251003103620-500x500.jpg",
        "year": "2008",
        "audioUrl": "https://aac.saavncdn.com/531/1bc368d823b2beffa86b3070a2b0ed62_320.mp4"
      }
    ]
  },
  {
    "id": "billie-eilish",
    "name": "Billie Eilish",
    "query": "Billie Eilish",
    "region": "pop",
    "country": "🇺🇸 USA",
    "monthlyListeners": "99.8M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/92/9f/69/929f69f1-9977-3a44-d674-11f70c852d1b/24UMGIM36186.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80",
    "bio": "Grammy & Oscar-winning vanguard shaping intimate alt-pop, whispered vocal textures, and bold production.",
    "topHit": "Birds of a Feather",
    "songs": [
      {
        "id": "be-1",
        "title": "Birds of a Feather",
        "album": "Hit Me Hard and Soft",
        "duration": 196,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/92/9f/69/929f69f1-9977-3a44-d674-11f70c852d1b/24UMGIM36186.rgb.jpg/600x600bb.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/707/761fa325ce0600e1463336f0431d82b3_320.mp4"
      },
      {
        "id": "be-2",
        "title": "Bad Guy",
        "album": "When We All Fall Asleep",
        "duration": 194,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/1a/37/d1/1a37d1b1-8508-54f2-f541-bf4e437dda76/19UMGIM05028.rgb.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/025/3b05d69eea7b4fec5e71c8a8a36007ad_320.mp4"
      },
      {
        "id": "be-3",
        "title": "Happier Than Ever",
        "album": "Happier Than Ever",
        "duration": 298,
        "coverUrl": "https://c.saavncdn.com/701/happier-than-ever-English-2021-20251009151609-500x500.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/707/2cc706e7e580b688701851881c16d691_320.mp4"
      },
      {
        "id": "be-4",
        "title": "Lovely (with Khalid)",
        "album": "Don't Smile at Me",
        "duration": 200,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/27/94/d4/2794d4fc-c3e2-2373-3e6c-dd82fd5aefe6/18UMGIM18200.rgb.jpg/600x600bb.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/947/580fe2c0cb03ba147b00a4b2261764d4_320.mp4"
      },
      {
        "id": "be-5",
        "title": "Ocean Eyes",
        "album": "Don't Smile at Me",
        "duration": 200,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/02/1d/30/021d3036-5503-3ed3-df00-882f2833a6ae/17UM1IM17026.rgb.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/890/5ea8074602b9767d466731a1c74dc315_320.mp4"
      },
      {
        "id": "be-6",
        "title": "Everything I Wanted",
        "album": "Single",
        "duration": 245,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/c5/6c/b1/c56cb16a-52c3-33b5-5189-6c65028001fb/19UM1IM00404.rgb.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/462/e3f3e9fa6185544fa140abb3c4a57342_320.mp4"
      },
      {
        "id": "be-7",
        "title": "What Was I Made For?",
        "album": "Barbie The Album",
        "duration": 222,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/7d/64/76/7d64761e-a9b3-6754-8ae1-b457338beead/23UMGIM77779.rgb.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/367/4720ed797f42d5c63276924471a894d8_320.mp4"
      },
      {
        "id": "be-8",
        "title": "When the Party's Over",
        "album": "When We All Fall Asleep",
        "duration": 196,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/1a/37/d1/1a37d1b1-8508-54f2-f541-bf4e437dda76/19UMGIM05028.rgb.jpg/600x600bb.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/640/f5a013cf3d00b1e03941a0cd39f9375f_320.mp4"
      },
      {
        "id": "be-9",
        "title": "Lunch",
        "album": "Hit Me Hard and Soft",
        "duration": 179,
        "coverUrl": "https://c.saavncdn.com/707/HIT-ME-HARD-AND-SOFT-English-2024-20240517063536-500x500.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/707/f0beadeedd491f449ea00edd82a7827f_320.mp4"
      },
      {
        "id": "be-10",
        "title": "Chihiro",
        "album": "Hit Me Hard and Soft",
        "duration": 303,
        "coverUrl": "https://c.saavncdn.com/707/HIT-ME-HARD-AND-SOFT-English-2024-20240517063536-500x500.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/707/d041e561276b83be087adf4f4d6d4afa_320.mp4"
      }
    ]
  },
  {
    "id": "bruno-mars",
    "name": "Bruno Mars",
    "query": "Bruno Mars",
    "region": "pop",
    "country": "🇺🇸 USA",
    "monthlyListeners": "118.2M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/57/e8/7b/57e87ba0-5057-9bb9-c247-ce7dbe426e89/24UMGIM55213.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&auto=format&fit=crop&q=80",
    "bio": "Showman extraordinaire with multi-diamond singles, timeless funk charisma, and infectious soul hooks.",
    "topHit": "Die With A Smile",
    "songs": [
      {
        "id": "bm-1",
        "title": "Die With A Smile (with Lady Gaga)",
        "album": "Single",
        "duration": 252,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/11/ae/f2/11aef294-f57c-bab9-c9fc-529162984e62/24UMGIM85348.rgb.jpg/600x600bb.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/060/05bb6ae7a01edcbd8e0d859d2fa1d83d_320.mp4"
      },
      {
        "id": "bm-2",
        "title": "Uptown Funk (feat. Mark Ronson)",
        "album": "Uptown Special",
        "duration": 270,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/7e/30/c5/7e30c572-aa47-5f7b-c6fd-42d50cd2c56d/886444959797.jpg/600x600bb.jpg",
        "year": "2014",
        "audioUrl": "https://aac.saavncdn.com/049/5118387f6549c47bef98a2d5a92e00a8_320.mp4"
      },
      {
        "id": "bm-3",
        "title": "That's What I Like",
        "album": "24K Magic",
        "duration": 206,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e3/47/a0/e347a0cc-87ce-5d05-d560-176c7d48f66e/075679904119.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/126/92f8cfeb935049da436424e9ab72faca_320.mp4"
      },
      {
        "id": "bm-4",
        "title": "24K Magic",
        "album": "24K Magic",
        "duration": 226,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e3/47/a0/e347a0cc-87ce-5d05-d560-176c7d48f66e/075679904119.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/938/869f2f86745affa8a3a6fd080ae70c7b_320.mp4"
      },
      {
        "id": "bm-5",
        "title": "Locked Out of Heaven",
        "album": "Unorthodox Jukebox",
        "duration": 233,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e0/a4/7c/e0a47c6f-005a-9f9f-ce29-8e858e2bcfcb/075679957283.jpg/600x600bb.jpg",
        "year": "2012",
        "audioUrl": "https://aac.saavncdn.com/856/f3262b71c2fb02053ace66085efa74a2_320.mp4"
      },
      {
        "id": "bm-6",
        "title": "When I Was Your Man",
        "album": "Unorthodox Jukebox",
        "duration": 213,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e0/a4/7c/e0a47c6f-005a-9f9f-ce29-8e858e2bcfcb/075679957283.jpg/600x600bb.jpg",
        "year": "2012",
        "audioUrl": "https://aac.saavncdn.com/658/da47f6b7d28f2462618464ba560ffd9a_320.mp4"
      },
      {
        "id": "bm-7",
        "title": "Just the Way You Are",
        "album": "Doo-Wops & Hooligans",
        "duration": 220,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/98/ae/c2/98aec2e1-3be4-0311-1b44-69348fc87abb/075679956484.jpg/600x600bb.jpg",
        "year": "2010",
        "audioUrl": "https://aac.saavncdn.com/310/b979b4865347c932406bb222fc537cc1_320.mp4"
      },
      {
        "id": "bm-8",
        "title": "Grenade",
        "album": "Doo-Wops & Hooligans",
        "duration": 222,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/52/b1/45/52b1452b-229e-78db-231b-7b43fa0077cc/075679956491.jpg/600x600bb.jpg",
        "year": "2010",
        "audioUrl": "https://aac.saavncdn.com/750/9197fffcb21f8e21f6658e45a66c5e3d_320.mp4"
      },
      {
        "id": "bm-9",
        "title": "Treasure",
        "album": "Unorthodox Jukebox",
        "duration": 178,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/15/63/53/156353b8-d45b-a17d-f553-2d125aeb3cb3/075679957474.jpg/600x600bb.jpg",
        "year": "2012",
        "audioUrl": "https://aac.saavncdn.com/658/609f7e527d5c8e004187b8de57bea110_320.mp4"
      },
      {
        "id": "bm-10",
        "title": "Leave the Door Open (Silk Sonic)",
        "album": "An Evening with Silk Sonic",
        "duration": 242,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/c5/33/dc/c533dc8e-2baa-94f9-22be-e6e28945f932/075679754134.jpg/600x600bb.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/585/dfeae83665f6b611759056eada62f8c8_320.mp4"
      }
    ]
  },
  {
    "id": "dua-lipa",
    "name": "Dua Lipa",
    "query": "Dua Lipa",
    "region": "pop",
    "country": "🇬🇧 UK / Albania",
    "monthlyListeners": "76.4M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/6c/11/d6/6c11d681-aa3a-d59e-4c2e-f77e181026ab/190295092665.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80",
    "bio": "British-Albanian pop powerhouse driving modern disco-pop anthems and chart dominance.",
    "topHit": "Levitating",
    "songs": [
      {
        "id": "dl-1",
        "title": "Levitating",
        "album": "Future Nostalgia",
        "duration": 203,
        "coverUrl": "https://c.saavncdn.com/665/Future-Nostalgia-English-2020-20260306223201-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/665/7790c3b9097592113008eaf1031d6e57_320.mp4"
      },
      {
        "id": "dl-2",
        "title": "Don't Start Now",
        "album": "Future Nostalgia",
        "duration": 183,
        "coverUrl": "https://c.saavncdn.com/417/Grand-Theft-Auto-VI-The-Album-English-2026-20261121013234-500x500.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/175/ebe4bde7f08c39cc9f98596f9b0d943f_320.mp4"
      },
      {
        "id": "dl-3",
        "title": "Dance The Night",
        "album": "Barbie The Album",
        "duration": 176,
        "coverUrl": "https://c.saavncdn.com/417/Grand-Theft-Auto-VI-The-Album-English-2026-20261121013234-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/768/c2893da4dd0f422fed60e7dc16120e16_320.mp4"
      },
      {
        "id": "dl-4",
        "title": "New Rules",
        "album": "Dua Lipa",
        "duration": 209,
        "coverUrl": "https://c.saavncdn.com/343/New-Rules-English-2017-20250327204128-500x500.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/812/099424085f4b2b64ffe259ccde3cbbea_320.mp4"
      },
      {
        "id": "dl-5",
        "title": "Physical",
        "album": "Future Nostalgia",
        "duration": 193,
        "coverUrl": "https://c.saavncdn.com/417/Grand-Theft-Auto-VI-The-Album-English-2026-20261121013234-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/404/0f0070a33851059cca2ef13609f4d235_320.mp4"
      },
      {
        "id": "dl-6",
        "title": "Break My Heart",
        "album": "Future Nostalgia",
        "duration": 221,
        "coverUrl": "https://c.saavncdn.com/417/Grand-Theft-Auto-VI-The-Album-English-2026-20261121013234-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/214/21a72910894e50979b109637dd752e55_320.mp4"
      },
      {
        "id": "dl-7",
        "title": "Houdini",
        "album": "Radical Optimism",
        "duration": 185,
        "coverUrl": "https://c.saavncdn.com/091/Houdini-English-2023-20231110015054-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/091/0d3cfd6080a23f13ace1c38c3296e18f_320.mp4"
      },
      {
        "id": "dl-8",
        "title": "Training Season",
        "album": "Radical Optimism",
        "duration": 209,
        "coverUrl": "https://c.saavncdn.com/062/Training-Season-English-2024-20240220134756-500x500.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/062/7ee3c0def5574244c8f63fdc4eb63cee_320.mp4"
      },
      {
        "id": "dl-9",
        "title": "IDGAF",
        "album": "Dua Lipa",
        "duration": 217,
        "coverUrl": "https://c.saavncdn.com/417/Grand-Theft-Auto-VI-The-Album-English-2026-20261121013234-500x500.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/812/96bed89f97e4a16d45d7243df0890261_320.mp4"
      },
      {
        "id": "dl-10",
        "title": "Cold Heart (with Elton John)",
        "album": "The Lockdown Sessions",
        "duration": 202,
        "coverUrl": "https://c.saavncdn.com/417/Grand-Theft-Auto-VI-The-Album-English-2026-20261121013234-500x500.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/068/4713e678613f5aad6701d9e94c31b9db_320.mp4"
      }
    ]
  },
  {
    "id": "kendrick-lamar",
    "name": "Kendrick Lamar",
    "query": "Kendrick Lamar",
    "region": "hiphop",
    "country": "🇺🇸 USA",
    "monthlyListeners": "71.2M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/ab/16/ef/ab16efe9-e7f1-66ec-021c-5592a23f0f9e/17UMGIM88793.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=1200&auto=format&fit=crop&q=80",
    "bio": "Pulitzer Prize winner, lyrical titan, and one of the greatest rappers of all time.",
    "topHit": "Not Like Us",
    "songs": [
      {
        "id": "kl-1",
        "title": "Not Like Us",
        "album": "Single",
        "duration": 274,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/31/3a/3f/313a3fbc-bb8f-80c7-b5a2-e226869a38cd/24UMGIM51924.rgb.jpg/600x600bb.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/974/4a0d062679a537a93da367a9e4b6e3cb_320.mp4"
      },
      {
        "id": "kl-2",
        "title": "HUMBLE.",
        "album": "DAMN.",
        "duration": 177,
        "coverUrl": "https://c.saavncdn.com/717/DAMN-English-2017-20260605183016-500x500.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/717/9e986333e516f97d57caf70faa2043de_320.mp4"
      },
      {
        "id": "kl-3",
        "title": "DNA.",
        "album": "DAMN.",
        "duration": 185,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/94/28/36/94283609-93bb-db1c-e997-44e82c157e90/00602567261216.rgb.jpg/600x600bb.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/193/aa09c6c79e168599dea9fbf9aea06777_320.mp4"
      },
      {
        "id": "kl-4",
        "title": "Alright",
        "album": "To Pimp a Butterfly",
        "duration": 219,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/600x600bb.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/049/8a52a70a416aad4ceb2ee7562c034f65_320.mp4"
      },
      {
        "id": "kl-5",
        "title": "Money Trees",
        "album": "good kid, m.A.A.d city",
        "duration": 386,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/36/86/ec/3686ec99-dec4-0a01-8b74-2d8a9a0263a7/12UMGIM52988.rgb.jpg/600x600bb.jpg",
        "year": "2012",
        "audioUrl": "https://aac.saavncdn.com/430/b5193a7297a0723d9ed89e4de1ac5974_320.mp4"
      },
      {
        "id": "kl-6",
        "title": "Swimming Pools (Drank)",
        "album": "good kid, m.A.A.d city",
        "duration": 313,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/36/86/ec/3686ec99-dec4-0a01-8b74-2d8a9a0263a7/12UMGIM52988.rgb.jpg/600x600bb.jpg",
        "year": "2012",
        "audioUrl": "https://aac.saavncdn.com/861/11bbb0cdbaa93c4f6ee70ad8e72211d5_320.mp4"
      },
      {
        "id": "kl-7",
        "title": "All the Stars (with SZA)",
        "album": "Black Panther",
        "duration": 232,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/4d/16/55/4d165549-3d11-86dc-fcbf-be7fe0bcadfb/18UMGIM00002.rgb.jpg/600x600bb.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/942/d23f9499a146ac1ac91f09f464bca6c3_320.mp4"
      },
      {
        "id": "kl-8",
        "title": "King Kunta",
        "album": "To Pimp a Butterfly",
        "duration": 234,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b5/a6/91/b5a69171-5232-3d5b-9c15-8963802f83dd/15UMGIM15814.rgb.jpg/600x600bb.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/049/4bb9010a66f1818b22bac990997b9813_320.mp4"
      },
      {
        "id": "kl-9",
        "title": "LOVE. (feat. Zacari)",
        "album": "DAMN.",
        "duration": 213,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/86/c9/bb/86c9bb30-fe3d-442e-33c1-c106c4d23705/17UMGIM88776.rgb.jpg/600x600bb.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/717/11f51d798f712e490d59b577f3148ae9_320.mp4"
      },
      {
        "id": "kl-10",
        "title": "Bitch, Don't Kill My Vibe",
        "album": "good kid, m.A.A.d city",
        "duration": 310,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/36/86/ec/3686ec99-dec4-0a01-8b74-2d8a9a0263a7/12UMGIM52988.rgb.jpg/600x600bb.jpg",
        "year": "2012",
        "audioUrl": "https://aac.saavncdn.com/430/6bea41968d98b284ca0f3328bcdbd016_320.mp4"
      }
    ]
  },
  {
    "id": "travis-scott",
    "name": "Travis Scott",
    "query": "Travis Scott",
    "region": "hiphop",
    "country": "🇺🇸 USA",
    "monthlyListeners": "68.5M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e7/49/8f/e7498f65-df8f-bead-d6e3-2a8d4d642a79/886447235317.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&auto=format&fit=crop&q=80",
    "bio": "Pioneering trap architect and psychedelic rap visionary behind landmark stadium anthems.",
    "topHit": "Goosebumps",
    "songs": [
      {
        "id": "ts-r1",
        "title": "Goosebumps",
        "album": "Birds in the Trap",
        "duration": 243,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/b8/e5/27/b8e527c8-aaf4-c7b7-5562-c479458ed7d9/886446092645.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/291/1c1345a81ceb4aac9558c248d907075a_320.mp4"
      },
      {
        "id": "ts-r2",
        "title": "SICKO MODE",
        "album": "ASTROWORLD",
        "duration": 312,
        "coverUrl": "https://c.saavncdn.com/169/ASTROWORLD-English-2018-20190328195029-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/169/bb0ae388f4ef98787d73495bf237ee25_320.mp4"
      },
      {
        "id": "ts-r3",
        "title": "FE!N (feat. Playboi Carti)",
        "album": "UTOPIA",
        "duration": 191,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/7d/4f/94/7d4f9468-56e1-3a2d-7186-c8088170ef58/196871341899.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/882/a787117873ad2aff5ad382cb96d5801a_320.mp4"
      },
      {
        "id": "ts-r4",
        "title": "HIGHEST IN THE ROOM",
        "album": "Single",
        "duration": 175,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/d2/2d/6b/d22d6b0f-68dd-0eeb-92b4-9b6f4a43e85f/886448047452.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/792/73869152a03ba75e2674c0fee340a8f5_320.mp4"
      },
      {
        "id": "ts-r5",
        "title": "BUTTERFLY EFFECT",
        "album": "ASTROWORLD",
        "duration": 190,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/30/66/90/306690d4-2a29-402e-e406-6b319ce7731a/886447227169.jpg/600x600bb.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/169/f90571966897ca0d08d008c7197865ff_320.mp4"
      },
      {
        "id": "ts-r6",
        "title": "MY EYES",
        "album": "UTOPIA",
        "duration": 251,
        "coverUrl": "https://c.saavncdn.com/882/UTOPIA-English-2023-20230728085013-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/882/b9ef2073a95241ee133ec432e3654755_320.mp4"
      },
      {
        "id": "ts-r7",
        "title": "I KNOW ?",
        "album": "UTOPIA",
        "duration": 211,
        "coverUrl": "https://c.saavncdn.com/882/UTOPIA-English-2023-20230728085013-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/882/0f7afd57c7344972acde1adec3b7d26f_320.mp4"
      },
      {
        "id": "ts-r8",
        "title": "Antidote",
        "album": "Rodeo",
        "duration": 262,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/6d/fb/f1/6dfbf17d-4032-f585-35ad-f3f9b6859cd9/886445460421.jpg/600x600bb.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/421/426069deb7a9ad1385d31cd3bc9293d5_320.mp4"
      },
      {
        "id": "ts-r9",
        "title": "STARGAZING",
        "album": "ASTROWORLD",
        "duration": 270,
        "coverUrl": "https://c.saavncdn.com/169/ASTROWORLD-English-2018-20190328195029-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/169/d20de341d0d6846446d5a7452a8e1af0_320.mp4"
      },
      {
        "id": "ts-r10",
        "title": "TELEKINESIS",
        "album": "UTOPIA",
        "duration": 353,
        "coverUrl": "https://c.saavncdn.com/882/UTOPIA-English-2023-20230728085013-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/882/4c087b27d6208bc267660646bdbc3178_320.mp4"
      }
    ]
  },
  {
    "id": "drake",
    "name": "Drake",
    "query": "Drake",
    "region": "hiphop",
    "country": "🇨🇦 Canada",
    "monthlyListeners": "88.1M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/bb/6d/8f/bb6d8f67-6d04-10b5-dd62-eb5809ac54fc/00602567879152.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop&q=80",
    "bio": "Streaming record king and cultural architect shaping modern melody, hip-hop, and R&B worldwide.",
    "topHit": "God's Plan",
    "songs": [
      {
        "id": "dr-1",
        "title": "God's Plan",
        "album": "Scorpion",
        "duration": 198,
        "coverUrl": "https://c.saavncdn.com/152/Scorpion-English-2018-20180701062706-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/152/ff77c15a4e8d258ce599e29d3e81991d_320.mp4"
      },
      {
        "id": "dr-2",
        "title": "One Dance",
        "album": "Views",
        "duration": 173,
        "coverUrl": "https://c.saavncdn.com/521/Views-English-2016-20240201113111-500x500.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/521/d027519787725d447dc66ad347722617_320.mp4"
      },
      {
        "id": "dr-3",
        "title": "Passionfruit",
        "album": "More Life",
        "duration": 298,
        "coverUrl": "https://c.saavncdn.com/406/More-Life-English-2017-20200328182433-500x500.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/406/86ca70e871f11d99ee59b4edadd31519_320.mp4"
      },
      {
        "id": "dr-4",
        "title": "Hotline Bling",
        "album": "Views",
        "duration": 267,
        "coverUrl": "https://c.saavncdn.com/521/Views-English-2016-20240201113111-500x500.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/521/16a6ac712181a76ccfeba92b7369ca16_320.mp4"
      },
      {
        "id": "dr-5",
        "title": "In My Feelings",
        "album": "Scorpion",
        "duration": 217,
        "coverUrl": "https://c.saavncdn.com/152/Scorpion-English-2018-20180701062706-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/152/206ca0cd28a2bac1b75a857f3bc5cce6_320.mp4"
      },
      {
        "id": "dr-6",
        "title": "Hold On, We're Going Home",
        "album": "Nothing Was the Same",
        "duration": 227,
        "coverUrl": "https://c.saavncdn.com/521/Views-English-2016-20240201113111-500x500.jpg",
        "year": "2013",
        "audioUrl": "https://aac.saavncdn.com/709/e905c294fb502ad2d47d25bdf737760b_320.mp4"
      },
      {
        "id": "dr-7",
        "title": "Rich Flex (with 21 Savage)",
        "album": "Her Loss",
        "duration": 239,
        "coverUrl": "https://c.saavncdn.com/521/Views-English-2016-20240201113111-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/180/e366ea4e6ea5ec4c0bab783bb3ec4f7f_320.mp4"
      },
      {
        "id": "dr-8",
        "title": "Jimmy Cooks (feat. 21 Savage)",
        "album": "Honestly, Nevermind",
        "duration": 218,
        "coverUrl": "https://c.saavncdn.com/386/Honestly-Nevermind-English-2022-20220617103817-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/386/6a26806e3ca733bbc03922a123f73900_320.mp4"
      },
      {
        "id": "dr-9",
        "title": "Nonstop",
        "album": "Scorpion",
        "duration": 238,
        "coverUrl": "https://c.saavncdn.com/521/Views-English-2016-20240201113111-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/152/b21958c562b553b56eb9df12fbf3f3ad_320.mp4"
      },
      {
        "id": "dr-10",
        "title": "First Person Shooter (feat. J. Cole)",
        "album": "For All The Dogs",
        "duration": 247,
        "coverUrl": "https://c.saavncdn.com/145/For-All-The-Dogs-English-2023-20231021090451-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/145/574a54d51d0472296b1660632da5119a_320.mp4"
      }
    ]
  },
  {
    "id": "eminem",
    "name": "Eminem",
    "query": "Eminem",
    "region": "hiphop",
    "country": "🇺🇸 USA",
    "monthlyListeners": "74.9M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/49/2c/16/492c1618-544d-2587-094c-009b059ba96f/00602567850359.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80",
    "bio": "Rap icon, lyrical technical master, and the best-selling rap artist in global music history.",
    "topHit": "Lose Yourself",
    "songs": [
      {
        "id": "em-1",
        "title": "Lose Yourself",
        "album": "8 Mile",
        "duration": 326,
        "coverUrl": "https://c.saavncdn.com/810/Just-Lose-It-English-2004-20190314081750-500x500.jpg",
        "year": "2002",
        "audioUrl": "https://aac.saavncdn.com/934/f9eb5732f5c0f0c7a69c35d315f64a08_320.mp4"
      },
      {
        "id": "em-2",
        "title": "Without Me",
        "album": "The Eminem Show",
        "duration": 290,
        "coverUrl": "https://c.saavncdn.com/934/Curtain-Call-The-Hits-English-2005-20250826045028-500x500.jpg",
        "year": "2002",
        "audioUrl": "https://aac.saavncdn.com/934/c102186cbe0576e0f4bc9d30cfa1b730_320.mp4"
      },
      {
        "id": "em-3",
        "title": "The Real Slim Shady",
        "album": "The Marshall Mathers LP",
        "duration": 284,
        "coverUrl": "https://c.saavncdn.com/941/Curtain-Call-The-Hits-English-2005-20250827231103-500x500.jpg",
        "year": "2000",
        "audioUrl": "https://aac.saavncdn.com/934/489d33c4a225c7ec41e34b4dd8b85a65_320.mp4"
      },
      {
        "id": "em-4",
        "title": "Mockingbird",
        "album": "Encore",
        "duration": 250,
        "coverUrl": "https://c.saavncdn.com/857/Mockingbird-English-2005-20190208151031-500x500.jpg",
        "year": "2004",
        "audioUrl": "https://aac.saavncdn.com/857/d211e1efacfa0b0cb188c7c73085cc06_320.mp4"
      },
      {
        "id": "em-5",
        "title": "Love The Way You Lie (feat. Rihanna)",
        "album": "Recovery",
        "duration": 263,
        "coverUrl": "https://c.saavncdn.com/527/Recovery-Explicit-Version-2010-500x500.jpg",
        "year": "2010",
        "audioUrl": "https://aac.saavncdn.com/558/f606dc34841f317e7c9b4733d7205089_320.mp4"
      },
      {
        "id": "em-6",
        "title": "Till I Collapse",
        "album": "The Eminem Show",
        "duration": 297,
        "coverUrl": "https://c.saavncdn.com/020/The-Eminem-Show-Unknown-2007-20250826100622-500x500.jpg",
        "year": "2002",
        "audioUrl": "https://aac.saavncdn.com/020/d0a7641689b4a3df14ffef4f19073b22_320.mp4"
      },
      {
        "id": "em-7",
        "title": "Not Afraid",
        "album": "Recovery",
        "duration": 248,
        "coverUrl": "https://c.saavncdn.com/985/Not-Afraid-Explicit-Version-2010-500x500.jpg",
        "year": "2010",
        "audioUrl": "https://aac.saavncdn.com/985/812326607359bbf694cd6fb94302f5e0_320.mp4"
      },
      {
        "id": "em-8",
        "title": "Stan (feat. Dido)",
        "album": "The Marshall Mathers LP",
        "duration": 404,
        "coverUrl": "https://c.saavncdn.com/857/Mockingbird-English-2005-20190208151031-500x500.jpg",
        "year": "2000",
        "audioUrl": "https://aac.saavncdn.com/941/a3058e00d9520a3cd61442efae68f4df_320.mp4"
      },
      {
        "id": "em-9",
        "title": "Godzilla (feat. Juice WRLD)",
        "album": "Music to Be Murdered By",
        "duration": 210,
        "coverUrl": "https://c.saavncdn.com/830/Music-To-Be-Murdered-By-English-2020-20200117040807-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/830/e17defe16f9e3eda8895f83cb4676ab5_320.mp4"
      },
      {
        "id": "em-10",
        "title": "Houdini",
        "album": "The Death of Slim Shady",
        "duration": 227,
        "coverUrl": "https://c.saavncdn.com/857/Mockingbird-English-2005-20190208151031-500x500.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/575/c9684da08f7845eaeee48736f70f882d_320.mp4"
      }
    ]
  },
  {
    "id": "bts",
    "name": "BTS",
    "query": "BTS",
    "region": "kpop",
    "country": "🇰🇷 South Korea",
    "monthlyListeners": "35.4M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/86/78/b4/8678b4b3-2341-7239-b6cb-bcfdaef0e4e0/196922656545_Cover.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80",
    "bio": "Historic global megastars who shattered language barriers and achieved worldwide stadium supremacy.",
    "topHit": "Dynamite",
    "songs": [
      {
        "id": "bts-1",
        "title": "Dynamite",
        "album": "BE",
        "duration": 199,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/918/3807a1963a5be3627a52d144ec8b6f1b_320.mp4"
      },
      {
        "id": "bts-2",
        "title": "Butter",
        "album": "Butter",
        "duration": 164,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/341/37c6c013f5c646371e940a63cc0b7350_320.mp4"
      },
      {
        "id": "bts-3",
        "title": "Boy With Luv (feat. Halsey)",
        "album": "Map of the Soul: Persona",
        "duration": 229,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/713/5f94170614d3c6cd79217571f9564191_320.mp4"
      },
      {
        "id": "bts-4",
        "title": "Spring Day",
        "album": "You Never Walk Alone",
        "duration": 274,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/494/e6e31496450296cdb65d6aa1e082d6c4_320.mp4"
      },
      {
        "id": "bts-5",
        "title": "Blood Sweat & Tears",
        "album": "Wings",
        "duration": 217,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/494/67a12efa56b29dde8491c0260285f7c0_320.mp4"
      },
      {
        "id": "bts-6",
        "title": "Fake Love",
        "album": "Love Yourself: Tear",
        "duration": 242,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/591/223c0fa4054f3c1eea314bd029306d65_320.mp4"
      },
      {
        "id": "bts-7",
        "title": "DNA",
        "album": "Love Yourself: Her",
        "duration": 223,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/341/aaf5d6ca4bc0a63c4c619f1a2910d21a_320.mp4"
      },
      {
        "id": "bts-8",
        "title": "Life Goes On",
        "album": "BE",
        "duration": 207,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/341/98c1d8f101f51c85488e46312566ab4b_320.mp4"
      },
      {
        "id": "bts-9",
        "title": "MIC Drop",
        "album": "Love Yourself: Her",
        "duration": 237,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/591/a20fc869b1442eeb4186dff611524421_320.mp4"
      },
      {
        "id": "bts-10",
        "title": "Idol",
        "album": "Love Yourself: Answer",
        "duration": 223,
        "coverUrl": "https://c.saavncdn.com/341/Proof-Korean-2022-20220614202104-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/591/82cedb14c513e45d565c315625ba0248_320.mp4"
      }
    ]
  },
  {
    "id": "blackpink",
    "name": "BLACKPINK",
    "query": "BLACKPINK",
    "region": "kpop",
    "country": "🇰🇷 South Korea",
    "monthlyListeners": "31.2M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/72/48/88/72488832-558c-fcba-4aa0-03d88dc79eb3/22UMGIM87808.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&auto=format&fit=crop&q=80",
    "bio": "The biggest girl group in the world, combining cutting-edge trap EDM, high-fashion visuals, and record-breaking anthems.",
    "topHit": "How You Like That",
    "songs": [
      {
        "id": "bp-1",
        "title": "How You Like That",
        "album": "The Album",
        "duration": 181,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/c3/64/46/c364465f-6271-8aae-93a8-b9979d2befe5/20UMGIM82075.rgb.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/756/337b2f38993184fb53da2be17a7897ae_320.mp4"
      },
      {
        "id": "bp-2",
        "title": "Kill This Love",
        "album": "Kill This Love",
        "duration": 189,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/d6/2a/db/d62adbe1-6994-581c-b3b2-aeacafa35c1d/19UMGIM30819.rgb.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/969/c4927230e229de72eda8c0b77c85fa8f_320.mp4"
      },
      {
        "id": "bp-3",
        "title": "Pink Venom",
        "album": "Born Pink",
        "duration": 186,
        "coverUrl": "https://c.saavncdn.com/786/Pink-Venom-Korean-2022-20231121061633-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/786/45fcf2d2ae5f53cea9f898a5d9168270_320.mp4"
      },
      {
        "id": "bp-4",
        "title": "DDU-DU DDU-DU",
        "album": "Square Up",
        "duration": 209,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/5e/5d/c3/5e5dc3a6-797b-dee5-9f51-2dcbf447c48e/19UMGIM05046.rgb.jpg/600x600bb.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/587/8bfefe8c349aa53c0605ffb5f3ab23e5_320.mp4"
      },
      {
        "id": "bp-5",
        "title": "Shut Down",
        "album": "Born Pink",
        "duration": 175,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/94/b6/96/94b696c4-63be-8196-cae6-1f81be0a4cbe/22UM1IM01017.rgb.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/847/66f63a62b0e435358c1e3123a1f5d528_320.mp4"
      },
      {
        "id": "bp-6",
        "title": "As If It's Your Last",
        "album": "Single",
        "duration": 213,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/0b/d6/6e/0bd66efc-caba-41e0-7d84-c92e925b1d94/as_if_its_your_last.jpg/600x600bb.jpg",
        "year": "2017",
        "audioUrl": "https://aac.saavncdn.com/174/25ded0bd246d1f3e406f48df05b99074_320.mp4"
      },
      {
        "id": "bp-7",
        "title": "Lovesick Girls",
        "album": "The Album",
        "duration": 192,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/c3/64/46/c364465f-6271-8aae-93a8-b9979d2befe5/20UMGIM82075.rgb.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/185/e264b759dfc77592fe7d581d27b1be6e_320.mp4"
      },
      {
        "id": "bp-8",
        "title": "Boombayah",
        "album": "Square One",
        "duration": 240,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/66/1f/06/661f06a5-a04a-be0a-8683-4ff5123bda1e/blackpink_fin0807.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/174/0f546656f6c8f8aa50aa6cc03b777849_320.mp4"
      },
      {
        "id": "bp-9",
        "title": "Playing with Fire",
        "album": "Square Two",
        "duration": 197,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/89/eb/82/89eb82a7-52ec-9e02-87e9-fcc0ac7e0377/BLACKPINK_SQUARE2-1.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/174/56a56087e2fbf3f8fa46ac606d34dbab_320.mp4"
      },
      {
        "id": "bp-10",
        "title": "Whistle",
        "album": "Square One",
        "duration": 211,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/66/1f/06/661f06a5-a04a-be0a-8683-4ff5123bda1e/blackpink_fin0807.jpg/600x600bb.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/174/e5e4b941939e51452e3279bed54bccb7_320.mp4"
      }
    ]
  },
  {
    "id": "newjeans",
    "name": "NewJeans",
    "query": "NewJeans",
    "region": "kpop",
    "country": "🇰🇷 South Korea",
    "monthlyListeners": "21.5M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/63/e5/e2/63e5e2e4-829b-924d-a1dc-8058a1d69bd4/196922462702_Cover.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop&q=80",
    "bio": "Fresh Y2K-inspired sensation bringing effortless retro R&B and UK garage grooves to contemporary K-Pop.",
    "topHit": "Super Shy",
    "songs": [
      {
        "id": "nj-1",
        "title": "Super Shy",
        "album": "Get Up",
        "duration": 154,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d3/4b/7e/d34b7e1e-af3b-43b6-2949-7a8c652a1bc9/196922462726_Cover.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/702/8f059bf537fc05028aec83af21fe06b4_320.mp4"
      },
      {
        "id": "nj-2",
        "title": "OMG",
        "album": "OMG",
        "duration": 212,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/48/96/08/4896085e-b550-cb0a-3e5b-1f203521cb82/196922265464_Cover.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/464/972b52c5834bd58e2215d331d5e3263f_320.mp4"
      },
      {
        "id": "nj-3",
        "title": "Hype Boy",
        "album": "New Jeans",
        "duration": 179,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/4e/64/34/4e64344b-3ac6-c503-2c41-257a15401416/192641873096_Cover.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/096/376f44c0031a50e3f728610251d2f523_320.mp4"
      },
      {
        "id": "nj-4",
        "title": "Ditto",
        "album": "OMG",
        "duration": 185,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/f6/29/42/f629426e-92fe-535c-cbe4-76e70850819b/196922287107_Cover.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/107/51ba76194d05e0b299fdf3ae99877000_320.mp4"
      },
      {
        "id": "nj-5",
        "title": "Attention",
        "album": "New Jeans",
        "duration": 180,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/4e/64/34/4e64344b-3ac6-c503-2c41-257a15401416/192641873096_Cover.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/096/e827c842b9179927644b6639088d6cfb_320.mp4"
      },
      {
        "id": "nj-6",
        "title": "ETA",
        "album": "Get Up",
        "duration": 151,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d3/4b/7e/d34b7e1e-af3b-43b6-2949-7a8c652a1bc9/196922462726_Cover.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/726/f1f9bd07b09173cdc848d09eb959bfcc_320.mp4"
      },
      {
        "id": "nj-7",
        "title": "Cool With You",
        "album": "Get Up",
        "duration": 147,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d3/4b/7e/d34b7e1e-af3b-43b6-2949-7a8c652a1bc9/196922462726_Cover.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/726/fed696c2c050b66800fc0519a5b8e3e9_320.mp4"
      },
      {
        "id": "nj-8",
        "title": "Cookie",
        "album": "New Jeans",
        "duration": 235,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/4e/64/34/4e64344b-3ac6-c503-2c41-257a15401416/192641873096_Cover.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/096/9c266893c1d962b9d36b960d3b78f8da_320.mp4"
      },
      {
        "id": "nj-9",
        "title": "How Sweet",
        "album": "How Sweet",
        "duration": 219,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bf/68/ca/bf68ca64-4acd-543f-bc78-455f11f06105/196922889738_Cover.jpg/600x600bb.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/738/6ca79b3f481e2f492b8d1cf97d759274_320.mp4"
      },
      {
        "id": "nj-10",
        "title": "Bubble Gum",
        "album": "How Sweet",
        "duration": 200,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bf/68/ca/bf68ca64-4acd-543f-bc78-455f11f06105/196922889738_Cover.jpg/600x600bb.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/738/49fd54fc5d6dd627778953dc1fcd6dc5_320.mp4"
      }
    ]
  },
  {
    "id": "bad-bunny",
    "name": "Bad Bunny",
    "query": "Bad Bunny",
    "region": "latin",
    "country": "🇵🇷 Puerto Rico",
    "monthlyListeners": "74.2M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e7/7d/47/e77d4736-b0d4-e2ee-5f81-fe8407f69eb8/1801.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&auto=format&fit=crop&q=80",
    "bio": "Puerto Rican global icon, Spotify streaming king, and the defining voice of contemporary urban music.",
    "topHit": "Tití Me Preguntó",
    "songs": [
      {
        "id": "bb-1",
        "title": "Tití Me Preguntó",
        "album": "Un Verano Sin Ti",
        "duration": 243,
        "coverUrl": "https://c.saavncdn.com/585/All-Set-Punjabi-2023-20230120134709-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/068/a539331b4a388b39f5912b69330464cd_320.mp4"
      },
      {
        "id": "bb-2",
        "title": "Me Porto Bonito (with Chencho Corleone)",
        "album": "Un Verano Sin Ti",
        "duration": 178,
        "coverUrl": "https://c.saavncdn.com/585/All-Set-Punjabi-2023-20230120134709-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/068/afa80068ef1e6db9d08e1c100bf2afff_320.mp4"
      },
      {
        "id": "bb-3",
        "title": "Moscow Mule",
        "album": "Un Verano Sin Ti",
        "duration": 245,
        "coverUrl": "https://c.saavncdn.com/585/All-Set-Punjabi-2023-20230120134709-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/068/93d10139e6b056defdfbfb85cd2dcf05_320.mp4"
      },
      {
        "id": "bb-4",
        "title": "DÁKITI (with Jhayco)",
        "album": "El Último Tour Del Mundo",
        "duration": 205,
        "coverUrl": "https://c.saavncdn.com/585/All-Set-Punjabi-2023-20230120134709-500x500.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/201/8cfd8efcd6eb4953d7be69926ebdf66b_320.mp4"
      },
      {
        "id": "bb-5",
        "title": "Yonaguni",
        "album": "Single",
        "duration": 206,
        "coverUrl": "https://c.saavncdn.com/585/All-Set-Punjabi-2023-20230120134709-500x500.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/308/78a9533fe5ed37b214da6219c52c0754_320.mp4"
      },
      {
        "id": "bb-6",
        "title": "Monaco",
        "album": "Nadie Sabe Lo Que Va a Pasar Mañana",
        "duration": 267,
        "coverUrl": "https://c.saavncdn.com/585/All-Set-Punjabi-2023-20230120134709-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/897/a9c754bd31123821c52a23c1899b1839_320.mp4"
      },
      {
        "id": "bb-7",
        "title": "Callaita",
        "album": "Single",
        "duration": 250,
        "coverUrl": "https://c.saavncdn.com/585/All-Set-Punjabi-2023-20230120134709-500x500.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/068/b0a1ee8e1d6d9daac7a90ec99878ce5f_320.mp4"
      },
      {
        "id": "bb-8",
        "title": "Ojitos Lindos (with Bomba Estéreo)",
        "album": "Un Verano Sin Ti",
        "duration": 258,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/3e/04/eb/3e04ebf6-370f-f59d-ec84-2c2643db92f1/196626945068.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/068/6ecec6331ff7afca5e98438295a32012_320.mp4"
      },
      {
        "id": "bb-9",
        "title": "Efecto",
        "album": "Un Verano Sin Ti",
        "duration": 213,
        "coverUrl": "https://c.saavncdn.com/585/All-Set-Punjabi-2023-20230120134709-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/068/5f261a91e207579d9419048756aec568_320.mp4"
      },
      {
        "id": "bb-10",
        "title": "MIA (feat. Drake)",
        "album": "X 100PRE",
        "duration": 210,
        "coverUrl": "https://c.saavncdn.com/585/All-Set-Punjabi-2023-20230120134709-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/984/8f6004c30148a26fac7dfa7675128427_320.mp4"
      }
    ]
  },
  {
    "id": "rosalia",
    "name": "Rosalía",
    "query": "Rosalia",
    "region": "latin",
    "country": "🇪🇸 Spain",
    "monthlyListeners": "33.8M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/af/e7/99/afe799da-5901-bbc0-601f-ed41bba34011/197999013255_cover.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80",
    "bio": "Spanish musical visionary who elevated classic flamenco into high-concept urban pop and international acclaim.",
    "topHit": "DESPECHÁ",
    "songs": [
      {
        "id": "ro-1",
        "title": "DESPECHÁ",
        "album": "MOTOMAMI+",
        "duration": 157,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/af/e7/99/afe799da-5901-bbc0-601f-ed41bba34011/197999013255_cover.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/798/01b3834b24d15c8a9cf99308cf39703d_320.mp4"
      },
      {
        "id": "ro-2",
        "title": "Con Altura (with J Balvin)",
        "album": "Single",
        "duration": 161,
        "coverUrl": "https://c.saavncdn.com/925/Con-Altura-Spanish-2019-20190328165553-500x500.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/925/533e2190a38cdf373c53da6289b73eba_320.mp4"
      },
      {
        "id": "ro-3",
        "title": "LA FAMA (feat. The Weeknd)",
        "album": "MOTOMAMI",
        "duration": 197,
        "coverUrl": "https://c.saavncdn.com/266/MOTOMAMI-Spanish-2022-20220907032214-500x500.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/266/150189cefdc5f0965fd6512da1c0077c_320.mp4"
      },
      {
        "id": "ro-4",
        "title": "MALAMENTE",
        "album": "El Mal Querer",
        "duration": 150,
        "coverUrl": "https://c.saavncdn.com/139/El-Mal-Querer-Spanish-2018-20181015073147-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/139/50cc7f5809e22a3067946a445a940772_320.mp4"
      },
      {
        "id": "ro-5",
        "title": "BIZCOCHITO",
        "album": "MOTOMAMI",
        "duration": 109,
        "coverUrl": "https://c.saavncdn.com/266/MOTOMAMI-Spanish-2022-20220907032214-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/266/3eefee33979f4a496351e7df070ac507_320.mp4"
      },
      {
        "id": "ro-6",
        "title": "SAOKO",
        "album": "MOTOMAMI",
        "duration": 137,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/30/9a/76/309a7687-ea54-c426-5786-0251310e5069/197187398171.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/266/1d688905e27999967e59eb01d25a0106_320.mp4"
      },
      {
        "id": "ro-7",
        "title": "TKN (with Travis Scott)",
        "album": "Single",
        "duration": 129,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/af/e7/99/afe799da-5901-bbc0-601f-ed41bba34011/197999013255_cover.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/568/c648a7cde98344eae42ec979959ee276_320.mp4"
      },
      {
        "id": "ro-8",
        "title": "LLYLM",
        "album": "Single",
        "duration": 179,
        "coverUrl": "https://c.saavncdn.com/290/LLYLM-Spanish-2023-20230124034305-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/290/0c23f3ebaf6d3598aa87fb6d94525438_320.mp4"
      },
      {
        "id": "ro-9",
        "title": "PIENSO EN TU MIRÁ",
        "album": "El Mal Querer",
        "duration": 193,
        "coverUrl": "https://c.saavncdn.com/139/El-Mal-Querer-Spanish-2018-20181015073147-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/895/58913fe763475b2b36d44a4663f4714c_320.mp4"
      },
      {
        "id": "ro-10",
        "title": "CANDY",
        "album": "MOTOMAMI",
        "duration": 193,
        "coverUrl": "https://c.saavncdn.com/266/MOTOMAMI-Spanish-2022-20220907032214-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/266/514dbe39e99315363481db93a70138ba_320.mp4"
      }
    ]
  },
  {
    "id": "burna-boy",
    "name": "Burna Boy",
    "query": "Burna Boy",
    "region": "afrobeats",
    "country": "🇳🇬 Nigeria",
    "monthlyListeners": "26.4M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b2/b4/7c/b2b47cf9-d8e2-53f6-5c62-c974d665c95b/22UMGIM08994.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80",
    "bio": "Grammy-winning African Giant bridging Afrofusion, reggae dancehall, and global stadium tours.",
    "topHit": "Last Last",
    "songs": [
      {
        "id": "bb-a1",
        "title": "Last Last",
        "album": "Love, Damini",
        "duration": 172,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/ca/eb/31/caeb3173-eaf0-0cd5-65ea-585adfe312ba/075679745156.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/156/fb425fb9648f45315f3684bf6de8b8b3_320.mp4"
      },
      {
        "id": "bb-a2",
        "title": "City Boys",
        "album": "I Told Them...",
        "duration": 153,
        "coverUrl": "https://c.saavncdn.com/786/City-Boys-English-2023-20230919070350-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/786/f4005eac075050f4c8f0d326ecdcc8a5_320.mp4"
      },
      {
        "id": "bb-a3",
        "title": "On the Low",
        "album": "African Giant",
        "duration": 185,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/8d/58/f1/8d58f169-5f12-3574-3ba1-3a482eefe459/075679849304.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/304/b4de643952cd96593a7ae38008ea83df_320.mp4"
      },
      {
        "id": "bb-a4",
        "title": "Ye",
        "album": "Outside",
        "duration": 231,
        "coverUrl": "https://c.saavncdn.com/037/Dai-Dai-English-2026-20260807003044-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/540/4bec5bef3aeeda3901e43727eacec8a9_320.mp4"
      },
      {
        "id": "bb-a5",
        "title": "It's Plenty",
        "album": "Love, Damini",
        "duration": 216,
        "coverUrl": "https://c.saavncdn.com/037/Dai-Dai-English-2026-20260807003044-500x500.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/156/68d7c6cc8b6360391248d552b3394874_320.mp4"
      },
      {
        "id": "bb-a6",
        "title": "For My Hand (feat. Ed Sheeran)",
        "album": "Love, Damini",
        "duration": 159,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/ca/eb/31/caeb3173-eaf0-0cd5-65ea-585adfe312ba/075679745156.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/156/351e49fe0b4cbce0469b9b41252c17fc_320.mp4"
      },
      {
        "id": "bb-a7",
        "title": "Gbona",
        "album": "African Giant",
        "duration": 187,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/8d/58/f1/8d58f169-5f12-3574-3ba1-3a482eefe459/075679849304.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/304/8f0d6257ae1b890d2672d14f40c5ac97_320.mp4"
      },
      {
        "id": "bb-a8",
        "title": "Anybody",
        "album": "African Giant",
        "duration": 188,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/8d/58/f1/8d58f169-5f12-3574-3ba1-3a482eefe459/075679849304.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/304/a7c4f6b05c2d4038fc672c18df02d2f8_320.mp4"
      },
      {
        "id": "bb-a9",
        "title": "Kilometer",
        "album": "Love, Damini",
        "duration": 153,
        "coverUrl": "https://c.saavncdn.com/037/Dai-Dai-English-2026-20260807003044-500x500.jpg",
        "year": "2021",
        "youtubeId": "eKv5CBr-kKo"
      },
      {
        "id": "bb-a10",
        "title": "Higher",
        "album": "Single",
        "duration": 182,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/7a/8d/f0/7a8df039-2e09-30c8-a5f2-dea19a596b4d/075679644152.jpg/600x600bb.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/152/781bb6dee59b3f2b672f70b89b6d9cff_320.mp4"
      }
    ]
  },
  {
    "id": "rema",
    "name": "Rema",
    "query": "Rema",
    "region": "afrobeats",
    "country": "🇳🇬 Nigeria",
    "monthlyListeners": "34.8M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b2/b4/7c/b2b47cf9-d8e2-53f6-5c62-c974d665c95b/22UMGIM08994.rgb.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&auto=format&fit=crop&q=80",
    "bio": "Nigerian Afrorave prodigy who created the most streamed African song in history and spearheaded global Afrobeats dominance.",
    "topHit": "Calm Down",
    "songs": [
      {
        "id": "rm-1",
        "title": "Calm Down (with Selena Gomez)",
        "album": "Rave & Climax",
        "duration": 239,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b2/b4/7c/b2b47cf9-d8e2-53f6-5c62-c974d665c95b/22UMGIM08994.rgb.jpg/600x600bb.jpg",
        "year": "2022",
        "audioUrl": "https://aac.saavncdn.com/635/a6f90fa7e20fadde15e58b3acbef1b2b_320.mp4"
      },
      {
        "id": "rm-2",
        "title": "Benin Boys (feat. Shallipopi)",
        "album": "HEIS",
        "duration": 191,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/9d/f2/6d/9df26db8-92c6-41d8-81da-2bc68bdb471f/24UMGIM62607.rgb.jpg/600x600bb.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/362/d356141aed8b4c6b253a2d70d2c815d6_320.mp4"
      },
      {
        "id": "rm-3",
        "title": "Soundgasm",
        "album": "Rave & Climax",
        "duration": 204,
        "coverUrl": "https://c.saavncdn.com/533/Sport-Girls-Motivation-English-2026-20261109044248-500x500.jpg",
        "year": "2021",
        "audioUrl": "https://aac.saavncdn.com/635/bce53481d4f8aaaebb3b70d8f3e8db68_320.mp4"
      },
      {
        "id": "rm-4",
        "title": "Charm",
        "album": "Rave & Roses Ultra",
        "duration": 204,
        "coverUrl": "https://c.saavncdn.com/780/Afrobeats-chill-English-2026-20261111014506-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/780/b217fd0708599dfe54b7e3e530130d9d_320.mp4"
      },
      {
        "id": "rm-5",
        "title": "Dumebi",
        "album": "Rema",
        "duration": 164,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/d2/b2/02/d2b20200-8cd2-be33-1f87-43fb3d981f8e/19UMGIM82727.rgb.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/674/c1e87629b6e4116bc5a8c0e60b7d77f7_320.mp4"
      },
      {
        "id": "rm-6",
        "title": "Holiday",
        "album": "Rave & Roses Ultra",
        "duration": 159,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/54/69/0f/54690f2c-0b36-5c86-0296-98ec3ef51260/23SYMIM02992.rgb.jpg/600x600bb.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/090/07eb8e164d055d0e1637c731378e5cfa_320.mp4"
      },
      {
        "id": "rm-7",
        "title": "Ginger Me",
        "album": "Single",
        "duration": 205,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/14/53/3a/14533ac7-f0fe-1e18-67a7-b3555ca098e1/20UMGIM44276.rgb.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/510/8ca5601b6210f2a4136b7e5e03bb98a5_320.mp4"
      },
      {
        "id": "rm-8",
        "title": "Iron Man",
        "album": "Rema",
        "duration": 187,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/cd/7a/41/cd7a4150-3efd-731f-5104-04653312fbf7/20UMGIM51463.rgb.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/674/737d1247c1acbbd58fbe6464a52c6b9d_320.mp4"
      },
      {
        "id": "rm-9",
        "title": "Lady",
        "album": "Bad Commando",
        "duration": 228,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/ce/0f/63/ce0f6311-a629-ca1b-6b65-155f8fc06a92/19UMGIM82739.rgb.jpg/600x600bb.jpg",
        "year": "2019",
        "audioUrl": "https://aac.saavncdn.com/295/fb99dbe049432a547aa2fd2d40a8b9d8_320.mp4"
      },
      {
        "id": "rm-10",
        "title": "Woman",
        "album": "Single",
        "duration": 239,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/78/9a/de/789adec5-2425-0289-6ba1-0d9712e4e307/20UMGIM54303.rgb.jpg/600x600bb.jpg",
        "year": "2020",
        "audioUrl": "https://aac.saavncdn.com/452/9ecee1884ddc68f612f3e0d92448a4d7_320.mp4"
      }
    ]
  },
  {
    "id": "linkin-park",
    "name": "Linkin Park",
    "query": "Linkin Park",
    "region": "rock",
    "country": "🇺🇸 USA",
    "monthlyListeners": "44.8M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/53/a7/7f/53a77fab-c54c-a57b-8130-248fc12d0c80/093624948995.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=1200&auto=format&fit=crop&q=80",
    "bio": "One of the most impactful rock bands in history, uniting alt-metal, hip-hop, electronics, and unforgettable raw emotion.",
    "topHit": "In the End",
    "songs": [
      {
        "id": "lp-1",
        "title": "In the End",
        "album": "Hybrid Theory",
        "duration": 216,
        "coverUrl": "https://c.saavncdn.com/061/Hybrid-Theory-English-2013-500x500.jpg",
        "year": "2000",
        "audioUrl": "https://aac.saavncdn.com/061/ab4579c0c01de5581877437c389b3156_320.mp4"
      },
      {
        "id": "lp-2",
        "title": "Numb",
        "album": "Meteora",
        "duration": 185,
        "coverUrl": "https://c.saavncdn.com/845/Papercuts-English-2024-20240511014821-500x500.jpg",
        "year": "2003",
        "audioUrl": "https://aac.saavncdn.com/966/53ddb7952555de25b9d304c362676b2e_320.mp4"
      },
      {
        "id": "lp-3",
        "title": "Faint",
        "album": "Meteora",
        "duration": 162,
        "coverUrl": "https://c.saavncdn.com/869/Meteora-DMD-Album-3-Bonus-Tracks-English-2013-500x500.jpg",
        "year": "2003",
        "audioUrl": "https://aac.saavncdn.com/085/ee49cadd1f5aac2db086910e3ddb518d_320.mp4"
      },
      {
        "id": "lp-4",
        "title": "Crawling",
        "album": "Hybrid Theory",
        "duration": 209,
        "coverUrl": "https://c.saavncdn.com/061/Hybrid-Theory-English-2013-500x500.jpg",
        "year": "2000",
        "audioUrl": "https://aac.saavncdn.com/061/9d91320326981c6724c7071591a18da7_320.mp4"
      },
      {
        "id": "lp-5",
        "title": "What I've Done",
        "album": "Minutes to Midnight",
        "duration": 205,
        "coverUrl": "https://c.saavncdn.com/845/Papercuts-English-2024-20240511014821-500x500.jpg",
        "year": "2007",
        "audioUrl": "https://aac.saavncdn.com/845/444eb1b24bed5800d0a447f65f41b3cd_320.mp4"
      },
      {
        "id": "lp-6",
        "title": "Somewhere I Belong",
        "album": "Meteora",
        "duration": 213,
        "coverUrl": "https://c.saavncdn.com/869/Meteora-DMD-Album-3-Bonus-Tracks-English-2013-500x500.jpg",
        "year": "2003",
        "audioUrl": "https://aac.saavncdn.com/869/1fbc9444f3c87488bc387a234fd3bbeb_320.mp4"
      },
      {
        "id": "lp-7",
        "title": "Bleed It Out",
        "album": "Minutes to Midnight",
        "duration": 164,
        "coverUrl": "https://c.saavncdn.com/061/Hybrid-Theory-English-2013-500x500.jpg",
        "year": "2007",
        "audioUrl": "https://aac.saavncdn.com/708/f0ccdf2237716a6997d8c6750ac3818c_320.mp4"
      },
      {
        "id": "lp-8",
        "title": "One Step Closer",
        "album": "Hybrid Theory",
        "duration": 157,
        "coverUrl": "https://c.saavncdn.com/061/Hybrid-Theory-English-2013-500x500.jpg",
        "year": "2000",
        "audioUrl": "https://aac.saavncdn.com/061/7a97cec7364fb8e3636b8fb4de0acb4c_320.mp4"
      },
      {
        "id": "lp-9",
        "title": "Breaking the Habit",
        "album": "Meteora",
        "duration": 196,
        "coverUrl": "https://c.saavncdn.com/061/Hybrid-Theory-English-2013-500x500.jpg",
        "year": "2003",
        "audioUrl": "https://aac.saavncdn.com/869/e288b5364ec1aeb669a173d561983e67_320.mp4"
      },
      {
        "id": "lp-10",
        "title": "Castle of Glass",
        "album": "Living Things",
        "duration": 205,
        "coverUrl": "https://c.saavncdn.com/845/Papercuts-English-2024-20240511014821-500x500.jpg",
        "year": "2012",
        "audioUrl": "https://aac.saavncdn.com/479/6bd52797a59f7bd8e41270a4edd09cd2_320.mp4"
      },
      {
        "id": "lp-11",
        "title": "The Emptiness Machine",
        "album": "From Zero",
        "duration": 190,
        "coverUrl": "https://c.saavncdn.com/395/The-Emptiness-Machine-English-2024-20240905014818-500x500.jpg",
        "year": "2024",
        "audioUrl": "https://aac.saavncdn.com/395/5c48f8636a7317c91b18cb1f50e69ab7_320.mp4"
      },
      {
        "id": "lp-12",
        "title": "Papercut",
        "album": "Hybrid Theory",
        "duration": 185,
        "coverUrl": "https://c.saavncdn.com/061/Hybrid-Theory-English-2013-500x500.jpg",
        "year": "2000",
        "audioUrl": "https://aac.saavncdn.com/845/a7d162bbbcdfc4fbce6e4433b113f6f8_320.mp4"
      }
    ]
  },
  {
    "id": "queen",
    "name": "Queen",
    "query": "Queen",
    "region": "rock",
    "country": "🇬🇧 UK",
    "monthlyListeners": "51.3M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8b/0a/ea/8b0aea60-6f4a-195b-5958-cdf459c2333b/602527644271.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80",
    "bio": "Immortal British rock royalty featuring Freddie Mercury’s operatic brilliance and unforgettable stadium anthems.",
    "topHit": "Bohemian Rhapsody",
    "songs": [
      {
        "id": "qn-1",
        "title": "Bohemian Rhapsody",
        "album": "A Night at the Opera",
        "duration": 354,
        "coverUrl": "https://c.saavncdn.com/264/A-Night-At-The-Opera-English-2026-20260617043345-500x500.jpg",
        "year": "1975",
        "audioUrl": "https://aac.saavncdn.com/285/d9149bb073b722d5b07e650d37ef574c_320.mp4"
      },
      {
        "id": "qn-2",
        "title": "Don't Stop Me Now",
        "album": "Jazz",
        "duration": 209,
        "coverUrl": "https://c.saavncdn.com/171/The-Platinum-Collection-English-2026-20260617043512-500x500.jpg",
        "year": "1978",
        "audioUrl": "https://aac.saavncdn.com/171/9bd42339ef0833dfc4f92976574ab0b4_320.mp4"
      },
      {
        "id": "qn-3",
        "title": "Under Pressure (with David Bowie)",
        "album": "Hot Space",
        "duration": 248,
        "coverUrl": "https://c.saavncdn.com/201/50-Greatest-Baby-Lullabies-English-2010-500x500.jpg",
        "year": "1981",
        "audioUrl": "https://aac.saavncdn.com/171/d9f39a88c7eced4e2d06a5241154f73e_320.mp4"
      },
      {
        "id": "qn-4",
        "title": "Another One Bites the Dust",
        "album": "The Game",
        "duration": 215,
        "coverUrl": "https://c.saavncdn.com/847/Bohemian-Rhapsody-The-Original-Soundtrack-Unknown-2026-20260617043432-500x500.jpg",
        "year": "1980",
        "audioUrl": "https://aac.saavncdn.com/524/f873eb2a1cecb131b525c19a4741e621_320.mp4"
      },
      {
        "id": "qn-5",
        "title": "We Will Rock You",
        "album": "News of the World",
        "duration": 122,
        "coverUrl": "https://c.saavncdn.com/463/46664-Part-3-Amandla-English-2014-500x500.jpg",
        "year": "1977",
        "audioUrl": "https://aac.saavncdn.com/463/d44bf1b8f0003fa3b736364e9fd8e41d_320.mp4"
      },
      {
        "id": "qn-6",
        "title": "We Are the Champions",
        "album": "News of the World",
        "duration": 179,
        "coverUrl": "https://c.saavncdn.com/029/We-Are-The-Champions-We-Will-Rock-You-English-2026-20260710222624-500x500.jpg",
        "year": "1977",
        "audioUrl": "https://aac.saavncdn.com/470/b1666b346a788d9ad730ccd850a5daef_320.mp4"
      },
      {
        "id": "qn-7",
        "title": "Somebody to Love",
        "album": "A Day at the Races",
        "duration": 296,
        "coverUrl": "https://c.saavncdn.com/611/The-Perfect-Night-English-2025-20260408081719-500x500.jpg",
        "year": "1976",
        "audioUrl": "https://aac.saavncdn.com/196/01bd7426d7190c5c3f3b9085c591dd56_320.mp4"
      },
      {
        "id": "qn-8",
        "title": "Radio Ga Ga",
        "album": "The Works",
        "duration": 348,
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/62/2e/97/622e97c4-d620-2ae1-2a47-a32e16a01492/602567988847.jpg/600x600bb.jpg",
        "year": "1984",
        "audioUrl": "https://aac.saavncdn.com/354/c165736ae685dd3b7bda44bc67654f27_320.mp4"
      },
      {
        "id": "qn-9",
        "title": "Killer Queen",
        "album": "Sheer Heart Attack",
        "duration": 181,
        "coverUrl": "https://c.saavncdn.com/141/Sheer-Heart-Attack-Deluxe-Edition-English-2026-20260617043413-500x500.jpg",
        "year": "1974",
        "audioUrl": "https://aac.saavncdn.com/103/b329585671a7fa7958fa745d84c30bc1_320.mp4"
      },
      {
        "id": "qn-10",
        "title": "I Want to Break Free",
        "album": "The Works",
        "duration": 260,
        "coverUrl": "https://c.saavncdn.com/847/Bohemian-Rhapsody-The-Original-Soundtrack-Unknown-2026-20260617043432-500x500.jpg",
        "year": "1984",
        "audioUrl": "https://aac.saavncdn.com/847/50078a95329253940e2342a7e86d0a92_320.mp4"
      }
    ]
  },
  {
    "id": "daft-punk",
    "name": "Daft Punk",
    "query": "Daft Punk",
    "region": "edm",
    "country": "🇫🇷 France",
    "monthlyListeners": "28.9M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e8/43/5f/e8435ffa-b6b9-b171-40ab-4ff3959ab661/886443919266.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80",
    "bio": "Legendary French electronic pioneers who revolutionized house, disco, vocoder harmonies, and global electronic dance music.",
    "topHit": "Get Lucky",
    "songs": [
      {
        "id": "dp-1",
        "title": "Get Lucky (feat. Pharrell Williams)",
        "album": "Random Access Memories",
        "duration": 248,
        "coverUrl": "https://c.saavncdn.com/087/Random-Access-Memories-English-2013-20221004051235-500x500.jpg",
        "year": "2013",
        "audioUrl": "https://aac.saavncdn.com/087/e95aa7384006be6c608bc77ca69a87a8_320.mp4"
      },
      {
        "id": "dp-2",
        "title": "One More Time",
        "album": "Discovery",
        "duration": 320,
        "coverUrl": "https://c.saavncdn.com/157/One-More-Time-English-2000-20190606151152-500x500.jpg",
        "year": "2001",
        "audioUrl": "https://aac.saavncdn.com/157/55eb0510abfaaa2d1d0f4deba08d3495_320.mp4"
      },
      {
        "id": "dp-3",
        "title": "Harder, Better, Faster, Stronger",
        "album": "Discovery",
        "duration": 224,
        "coverUrl": "https://c.saavncdn.com/858/Harder-Better-Faster-Stronger-English-2001-20241008020354-500x500.jpg",
        "year": "2001",
        "audioUrl": "https://aac.saavncdn.com/858/a74c7bb79e0d0cb3c6454d25584ee933_320.mp4"
      },
      {
        "id": "dp-4",
        "title": "Around the World",
        "album": "Homework",
        "duration": 429,
        "coverUrl": "https://c.saavncdn.com/958/Homework-English-1997-20190607053122-500x500.jpg",
        "year": "1997",
        "audioUrl": "https://aac.saavncdn.com/958/d01823971ad096aca4c2badd8905c3a5_320.mp4"
      },
      {
        "id": "dp-5",
        "title": "Instant Crush (feat. Julian Casablancas)",
        "album": "Random Access Memories",
        "duration": 337,
        "coverUrl": "https://c.saavncdn.com/087/Random-Access-Memories-English-2013-20221004051235-500x500.jpg",
        "year": "2013",
        "audioUrl": "https://aac.saavncdn.com/087/0c2734ca6b474323f4d5f7c28571a981_320.mp4"
      },
      {
        "id": "dp-6",
        "title": "Da Funk",
        "album": "Homework",
        "duration": 328,
        "coverUrl": "https://c.saavncdn.com/087/Random-Access-Memories-English-2013-20221004051235-500x500.jpg",
        "year": "1995",
        "audioUrl": "https://aac.saavncdn.com/958/300aa13104040eafbcfa0cf8e48e39d6_320.mp4"
      },
      {
        "id": "dp-7",
        "title": "Lose Yourself to Dance (feat. Pharrell Williams)",
        "album": "Random Access Memories",
        "duration": 353,
        "coverUrl": "https://c.saavncdn.com/087/Random-Access-Memories-English-2013-20221004051235-500x500.jpg",
        "year": "2013",
        "audioUrl": "https://aac.saavncdn.com/087/a9197b6fae63e8f73079ee360293534b_320.mp4"
      },
      {
        "id": "dp-8",
        "title": "Digital Love",
        "album": "Discovery",
        "duration": 298,
        "coverUrl": "https://c.saavncdn.com/650/Discovery-English-1900-20250124073207-500x500.jpg",
        "year": "2001",
        "audioUrl": "https://aac.saavncdn.com/650/7cc0ed88492ff0c73533d8c6dd9c2b16_320.mp4"
      },
      {
        "id": "dp-9",
        "title": "Technologic",
        "album": "Human After All",
        "duration": 284,
        "coverUrl": "https://c.saavncdn.com/087/Random-Access-Memories-English-2013-20221004051235-500x500.jpg",
        "year": "2005",
        "audioUrl": "https://aac.saavncdn.com/252/70e6bf69499da01f6b0e067879a5c483_320.mp4"
      },
      {
        "id": "dp-10",
        "title": "Robot Rock",
        "album": "Human After All",
        "duration": 287,
        "coverUrl": "https://c.saavncdn.com/087/Random-Access-Memories-English-2013-20221004051235-500x500.jpg",
        "year": "2005",
        "audioUrl": "https://aac.saavncdn.com/252/2b93c55f023503cdc1859b46589a4d70_320.mp4"
      }
    ]
  },
  {
    "id": "calvin-harris",
    "name": "Calvin Harris",
    "query": "Calvin Harris",
    "region": "edm",
    "country": "🇬🇧 UK / Scotland",
    "monthlyListeners": "64.5M monthly listeners",
    "imageUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/da/50/cc/da50cc80-3515-a38d-369b-0d700ffd249d/886444820448.jpg/600x600bb.jpg",
    "bannerUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80",
    "bio": "Scottish producer and DJ mastermind behind the biggest festival anthems and dance-pop chart records in history.",
    "topHit": "Summer",
    "songs": [
      {
        "id": "ch-1",
        "title": "Summer",
        "album": "Motion",
        "duration": 222,
        "coverUrl": "https://c.saavncdn.com/352/Summer-2014-500x500.jpg",
        "year": "2014",
        "audioUrl": "https://aac.saavncdn.com/352/9f06684258f15ac7e3142582e0646260_320.mp4"
      },
      {
        "id": "ch-2",
        "title": "Feel So Close",
        "album": "18 Months",
        "duration": 206,
        "coverUrl": "https://c.saavncdn.com/999/18-Months-2012-500x500.jpg",
        "year": "2012",
        "audioUrl": "https://aac.saavncdn.com/999/03891e439a112cfd1a1a173811d05447_320.mp4"
      },
      {
        "id": "ch-3",
        "title": "One Kiss (with Dua Lipa)",
        "album": "Single",
        "duration": 214,
        "coverUrl": "https://c.saavncdn.com/296/96-Months-English-2024-20240807222634-500x500.jpg",
        "year": "2018",
        "audioUrl": "https://aac.saavncdn.com/360/6d1bc6b25bebc7226a40e13b33becd81_320.mp4"
      },
      {
        "id": "ch-4",
        "title": "This Is What You Came For (feat. Rihanna)",
        "album": "Single",
        "duration": 222,
        "coverUrl": "https://c.saavncdn.com/798/Mundial-2026-Copa-de-F-tbol-del-Mundo-2026-English-2026-20260714021441-500x500.jpg",
        "year": "2016",
        "audioUrl": "https://aac.saavncdn.com/296/84403ac931fd8354d7547964dbd2b653_320.mp4"
      },
      {
        "id": "ch-5",
        "title": "How Deep Is Your Love (with Disciples)",
        "album": "Single",
        "duration": 212,
        "coverUrl": "https://c.saavncdn.com/296/96-Months-English-2024-20240807222634-500x500.jpg",
        "year": "2015",
        "audioUrl": "https://aac.saavncdn.com/003/194bd18e305db8c908c8796de8ee9ad6_320.mp4"
      },
      {
        "id": "ch-6",
        "title": "We Found Love (feat. Rihanna)",
        "album": "Talk That Talk",
        "duration": 215,
        "coverUrl": "https://c.saavncdn.com/080/We-Found-Love-Extended-Version-English-2026-20260922063609-500x500.jpg",
        "year": "2011",
        "audioUrl": "https://aac.saavncdn.com/416/8f41cf5d1148f057cfbdb5a0d5713219_320.mp4"
      },
      {
        "id": "ch-7",
        "title": "Sweet Nothing (feat. Florence Welch)",
        "album": "18 Months",
        "duration": 212,
        "coverUrl": "https://c.saavncdn.com/999/18-Months-2012-500x500.jpg",
        "year": "2012",
        "audioUrl": "https://aac.saavncdn.com/999/f87d1aa7d071d4abc376983c69f36e91_320.mp4"
      },
      {
        "id": "ch-8",
        "title": "Outside (feat. Ellie Goulding)",
        "album": "Motion",
        "duration": 227,
        "coverUrl": "https://c.saavncdn.com/983/Outside-English-2014-500x500.jpg",
        "year": "2014",
        "audioUrl": "https://aac.saavncdn.com/983/52823d57a3c5bd1e553be154beec7223_320.mp4"
      },
      {
        "id": "ch-9",
        "title": "Blame (feat. John Newman)",
        "album": "Motion",
        "duration": 212,
        "coverUrl": "https://c.saavncdn.com/278/Blame-English-2014-20180503194153-500x500.jpg",
        "year": "2014",
        "audioUrl": "https://aac.saavncdn.com/448/d7165241550b1f4927aa101e5ae19f31_320.mp4"
      },
      {
        "id": "ch-10",
        "title": "Miracle (with Ellie Goulding)",
        "album": "Single",
        "duration": 186,
        "coverUrl": "https://c.saavncdn.com/296/96-Months-English-2024-20240807222634-500x500.jpg",
        "year": "2023",
        "audioUrl": "https://aac.saavncdn.com/475/7590c12e200f37478a0e9abfa5aa7df7_320.mp4"
      }
    ]
  }
];
/**
 * Builds an official "This Is [Artist Name]" playlist with the artist's portrait picture as the playlist logo,
 * containing ALL of their songs!
 */
export function buildArtistPlaylist(artist: WorldArtist): Playlist {
  return {
    id: `playlist-artist-${artist.id}`,
    name: `This Is ${artist.name}`,
    description: `The essential tracks, greatest hits, and complete discography of ${artist.name}. All in one playlist.`,
    coverUrl: artist.imageUrl, // Every artist's portrait picture on their playlist logo!
    author: 'Spootify',
    isCurated: true,
    accentColor: '#1ed760',
    tracks: artist.songs.map((s) => ({
      id: `artist-${artist.id}-${s.id}`,
      title: s.title,
      artist: artist.name,
      album: s.album || 'Single',
      duration: s.duration || 240,
      coverUrl: s.coverUrl || artist.imageUrl,
      genre: artist.region || 'Pop',
      bpm: 120,
      year: Number(s.year) || 2024,
      bitrate: '320 kbps MP3',
      isLossless: true,
      audioUrl: s.audioUrl || undefined,
      youtubeId: s.youtubeId || undefined,
    })),
  };
}

export const WORLD_ARTIST_PLAYLISTS: Playlist[] = WORLD_ARTISTS.map(buildArtistPlaylist);
