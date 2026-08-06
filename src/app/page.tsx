import Navbar from "@/components/layout/Navbar";
import MovieRow from "@/components/ui/MovieRow";
import HeroSlider from "@/components/ui/HeroSlider";
import FilterBar from "@/components/ui/FilterBar";
import InfiniteMovieGrid from "@/components/ui/InfiniteMovieGrid";
import {
  fetchTrendingMovies,
  fetchTrendingTV,
  fetchTopRatedMovies,
  fetchPopularTV,
  fetchNowPlayingMovies,
  fetchUpcomingMovies,
  fetchByRegion,
  fetchJapaneseAnime,
  fetchDocumentaries,
  fetchClassicMovies,
  fetchFiltered
} from "@/lib/tmdb";
import ContinueWatchingRow from "@/components/ui/ContinueWatchingRow";
import RecommendedForYouRow from "@/components/ui/RecommendedForYouRow";

export default async function Home({ searchParams }: { searchParams: Promise<{ type?: string; genre?: string; region?: string }> }) {
  const { type = "all", genre = "all", region = "all" } = await searchParams;
  const isFiltered = type !== "all" || genre !== "all" || region !== "all";

  const [
    trendingMovies,
    topRated,
    popularTV,
    nowPlaying,
    upcoming,
    egypt,
    turkey,
    korea,
    japan,
    spain,
    us,
    saudi,
    india,
    animation,
    documentaries,
    classics,
    filteredMovies,
  ] = await Promise.all([
    !isFiltered ? fetchTrendingMovies()            : Promise.resolve([]),
    !isFiltered ? fetchTopRatedMovies()            : Promise.resolve([]),
    !isFiltered ? fetchPopularTV()                 : Promise.resolve([]),
    !isFiltered ? fetchNowPlayingMovies()          : Promise.resolve([]),
    !isFiltered ? fetchUpcomingMovies()            : Promise.resolve([]),
    !isFiltered ? fetchByRegion("EG", "movie")     : Promise.resolve([]),
    !isFiltered ? fetchByRegion("TR", "tv")        : Promise.resolve([]),
    !isFiltered ? fetchByRegion("KR", "tv")        : Promise.resolve([]),
    !isFiltered ? fetchByRegion("JP", "movie")     : Promise.resolve([]),
    !isFiltered ? fetchByRegion("ES", "movie")     : Promise.resolve([]),
    !isFiltered ? fetchByRegion("US", "movie")     : Promise.resolve([]),
    !isFiltered ? fetchByRegion("SA", "movie")     : Promise.resolve([]),
    !isFiltered ? fetchByRegion("IN", "movie")     : Promise.resolve([]),
    !isFiltered ? fetchJapaneseAnime()             : Promise.resolve([]), // Anime TV
    !isFiltered ? fetchDocumentaries()             : Promise.resolve([]),
    !isFiltered ? fetchClassicMovies()             : Promise.resolve([]),
    isFiltered  ? fetchFiltered(type as any, genre, region, 1) : Promise.resolve([]),
  ]);

  // Load hero movies intelligently and dynamically
  const { getDynamicHeroMovies } = await import('@/lib/heroService');
  let heroPool = await getDynamicHeroMovies();
  
  // Ultimate safety fallback in case the cache returns empty
  if (!heroPool || heroPool.length === 0) {
    heroPool = [...trendingMovies.slice(0, 3), ...popularTV.slice(0, 2)];
  }

  return (
    <main className="min-h-screen bg-background flex flex-col overflow-x-hidden">
      <Navbar />

      {/* Cinematic Hero Slider — hidden when filtered */}
      {!isFiltered && <HeroSlider movies={heroPool} />}

      {/* Single unified filter bar */}
      <FilterBar />

      {/* Content area */}
      <div className="relative z-20 pt-10 pb-24 flex flex-col w-full">
        {isFiltered ? (
          <InfiniteMovieGrid initialMovies={filteredMovies} type={type as any} genre={genre} region={region} />
        ) : (
          <div className="max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8">
            <MovieRow title="Trending Movies"    translationKey="trendingNow"        movies={trendingMovies} categorySlug="trending-movies" />
            <MovieRow title="Top Rated All-Time" translationKey="topRated"           movies={topRated}       categorySlug="top-rated-movies" />
            <MovieRow title="Popular TV Shows"   translationKey="popular"            movies={popularTV}      categorySlug="trending-tv" />
            <MovieRow title="Now Playing"        translationKey="nowPlaying"         movies={nowPlaying} categorySlug="now-playing" />
            <MovieRow title="Upcoming"           translationKey="upcoming"           movies={upcoming} categorySlug="upcoming" />

            {/* Regional Rows */}
            <MovieRow title="Egyptian Cinema"    translationKey="egypt"              movies={egypt}          categorySlug="egyptian-movies" flag="🇪🇬" />
            <MovieRow title="Turkish Series"     translationKey="turkey"             movies={turkey}         categorySlug="turkish-series"  flag="🇹🇷" />
            <MovieRow title="Korean Drama"       translationKey="korea"              movies={korea}          categorySlug="korean-drama"    flag="🇰🇷" />
            <MovieRow title="Japanese Cinema"    translationKey="japan"              movies={japan}          categorySlug="japanese-movies" flag="🇯🇵" />
            <MovieRow title="Spanish Cinema"     translationKey="spain"              movies={spain}          categorySlug="spanish-movies"  flag="🇪🇸" />
            <MovieRow title="US Cinema"          translationKey="unitedStates"       movies={us}             categorySlug="us-movies"       flag="🇺🇸" />
            <MovieRow title="Saudi Cinema"       translationKey="saudiArabia"        movies={saudi}          categorySlug="saudi-movies"    flag="🇸🇦" />
            <MovieRow title="Indian Cinema"      translationKey="india"              movies={india}          categorySlug="indian-movies"   flag="🇮🇳" />

            {/* Genres & Specials */}
            <MovieRow title="Japanese Anime"     translationKey="japaneseAnime"      movies={animation}      categorySlug="anime"           flag="🏮" />
            <MovieRow title="Documentaries"      translationKey="documentaries"      movies={documentaries}  categorySlug="documentaries" />
            <MovieRow title="Classic Movies"     translationKey="classicMovies"      movies={classics}       categorySlug="classic-movies" />

            {/* Personalization (Client-side handled) */}
            <ContinueWatchingRow />
            <RecommendedForYouRow />
          </div>
        )}
      </div>
    </main>
  );
}
