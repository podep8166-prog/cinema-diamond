import { logger } from './logger';
const TMDB_API_KEY = process.env.TMDB_API_KEY || "7ed4e22f7350f5d715e45af0345641bc";
const BASE_URL = "https://api.themoviedb.org/3";
export const IMAGE_BASE_URL_ORIGINAL = "https://image.tmdb.org/t/p/original";
export const IMAGE_BASE_URL_W500 = "https://image.tmdb.org/t/p/w500";

export interface TMDBResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface Movie {
  id: number;
  title?: string;
  name?: string; 
  original_title?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  vote_count: number;
  media_type?: "movie" | "tv";
  origin_country?: string[];
  genre_ids?: number[];
}

async function fetchFromTMDB(url: string, defaultMediaType?: "movie" | "tv", retries = 2): Promise<Movie[]> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) {
      if (retries > 0) {
        logger.warn("TMDB", `TMDB API Error ${res.status}: Retrying... (${retries} left)`);
        await new Promise(r => setTimeout(r, 500));
        return fetchFromTMDB(url, defaultMediaType, retries - 1);
      }
      logger.warn("TMDB", `TMDB API Error ${res.status}: ${res.statusText} - ${url}`);
      return [];
    }
    const data: TMDBResponse<Movie> = await res.json();
    return (data.results || []).map(item => ({
      ...item,
      media_type: item.media_type || defaultMediaType || (item.name ? "tv" : "movie")
    }));
  } catch (error) {
    if (retries > 0) {
      logger.warn("TMDB", `TMDB fetch error: Retrying... (${retries} left)`);
      await new Promise(r => setTimeout(r, 500));
      return fetchFromTMDB(url, defaultMediaType, retries - 1);
    }
    logger.warn("TMDB", "fetch error:", (error as any).message || error);
    return [];
  }
}

export async function fetchTrendingMovies(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/trending/movie/day?api_key=${TMDB_API_KEY}&language=${lang}&page=${page}`, "movie");
}

export async function fetchTrendingTV(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/trending/tv/day?api_key=${TMDB_API_KEY}&language=${lang}&page=${page}`, "tv");
}

export async function fetchTopRatedMovies(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/movie/top_rated?api_key=${TMDB_API_KEY}&language=${lang}&page=${page}`, "movie");
}

export async function fetchPopularTV(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/tv/popular?api_key=${TMDB_API_KEY}&language=${lang}&page=${page}`, "tv");
}

export async function fetchNowPlayingMovies(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/movie/now_playing?api_key=${TMDB_API_KEY}&language=${lang}&page=${page}`, "movie");
}

export async function fetchEgyptianMovies(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&language=${lang}&with_origin_country=EG&sort_by=popularity.desc&page=${page}`, "movie");
}

export async function fetchTurkishSeries(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/discover/tv?api_key=${TMDB_API_KEY}&language=${lang}&with_origin_country=TR&sort_by=popularity.desc&page=${page}`, "tv");
}

export async function fetchAsianDrama(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/discover/tv?api_key=${TMDB_API_KEY}&language=${lang}&with_origin_country=KR&sort_by=popularity.desc&page=${page}`, "tv");
}

export async function fetchUpcomingMovies(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/movie/upcoming?api_key=${TMDB_API_KEY}&language=${lang}&page=${page}`, "movie");
}

export async function fetchByRegion(region: string, type: "movie" | "tv" = "movie", page: number = 1): Promise<Movie[]> {
  const endpoint = type === "tv" 
    ? `${BASE_URL}/discover/tv?api_key=${TMDB_API_KEY}&with_origin_country=${region}&sort_by=popularity.desc&page=${page}`
    : `${BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&with_origin_country=${region}&sort_by=popularity.desc&page=${page}`;
  return fetchFromTMDB(endpoint, type);
}

export async function fetchJapaneseAnime(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/discover/tv?api_key=${TMDB_API_KEY}&with_origin_country=JP&with_genres=16&sort_by=popularity.desc&page=${page}&language=${lang}`, "tv");
}

export async function fetchDocumentaries(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&with_genres=99&sort_by=popularity.desc&page=${page}&language=${lang}`, "movie");
}

export async function fetchClassicMovies(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&primary_release_date.lte=1980-12-31&sort_by=vote_average.desc&vote_count.gte=1000&page=${page}&language=${lang}`, "movie");
}

export async function fetchActionMovies(lang: string = "en-US", page: number = 1): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&with_genres=28&sort_by=popularity.desc&page=${page}&language=${lang}`, "movie");
}

export async function fetchFiltered(type: "movie" | "tv" | "all" | "anime", genre: string, region: string, page: number = 1, lang: string = "en-US"): Promise<Movie[]> {
  let endpoint = `${BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&language=${lang}&sort_by=popularity.desc&page=${page}`;
  if (type === "tv") {
    endpoint = `${BASE_URL}/discover/tv?api_key=${TMDB_API_KEY}&language=${lang}&sort_by=popularity.desc&page=${page}`;
  } else if (type === "anime") {
    endpoint = `${BASE_URL}/discover/tv?api_key=${TMDB_API_KEY}&language=${lang}&with_origin_country=JP&with_genres=16&sort_by=popularity.desc&page=${page}`;
  } else if (type === "all") {
    endpoint = `${BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&language=${lang}&sort_by=popularity.desc&page=${page}`;
  }
  if (genre && genre !== "all") {
    endpoint += `&with_genres=${genre}`;
  }
  if (region && region !== "all") {
    endpoint += `&with_origin_country=${region}`;
  }
  return fetchFromTMDB(endpoint, type === "tv" || type === "anime" ? "tv" : "movie");
}

export async function searchMulti(query: string, lang: string = "en-US"): Promise<Movie[]> {
  return fetchFromTMDB(`${BASE_URL}/search/multi?api_key=${TMDB_API_KEY}&language=${lang}&query=${encodeURIComponent(query)}&page=1&include_adult=false`);
}

export async function fetchMovieDetails(id: string, lang: string = "en-US", type?: "movie" | "tv"): Promise<any | null> {
  const append = "&append_to_response=credits,recommendations,similar,videos,external_ids";
  try {
    if (type === "tv") {
      const tvRes = await fetch(`${BASE_URL}/tv/${id}?api_key=${TMDB_API_KEY}&language=${lang}${append}`, { next: { revalidate: 3600 } });
      if (!tvRes.ok) return null;
      const tvData = await tvRes.json();
      return { ...tvData, media_type: "tv" };
    }
    const res = await fetch(`${BASE_URL}/movie/${id}?api_key=${TMDB_API_KEY}&language=${lang}${append}`, { next: { revalidate: 3600 } });
    if (!res.ok) {
      if (type === "movie") return null;
      const tvRes = await fetch(`${BASE_URL}/tv/${id}?api_key=${TMDB_API_KEY}&language=${lang}${append}`, { next: { revalidate: 3600 } });
      if (!tvRes.ok) return null;
      const tvData = await tvRes.json();
      return { ...tvData, media_type: "tv" };
    }
    const movieData = await res.json();
    return { ...movieData, media_type: "movie" };
  } catch (error) {
    logger.warn("TMDB", "fetchMovieDetails error:", (error as any).message || error);
    return null;
  }
}

export async function fetchMovieCollection(collectionId: string | number, lang: string = "en-US"): Promise<any | null> {
  try {
    const res = await fetch(`${BASE_URL}/collection/${collectionId}?api_key=${TMDB_API_KEY}&language=${lang}`, { next: { revalidate: 86400 } });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.parts) {
      data.parts = data.parts.map((p: any) => ({ ...p, media_type: "movie" }));
    }
    return data;
  } catch (error) {
    logger.warn("TMDB", "fetchMovieCollection error:", (error as any).message || error);
    return null;
  }
}

export async function fetchTVSeason(tvId: string | number, seasonNumber: number, lang: string = "en-US"): Promise<any | null> {
  try {
    const res = await fetch(`${BASE_URL}/tv/${tvId}/season/${seasonNumber}?api_key=${TMDB_API_KEY}&language=${lang}`, { next: { revalidate: 86400 } });
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    logger.warn("TMDB", "fetchTVSeason error:", (error as any).message || error);
    return null;
  }
}
