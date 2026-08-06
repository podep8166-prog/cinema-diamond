import { fetchTrendingMovies, fetchTopRatedMovies, fetchActionMovies } from "@/lib/tmdb";
import Navbar from "@/components/layout/Navbar";
import MovieRow from "@/components/ui/MovieRow";
import HeroSlider from "@/components/ui/HeroSlider";

export default async function MoviesPage() {
  const [trending, topRated, action] = await Promise.all([
    fetchTrendingMovies(),
    fetchTopRatedMovies(),
    fetchActionMovies(),
  ]);

  return (
    <main className="min-h-screen bg-background flex flex-col overflow-x-hidden">
      <Navbar />
      <div className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto w-full">
        <h1 className="text-3xl font-black text-text mb-8 tracking-tight">
          <span className="text-primary">Movies</span>
        </h1>
        <MovieRow title="Trending Movies" movies={trending} categorySlug="trending-movies" />
        <MovieRow title="Top Rated All-Time" movies={topRated} categorySlug="top-rated-movies" />
        <MovieRow title="Action Blockbusters" movies={action} categorySlug="action-movies" />
      </div>
    </main>
  );
}
