import { unstable_cache } from 'next/cache';
import { fetchTrendingMovies, fetchPopularTV, Movie } from './tmdb';

function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

export const getDynamicHeroMovies = unstable_cache(
  async (): Promise<Movie[]> => {
    try {
      // Fetch trending today
      const trending = await fetchTrendingMovies("en-US", 1);
      
      // Filter for high quality: high rating, has backdrop
      const highQuality = trending.filter(
        m => m.backdrop_path && m.vote_average && m.vote_average >= 6.5
      );

      // Deduplicate by ID
      const uniqueMap = new Map<number, Movie>();
      highQuality.forEach(m => uniqueMap.set(m.id, m));
      const uniqueMovies = Array.from(uniqueMap.values());

      if (uniqueMovies.length >= 5) {
        // Shuffle and pick 5
        return shuffleArray(uniqueMovies).slice(0, 5);
      }

      // If not enough trending, fallback to popular TV
      const popular = await fetchPopularTV("en-US", 1);
      const highQualityTV = popular.filter(
        m => m.backdrop_path && m.vote_average && m.vote_average >= 6.5
      );
      
      highQualityTV.forEach(m => uniqueMap.set(m.id, m));
      const combinedUnique = Array.from(uniqueMap.values());
      
      return shuffleArray(combinedUnique).slice(0, 5);

    } catch (error) {
      console.error("Hero cache fetch failed, returning empty fallback array", error);
      return [];
    }
  },
  ['hero-movies-cache-v2'], // Cache key
  { revalidate: 21600 } // 6 hours
);
