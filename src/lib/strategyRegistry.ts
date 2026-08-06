export interface StrategyConfig {
  id: string;
  name: string;
  priority: number;
}

export const StrategyRegistry: Record<string, StrategyConfig> = {
  TMDB: {
    id: "TMDB",
    name: "TMDB",
    priority: 100
  },
  IMDb: {
    id: "IMDb",
    name: "IMDb",
    priority: 90
  },
  TVMaze: {
    id: "TVMaze",
    name: "TVMaze",
    priority: 80
  },
  OriginalTitle: {
    id: "OriginalTitle",
    name: "Original Title",
    priority: 70
  },
  EnglishTitle: {
    id: "EnglishTitle",
    name: "English Title",
    priority: 60
  },
  ReleaseYear: {
    id: "ReleaseYear",
    name: "Release Year",
    priority: 50
  }
};

export function getStrategyPriority(strategyId: string): number {
  return StrategyRegistry[strategyId]?.priority || 0;
}
