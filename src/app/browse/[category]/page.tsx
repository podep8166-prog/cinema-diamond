import {
  fetchTrendingMovies,
  fetchTrendingTV,
  fetchTopRatedMovies,
  fetchActionMovies,
  fetchJapaneseAnime,
  fetchEgyptianMovies,
  fetchTurkishSeries,
  fetchAsianDrama,
  fetchByRegion,
  fetchDocumentaries,
  fetchClassicMovies,
  fetchNowPlayingMovies,
  fetchUpcomingMovies,
  Movie,
} from "@/lib/tmdb";
import Navbar from "@/components/layout/Navbar";
import InfiniteMovieGrid from "@/components/ui/InfiniteMovieGrid";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface PageProps {
  params: Promise<{ category: string }>;
}

const CATEGORY_MAP: Record<string, { title: string; fetch: () => Promise<Movie[]> }> = {
  "trending-movies":  { title: "Trending Movies",     fetch: fetchTrendingMovies  },
  "trending-tv":      { title: "Trending TV Shows",   fetch: fetchTrendingTV      },
  "top-rated-movies": { title: "Top Rated All-Time",  fetch: fetchTopRatedMovies  },
  "action-movies":    { title: "Action Blockbusters", fetch: fetchActionMovies   },
  "anime":            { title: "Japanese Anime",      fetch: fetchJapaneseAnime  },
  "egyptian-movies":  { title: "Egyptian Cinema",     fetch: fetchEgyptianMovies },
  "turkish-series":   { title: "Turkish Series",      fetch: fetchTurkishSeries  },
  "korean-drama":     { title: "Korean Drama",        fetch: fetchAsianDrama     },
  "japanese-movies":  { title: "Japanese Cinema",     fetch: () => fetchByRegion("JP", "movie") },
  "spanish-movies":   { title: "Spanish Cinema",      fetch: () => fetchByRegion("ES", "movie") },
  "us-movies":        { title: "US Cinema",           fetch: () => fetchByRegion("US", "movie") },
  "saudi-movies":     { title: "Saudi Cinema",        fetch: () => fetchByRegion("SA", "movie") },
  "indian-movies":    { title: "Indian Cinema",       fetch: () => fetchByRegion("IN", "movie") },
  "documentaries":    { title: "Documentaries",       fetch: fetchDocumentaries },
  "classic-movies":   { title: "Classic Movies",      fetch: fetchClassicMovies },
  "now-playing":      { title: "Now Playing",         fetch: fetchNowPlayingMovies },
  "upcoming":         { title: "Upcoming",            fetch: fetchUpcomingMovies },
};

export default async function BrowseCategoryPage({ params }: PageProps) {
  const { category } = await params;
  const cat = CATEGORY_MAP[category];

  if (!cat) {
    return (
      <main className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="pt-28 pb-16 px-6 max-w-[1400px] mx-auto w-full text-center">
          <h1 className="text-3xl font-black text-text mb-4">Category Not Found</h1>
          <Link href="/" className="text-primary hover:underline">← Back to Home</Link>
        </div>
      </main>
    );
  }

  const movies = await cat.fetch();

  return (
    <main className="min-h-screen bg-background flex flex-col overflow-x-hidden">
      <Navbar />
      <div className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto w-full">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6 text-sm text-silver/60">
          <Link href="/" className="hover:text-text transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-text font-medium">{cat.title}</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-black text-text mb-8 tracking-tight">
          {cat.title}
          <span className="ml-4 text-base font-medium text-silver">({movies.length} titles)</span>
        </h1>

        {movies.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-silver text-lg">No content available right now.</p>
          </div>
        ) : (
          <InfiniteMovieGrid initialMovies={movies} categorySlug={category} />
        )}
      </div>
    </main>
  );
}
