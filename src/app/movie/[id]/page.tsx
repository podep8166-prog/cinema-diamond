import Navbar from "@/components/layout/Navbar";
import SmartPlayer from "@/components/player/SmartPlayer";
import TVPlayerWithBrowser from "@/components/ui/TVPlayerWithBrowser";
import MovieCollection from "@/components/ui/MovieCollection";
import WatchlistButton from "@/components/ui/WatchlistButton";
import MovieRow from "@/components/ui/MovieRow";
import {
  fetchMovieDetails,
  fetchMovieCollection,
  IMAGE_BASE_URL_ORIGINAL,
  IMAGE_BASE_URL_W500,
} from "@/lib/tmdb";
import { fetchOMDbData } from "@/lib/omdb";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  Star, Play, Clock, Calendar, Users, Briefcase,
  DollarSign, MessageCircle, Info, Film,
} from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: "movie" | "tv" }>;
}

export default async function MovieDetailsPage({ params, searchParams }: PageProps) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  
  const movie = await fetchMovieDetails(resolvedParams.id, "en-US", resolvedSearch.type);

  if (!movie) notFound();

  const title      = movie.title || movie.name || "Unknown Title";
  const backdropUrl = movie.backdrop_path ? `${IMAGE_BASE_URL_ORIGINAL}${movie.backdrop_path}` : "";
  const posterUrl   = movie.poster_path   ? `${IMAGE_BASE_URL_W500}${movie.poster_path}`       : "";
  const date        = movie.release_date  || movie.first_air_date || "";
  const year        = date ? new Date(date).getFullYear() : "N/A";
  const rating      = movie.vote_average  ? movie.vote_average.toFixed(1) : "NR";
  const isTV        = movie.media_type === "tv" || (!movie.title && !!movie.name);

  const genres   = movie.genres?.map((g: any) => g.name) ?? [];
  const runtime  = movie.runtime
    ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m`
    : movie.episode_run_time?.[0]
    ? `${movie.episode_run_time[0]}m / ep`
    : null;

  const companies = movie.production_companies?.map((c: any) => c.name).slice(0, 3).join(", ") || "N/A";
  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const budget  = movie.budget  ? fmt.format(movie.budget)  : null;
  const revenue = movie.revenue ? fmt.format(movie.revenue) : null;

  const cast            = movie.credits?.cast?.slice(0, 10)            ?? [];
  const recommendations = movie.recommendations?.results?.slice(0, 15) ?? [];
  const similar         = movie.similar?.results?.slice(0, 15)         ?? [];
  const reviews         = movie.reviews?.results?.slice(0, 4)          ?? [];
  const trailer         = movie.videos?.results?.find(
    (v: any) => v.type === "Trailer" && v.site === "YouTube"
  );

  // Fetch collection if applicable
  const collection = (!isTV && movie.belongs_to_collection?.id)
    ? await fetchMovieCollection(movie.belongs_to_collection.id)
    : null;

  const seasons = movie.seasons ?? [];

  // OMDb Integration
  const imdbId = movie.imdb_id || movie.external_ids?.imdb_id;
  const omdbData = imdbId ? await fetchOMDbData(imdbId) : null;
  const omdbRatings = omdbData?.Ratings || [];
  const metascore = omdbRatings.find(r => r.Source === "Metacritic")?.Value || omdbData?.Metascore;
  const rottenTomatoes = omdbRatings.find(r => r.Source === "Rotten Tomatoes")?.Value;

  return (
    <main className="min-h-screen bg-background flex flex-col overflow-x-hidden">
      <Navbar />

      {/* ── Full-Bleed Cinematic Backdrop ─────────────────────────── */}
      <div className="relative w-full h-[70vh] min-h-[520px] shrink-0">
        {backdropUrl ? (
          <Image
            src={backdropUrl}
            alt={title}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-surface to-background" />
        )}

        {/* Layered gradients for depth */}
        <div className="absolute inset-0 bg-black/50" />
        <div className="absolute inset-x-0 bottom-0 h-4/5 bg-gradient-to-t from-background via-background/70 to-transparent" />
        <div className="absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-background/90 to-transparent" />
      </div>

      {/* ── Hero Content (overlaps backdrop) ─────────────────────── */}
      <section className="relative z-10 -mt-[400px] md:-mt-[400px] max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-12 pb-12">
        <div className="flex flex-row gap-4 md:gap-10 items-start">

          {/* ── Floating Poster ─────────────────────────────────────── */}
          {posterUrl && (
            <div className="flex shrink-0 w-[32vw] sm:w-[28vw] md:w-56 lg:w-72 flex-col gap-2 md:gap-4 z-20">
              <div className="rounded-xl md:rounded-2xl overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.6)] md:shadow-[0_40px_80px_rgba(0,0,0,0.9)] border border-white/10 group">
                <div className="relative w-full aspect-[2/3]">
                  <Image
                    src={posterUrl}
                    alt={title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-700"
                    sizes="290px"
                  />
                </div>
              </div>
              <div className="hidden md:block">
                <WatchlistButton movieId={movie.id} title={title} posterPath={movie.poster_path} voteAverage={movie.vote_average} mediaType={isTV ? "tv" : "movie"} />
              </div>
            </div>
          )}

          {/* ── Meta Info ──────────────────────────────────────────── */}
          <div className="flex-1 pt-2 sm:pt-4 md:pt-32 min-w-0">
            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-1.5 md:gap-2.5 mb-2.5 md:mb-5">
              <span className={`px-1.5 py-0.5 md:px-3 md:py-1 rounded-md md:rounded-lg text-[9px] md:text-[11px] font-black uppercase tracking-wider border
                ${isTV ? "bg-blue-500/15 text-blue-400 border-blue-500/30" : "bg-primary/15 text-primary border-primary/30"}`}>
                {isTV ? "TV Series" : "Movie"}
              </span>
              <div className="flex flex-wrap items-center gap-1 md:gap-1.5 bg-black/50 border border-white/10 px-1.5 py-0.5 md:px-3 md:py-1 rounded-md md:rounded-lg backdrop-blur-md">
                <Star className="w-2.5 h-2.5 md:w-3.5 md:h-3.5 text-yellow-400 fill-yellow-400" />
                <span className="text-white font-black text-[10px] md:text-sm">{rating}</span>
                {omdbData?.imdbRating && omdbData.imdbRating !== "N/A" && (
                  <>
                    <span className="text-silver/50 mx-1 text-[10px] md:text-sm">|</span>
                    <span className="text-[#F5C518] font-black text-[9px] md:text-[11px] bg-black px-1 rounded">IMDb</span>
                    <span className="text-white font-bold text-[10px] md:text-sm ml-0.5">{omdbData.imdbRating}</span>
                  </>
                )}
              </div>
              <span className="text-silver/80 font-bold text-[10px] md:text-sm bg-white/5 px-1.5 py-0.5 md:px-3 md:py-1 rounded-md md:rounded-lg border border-white/8">{year}</span>
              {runtime && (
                <span className="text-silver/80 font-bold text-[10px] md:text-sm bg-white/5 px-1.5 py-0.5 md:px-3 md:py-1 rounded-md md:rounded-lg border border-white/8 flex items-center gap-1 md:gap-1.5">
                  <Clock className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" />{runtime}
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="text-[clamp(18px,5vw,28px)] sm:text-[clamp(24px,5vw,36px)] md:text-6xl lg:text-7xl font-black text-white tracking-tighter mb-2 md:mb-5 leading-[1.1] drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)] break-words">
              {title}
            </h1>

            {/* Genres */}
            <div className="flex flex-wrap gap-1 md:gap-2 mb-3 md:mb-6">
              {genres.slice(0, 5).map((g: string) => (
                <span key={g} className="px-1.5 py-0.5 md:px-3 md:py-1 rounded-full bg-white/8 border border-white/12 text-silver/90 text-[9px] md:text-xs font-semibold tracking-wide">
                  {g}
                </span>
              ))}
            </div>

            {/* Overview */}
            <p className="text-[clamp(11px,3.2vw,14px)] md:text-base text-silver/90 max-w-2xl leading-relaxed mb-4 md:mb-8 font-medium line-clamp-4 md:line-clamp-none">
              {movie.overview || "No overview available for this title."}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-2 md:gap-3">
              <a
                href="#player"
                className="flex items-center gap-1.5 md:gap-2.5 px-4 py-2 md:px-8 md:py-3.5 bg-primary hover:bg-primary-hover text-white font-bold text-[clamp(11px,3.2vw,15px)] md:text-[15px] rounded-lg md:rounded-xl transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(139,92,246,0.4)]"
              >
                <Play className="w-[12px] h-[12px] md:w-[18px] md:h-[18px] fill-white" />
                {isTV ? "Episodes" : "Watch"}
              </a>
              {trailer && (
                <a
                  href={`https://youtube.com/watch?v=${trailer.key}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 md:gap-2 px-4 py-2 md:px-6 md:py-3.5 bg-white/8 hover:bg-white/14 text-white font-bold text-[clamp(11px,3.2vw,15px)] md:text-[15px] rounded-lg md:rounded-xl border border-white/12 transition-all hover:border-white/30 hover:scale-105"
                >
                  <Film className="w-[12px] h-[12px] md:w-[18px] md:h-[18px]" />
                  Trailer
                </a>
              )}
              {/* Mobile-only watchlist - moved under CTA buttons to save space */}
              <div className="md:hidden mt-2 w-full">
                <WatchlistButton movieId={movie.id} title={title} posterPath={movie.poster_path} voteAverage={movie.vote_average} mediaType={isTV ? "tv" : "movie"} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Cast & Metadata ───────────────────────────────────────── */}
      <section className="max-w-[1400px] mx-auto w-full px-6 lg:px-12 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

          {/* Cast */}
          {cast.length > 0 && (
            <div className="lg:col-span-2">
              <h3 className="text-lg font-bold text-text mb-5 flex items-center gap-2">
                <Users className="w-4.5 h-4.5 text-primary" />
                Top Cast
              </h3>
              <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar snap-x snap-mandatory">
                {cast.map((actor: any) => (
                  <div key={actor.id} className="shrink-0 w-24 snap-start group text-center">
                    <div className="w-20 h-20 mx-auto rounded-full overflow-hidden bg-surface border border-white/10 mb-2.5 relative">
                      {actor.profile_path ? (
                        <Image
                          src={`${IMAGE_BASE_URL_W500}${actor.profile_path}`}
                          alt={actor.name}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-500"
                          sizes="80px"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-silver/30">
                          <Users className="w-7 h-7" />
                        </div>
                      )}
                    </div>
                    <p className="text-text text-[11px] font-bold line-clamp-1 group-hover:text-primary transition-colors">{actor.name}</p>
                    <p className="text-silver/50 text-[10px] line-clamp-1 mt-0.5">{actor.character}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Info Sidebar */}
          <div className="bg-surface/60 backdrop-blur-md rounded-2xl border border-white/8 p-6 space-y-5 shadow-xl h-fit">
            <h3 className="text-base font-bold text-text border-b border-white/8 pb-3 flex items-center gap-2">
              <Info className="w-4 h-4 text-primary" /> Information
            </h3>
            <InfoRow icon={<Calendar className="w-3.5 h-3.5" />} label="Release Date" value={date || "Unknown"} />
            <InfoRow icon={<Briefcase className="w-3.5 h-3.5" />} label="Production" value={companies} />
            {!isTV && budget && <InfoRow icon={<DollarSign className="w-3.5 h-3.5" />} label="Budget" value={budget} />}
            {!isTV && revenue && <InfoRow icon={<DollarSign className="w-3.5 h-3.5" />} label="Revenue" value={revenue} />}
            {isTV && movie.number_of_seasons && (
              <InfoRow icon={<Film className="w-3.5 h-3.5" />} label="Seasons" value={`${movie.number_of_seasons} Seasons · ${movie.number_of_episodes} Episodes`} />
            )}
            
            {/* OMDb Enriched Data */}
            {omdbData && (
              <>
                {omdbData.Awards && omdbData.Awards !== "N/A" && <InfoRow icon={<Star className="w-3.5 h-3.5" />} label="Awards" value={omdbData.Awards} />}
                {rottenTomatoes && <InfoRow icon={<Star className="w-3.5 h-3.5" />} label="Rotten Tomatoes" value={rottenTomatoes} />}
                {metascore && metascore !== "N/A" && <InfoRow icon={<Star className="w-3.5 h-3.5" />} label="Metascore" value={metascore} />}
                {omdbData.Country && omdbData.Country !== "N/A" && <InfoRow icon={<Info className="w-3.5 h-3.5" />} label="Country" value={omdbData.Country} />}
                {omdbData.BoxOffice && omdbData.BoxOffice !== "N/A" && <InfoRow icon={<DollarSign className="w-3.5 h-3.5" />} label="Box Office (US)" value={omdbData.BoxOffice} />}
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── Movie Collection ──────────────────────────────────────── */}
      {collection && collection.parts?.length > 1 && (
        <section className="max-w-[1400px] mx-auto w-full px-6 lg:px-12 py-6">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-1.5 h-7 bg-primary rounded-full shadow-[0_0_12px_rgba(139,92,246,0.6)]" />
            <h2 className="text-2xl font-bold text-text">Movie Collection</h2>
          </div>
          <MovieCollection
            name={collection.name}
            poster_path={collection.poster_path}
            parts={collection.parts}
            currentId={movie.id}
          />
        </section>
      )}

      {/* ── TV: Player + Season Browser (client island) ───────────── */}
      {isTV && seasons.length > 0 ? (
        <TVPlayerWithBrowser 
          tvId={resolvedParams.id} 
          seasons={seasons} 
          title={title}
          poster={movie.poster_path}
          backdrop={movie.backdrop_path}
          year={year}
        />
      ) : (
        /* ── Movie: static player ──────────────────────────────── */
        <section id="player" className="py-10 px-6 lg:px-12 max-w-[1400px] mx-auto w-full">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="w-1.5 h-7 bg-primary rounded-full shadow-[0_0_12px_rgba(139,92,246,0.6)]" />
              <h2 className="text-[22px] font-bold text-text">Streaming Server</h2>
            </div>
          </div>
          <div className="relative w-full max-w-[1100px] mx-auto">
            <div className="absolute -inset-6 bg-primary/10 blur-[80px] rounded-full opacity-30 pointer-events-none" />
            <div className="relative z-10">
              <SmartPlayer 
                tmdbId={resolvedParams.id} 
                type="movie" 
                title={title} 
                poster={movie.poster_path}
                backdrop={movie.backdrop_path}
                year={year}
                runtime={movie.runtime}
              />
            </div>
          </div>
        </section>
      )}

      {/* ── Reviews ───────────────────────────────────────────────── */}
      {reviews.length > 0 && (
        <section className="py-8 px-6 lg:px-12 max-w-[1400px] mx-auto w-full">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-1.5 h-7 bg-primary rounded-full shadow-[0_0_12px_rgba(139,92,246,0.6)]" />
            <h2 className="text-xl font-bold text-text flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-primary" /> User Reviews
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reviews.map((review: any) => (
              <div key={review.id} className="bg-surface/60 p-5 rounded-2xl border border-white/8 hover:border-white/15 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-primary/20 rounded-full flex items-center justify-center text-primary font-black text-sm">
                      {review.author.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-text font-bold text-sm">{review.author}</p>
                      <p className="text-silver/50 text-[10px]">{new Date(review.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  {review.author_details?.rating && (
                    <div className="flex items-center gap-1 bg-white/5 px-2 py-1 rounded-lg">
                      <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                      <span className="text-text text-xs font-bold">{review.author_details.rating}</span>
                    </div>
                  )}
                </div>
                <p className="text-silver text-sm leading-relaxed line-clamp-4">{review.content}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Recommendations / More Like This ─────────────────────── */}
      <section className="py-8 px-6 lg:px-12 max-w-[1400px] mx-auto w-full">
        <MovieRow
          title="More Like This"
          movies={similar.length > 0 ? similar : recommendations}
        />
      </section>
    </main>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <p className="text-silver/50 text-[10px] font-bold uppercase tracking-widest mb-1 flex items-center gap-1.5">
        {icon} {label}
      </p>
      <p className="text-text text-sm font-medium">{value}</p>
    </div>
  );
}
