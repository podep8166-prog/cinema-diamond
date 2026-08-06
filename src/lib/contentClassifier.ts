export type ContentType = "movie" | "tv" | "anime" | "turkish" | "kdrama" | "unknown";

export function classifyContent(metadata: any, type: "movie" | "tv"): ContentType {
  if (!metadata || !metadata.tmdb) return "unknown";
  
  const tmdb = metadata.tmdb;
  const originalLanguage = tmdb.original_language?.toLowerCase() || "";
  
  const originCountries = tmdb.origin_country || [];
  const productionCountries = (tmdb.production_countries || []).map((c: any) => c.iso_3166_1);
  const spokenLanguages = (tmdb.spoken_languages || []).map((l: any) => l.iso_639_1);
  const productionCompanies = (tmdb.production_companies || []).map((c: any) => c.origin_country);
  
  const allCountries = new Set([...originCountries, ...productionCountries, ...productionCompanies].filter(Boolean));
  const allLanguages = new Set([originalLanguage, ...spokenLanguages].filter(Boolean));
  
  const genres = tmdb.genres?.map((g: any) => g.name?.toLowerCase()) || [];
  const keywords = tmdb.keywords?.results?.map((k: any) => k.name?.toLowerCase()) || 
                   tmdb.keywords?.keywords?.map((k: any) => k.name?.toLowerCase()) || [];
                   
  const allTags = new Set([...genres, ...keywords].filter(Boolean));
  
  // 1. Turkish Pipeline (Highest Priority)
  if (allLanguages.has("tr") || allCountries.has("TR")) {
    return "turkish";
  }
  
  // 2. KDrama Pipeline
  if (allLanguages.has("ko") || allCountries.has("KR")) {
    return "kdrama";
  }
  
  // 3. Anime Pipeline
  if (type === "tv") {
    const isJapanese = allLanguages.has("ja") || allCountries.has("JP");
    const isAnimation = allTags.has("animation") || allTags.has("anime") || allTags.has("anime & animation");
    if (isJapanese && isAnimation) {
      return "anime";
    }
  }
  
  // 4. Default Movies and TV
  if (type === "movie") return "movie";
  if (type === "tv") return "tv";
  
  return "unknown";
}
