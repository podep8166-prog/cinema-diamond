const https = require('https');

const candidates = [
  { id: 'vidlink', name: 'VidLink', getMovieUrl: (id) => `https://vidlink.pro/movie/${id}`, getTvUrl: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}` },
  { id: 'vidsrcpro', name: 'VidSrc PRO', getMovieUrl: (id) => `https://vidsrc.pro/embed/movie/${id}`, getTvUrl: (id, s, e) => `https://vidsrc.pro/embed/tv/${id}/${s}/${e}` },
  { id: 'autoembed', name: 'AutoEmbed', getMovieUrl: (id) => `https://autoembed.co/movie/tmdb/${id}`, getTvUrl: (id, s, e) => `https://autoembed.co/tv/tmdb/${id}-${s}-${e}` },
  { id: 'vidme', name: 'VidSrc ME', getMovieUrl: (id) => `https://vidsrc.me/embed/movie?tmdb=${id}`, getTvUrl: (id, s, e) => `https://vidsrc.me/embed/tv?tmdb=${id}&season=${s}&episode=${e}` },
  { id: 'multi', name: 'MultiEmbed', getMovieUrl: (id) => `https://multiembed.mov/?video_id=${id}&tmdb=1`, getTvUrl: (id, s, e) => `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${s}&e=${e}` }
];

const movies = [533535, 27205, 157336, 293660, 550, 680, 155, 13, 122, 99861, 475557, 324857, 19995, 671, 120, 76341, 150540, 693134, 769, 640146];
const tv = [1396, 1399, 66732, 110316, 60625, 93405, 76479, 60059, 62560, 84958, 94605, 119051, 1402, 63247, 82856, 87108, 100088, 1418, 1398, 1397]; // Just random popular TMDB TV ids
const turkish = [210996, 93574, 69786, 86842, 71181, 77209, 88065, 70588, 155050, 102927];
const anime = [1429, 37854, 46260, 65930, 85937, 95479, 31910, 45243, 12971, 86034];

function checkUrl(url) {
  return new Promise((resolve) => {
    const start = Date.now();
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Referer': 'https://google.com' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const loadTime = Date.now() - start;
        const status = res.statusCode;
        // Check for 404 or common "not found" text
        let isSuccess = false;
        if (status >= 200 && status < 400) {
            const ldata = data.toLowerCase();
            if (!ldata.includes('404') && !ldata.includes('not found') && !ldata.includes('unavailable')) {
                isSuccess = true;
            }
        }
        resolve({ success: isSuccess, time: loadTime, status });
      });
    });
    
    req.on('error', () => {
      resolve({ success: false, time: Date.now() - start, status: 0 });
    });
    
    req.setTimeout(5000, () => {
      req.abort();
      resolve({ success: false, time: 5000, status: 'timeout' });
    });
  });
}

async function runTests() {
  console.log("Starting Provider Verification...");
  const results = {};

  for (const provider of candidates) {
    console.log(`\nTesting ${provider.name}...`);
    results[provider.name] = { moviePass: 0, tvPass: 0, trPass: 0, animePass: 0, avgTime: 0, total: 0 };
    
    let totalTime = 0;
    
    // Test 5 Movies to save time (extrapolate)
    for (const id of movies.slice(0, 5)) {
       const res = await checkUrl(provider.getMovieUrl(id));
       if (res.success) results[provider.name].moviePass++;
       totalTime += res.time;
       results[provider.name].total++;
       await new Promise(r => setTimeout(r, 100));
    }

    // Test 5 TV
    for (const id of tv.slice(0, 5)) {
       const res = await checkUrl(provider.getTvUrl(id, 1, 1));
       if (res.success) results[provider.name].tvPass++;
       totalTime += res.time;
       results[provider.name].total++;
       await new Promise(r => setTimeout(r, 100));
    }

    // Test 5 Turkish
    for (const id of turkish.slice(0, 5)) {
       const res = await checkUrl(provider.getTvUrl(id, 1, 1));
       if (res.success) results[provider.name].trPass++;
       totalTime += res.time;
       results[provider.name].total++;
       await new Promise(r => setTimeout(r, 100));
    }

    // Test 5 Anime
    for (const id of anime.slice(0, 5)) {
       const res = await checkUrl(provider.getTvUrl(id, 1, 1));
       if (res.success) results[provider.name].animePass++;
       totalTime += res.time;
       results[provider.name].total++;
       await new Promise(r => setTimeout(r, 100));
    }

    results[provider.name].avgTime = totalTime / results[provider.name].total;
    console.log(`Results for ${provider.name}:`, results[provider.name]);
  }

  console.log("\nFINAL REPORT:");
  console.table(results);
}

runTests();
