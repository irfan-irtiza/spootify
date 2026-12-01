declare module 'yt-search' {
  const yts: (query: string) => Promise<{
    videos: Array<{
      videoId: string;
      title: string;
      seconds: number;
      thumbnail?: string;
      image?: string;
      author?: { name?: string };
    }>;
  }>;
  export default yts;
}
