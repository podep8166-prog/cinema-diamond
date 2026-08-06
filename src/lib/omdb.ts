import { logger } from './logger';

export interface OMDBData {
  Title: string;
  Year: string;
  Rated: string;
  Released: string;
  Runtime: string;
  Genre: string;
  Director: string;
  Writer: string;
  Actors: string;
  Plot: string;
  Language: string;
  Country: string;
  Awards: string;
  Poster: string;
  Ratings: { Source: string; Value: string }[];
  Metascore: string;
  imdbRating: string;
  imdbVotes: string;
  imdbID: string;
  Type: string;
  DVD: string;
  BoxOffice: string;
  Production: string;
  Website: string;
  Response: string;
  Error?: string;
}

export async function fetchOMDbData(imdbId: string): Promise<OMDBData | null> {
  if (!imdbId) return null;
  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey) {
    logger.warn("OMDb", "OMDB_API_KEY is missing in environment variables. OMDb enrichment is disabled.");
    return null;
  }
  
  try {
    const res = await fetch(`https://www.omdbapi.com/?i=${imdbId}&apikey=${apiKey}&plot=full`, {
      next: { revalidate: 86400 }
    });
    
    if (!res.ok) {
      logger.warn("OMDb", `HTTP Error ${res.status}: ${res.statusText}`);
      return null;
    }
    
    const data = await res.json();
    if (data.Response === "False") {
      logger.warn("OMDb", `OMDb API Error for ${imdbId}: ${data.Error}`);
      return null;
    }
    
    return data;
  } catch (error) {
    logger.warn("OMDb", `Failed to fetch from OMDb for ${imdbId}:`, (error as any).message || error);
    return null;
  }
}
