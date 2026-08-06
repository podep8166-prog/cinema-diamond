import { fetchTrendingMovies, fetchTrendingTV, fetchTopRatedMovies, fetchActionMovies } from "@/lib/tmdb";
import Navbar from "@/components/layout/Navbar";
import MovieRow from "@/components/ui/MovieRow";
import HeroSlider from "@/components/ui/HeroSlider";

export default async function DiscoverPage() {
  const [movies, tv, topRated, action] = await Promise.all([
    fetchTrendingMovies(),
    fetchTrendingTV(),
    fetchTopRatedMovies(),
    fetchActionMovies(),
  ]);

  const hero = [...movies.slice(0, 3), ...tv.slice(0, 2)];

  return (
    <main className="min-h-screen bg-background flex flex-col overflow-x-hidden">
      <Navbar />
      <HeroSlider movies={hero} />
      <div className="relative z-20 -mt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto w-full">
        <MovieRow title="Trending Movies" movies={movies} categorySlug="trending-movies" />
        <MovieRow title="Trending TV" movies={tv} categorySlug="trending-tv" />
        <MovieRow title="Top Rated" movies={topRated} categorySlug="top-rated-movies" />
        <MovieRow title="Action" movies={action} categorySlug="action-movies" />
      </div>
    </main>
  );
}
