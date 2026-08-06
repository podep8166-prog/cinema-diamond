import { logger } from './logger';

export interface TVMazeShow {
  id: number;
  url: string;
  name: string;
  type: string;
  language: string;
  genres: string[];
  status: string;
  runtime: number | null;
  averageRuntime: number | null;
  premiered: string | null;
  ended: string | null;
  officialSite: string | null;
  schedule: {
    time: string;
    days: string[];
  };
  rating: {
    average: number | null;
  };
  weight: number;
  network: {
    id: number;
    name: string;
    country: {
      name: string;
      code: string;
      timezone: string;
    };
    officialSite: string | null;
  } | null;
  webChannel: any | null;
  dvdCountry: any | null;
  externals: {
    tvrage: number | null;
    thetvdb: number | null;
    imdb: string | null;
  };
  image: {
    medium: string;
    original: string;
  } | null;
  summary: string | null;
  updated: number;
  _links: {
    self: { href: string };
    previousepisode?: { href: string };
    nextepisode?: { href: string };
  };
}

export interface TVMazeEpisode {
  id: number;
  url: string;
  name: string;
  season: number;
  number: number;
  type: string;
  airdate: string;
  airtime: string;
  airstamp: string;
  runtime: number | null;
  rating: { average: number | null };
  image: { medium: string; original: string } | null;
  summary: string | null;
  _links: { self: { href: string } };
}

export async function fetchTVMazeByIMDb(imdbId: string): Promise<TVMazeShow | null> {
  if (!imdbId) return null;
  try {
    const res = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${imdbId}`, {
      next: { revalidate: 86400 }
    });
    
    if (res.status === 404) return null;
    
    if (!res.ok) {
      logger.warn("TVMaze", `Lookup HTTP Error ${res.status}: ${res.statusText}`);
      return null;
    }
    
    const data = await res.json();
    return data;
  } catch (error) {
    logger.warn("TVMaze", `Failed to lookup show by IMDB ${imdbId}:`, (error as any).message || error);
    return null;
  }
}

export async function fetchTVMazeByTVDB(tvdbId: number | string): Promise<TVMazeShow | null> {
  if (!tvdbId) return null;
  try {
    const res = await fetch(`https://api.tvmaze.com/lookup/shows?thetvdb=${tvdbId}`, {
      next: { revalidate: 86400 }
    });
    
    if (res.status === 404) return null;
    
    if (!res.ok) {
      logger.warn("TVMaze", `Lookup HTTP Error ${res.status}: ${res.statusText}`);
      return null;
    }
    
    return await res.json();
  } catch (error) {
    logger.warn("TVMaze", `Failed to lookup show by TVDB ${tvdbId}:`, (error as any).message || error);
    return null;
  }
}

export async function fetchTVMazeEpisodes(tvmazeId: number): Promise<TVMazeEpisode[]> {
  if (!tvmazeId) return [];
  try {
    const res = await fetch(`https://api.tvmaze.com/shows/${tvmazeId}/episodes`, {
      next: { revalidate: 86400 }
    });
    
    if (!res.ok) {
      logger.warn("TVMaze", `Episodes HTTP Error ${res.status}: ${res.statusText}`);
      return [];
    }
    
    const data = await res.json();
    return data || [];
  } catch (error) {
    logger.warn("TVMaze", `Failed to fetch episodes for show ${tvmazeId}:`, (error as any).message || error);
    return [];
  }
}
