import { fetchTrendingTV, fetchTurkishSeries, fetchAsianDrama, fetchJapaneseAnime } from "@/lib/tmdb";
import Navbar from "@/components/layout/Navbar";
import MovieRow from "@/components/ui/MovieRow";

export default async function TVPage() {
  const [trending, turkish, korean, anime] = await Promise.all([
    fetchTrendingTV(),
    fetchTurkishSeries(),
    fetchAsianDrama(),
    fetchJapaneseAnime(),
  ]);

  return (
    <main className="min-h-screen bg-background flex flex-col overflow-x-hidden">
      <Navbar />
      <div className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto w-full">
        <h1 className="text-3xl font-black text-text mb-8 tracking-tight">
          <span className="text-primary">TV Shows</span>
        </h1>
        <MovieRow title="Trending TV Shows" movies={trending} categorySlug="trending-tv" />
        <MovieRow title="Korean Drama" movies={korean} categorySlug="korean-drama" flag="🇰🇷" />
        <MovieRow title="Turkish Series" movies={turkish} categorySlug="turkish-series" flag="🇹🇷" />
        <MovieRow title="Japanese Anime" movies={anime} categorySlug="anime" flag="🇯🇵" />
      </div>
    </main>
  );
}
