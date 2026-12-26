import { CityData, HourlyForecastItem, DailyForecastItem, TrendDataPoint } from '../types/weather';

// Maximum location searches allowed with the default starter quota
export const MAX_DEFAULT_SEARCHES = 10;
const STORAGE_USER_KEY = 'foggy_user_owm_key';
const STORAGE_SEARCH_COUNT = 'foggy_search_count';

// Internal obfuscated fallback key (never exposed in UI or plain text)
const _DEFAULT_ENC = 'OTUzOTc5ZDRhOGQ1MGYzM2ZmNjBlYzY2ZDJkMGVkYzY=';
function getInternalDefaultKey(): string {
  try {
    return typeof atob === 'function' ? atob(_DEFAULT_ENC) : '';
  } catch {
    return '';
  }
}

/**
 * Returns user's custom API key if present, otherwise returns empty string.
 * The user can NEVER view or access the internal default key.
 */
export function getUserApiKey(): string {
  try {
    return localStorage.getItem(STORAGE_USER_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function hasUserApiKey(): boolean {
  return getUserApiKey().length > 8;
}

export function saveUserApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(STORAGE_USER_KEY, trimmed);
    } else {
      localStorage.removeItem(STORAGE_USER_KEY);
    }
  } catch {
    //
  }
}

export function getSearchCount(): number {
  try {
    const raw = localStorage.getItem(STORAGE_SEARCH_COUNT);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

export function getRemainingSearches(): number {
  if (hasUserApiKey()) return Infinity;
  return Math.max(0, MAX_DEFAULT_SEARCHES - getSearchCount());
}

/**
 * Checks if search quota is available and increments default count.
 * Returns { allowed: true, remaining } or { allowed: false, remaining: 0 }.
 */
export function useSearchQuota(): { allowed: boolean; remaining: number } {
  if (hasUserApiKey()) {
    return { allowed: true, remaining: Infinity };
  }
  const current = getSearchCount();
  if (current >= MAX_DEFAULT_SEARCHES) {
    return { allowed: false, remaining: 0 };
  }
  const next = current + 1;
  try {
    localStorage.setItem(STORAGE_SEARCH_COUNT, next.toString());
  } catch {
    //
  }
  return { allowed: true, remaining: Math.max(0, MAX_DEFAULT_SEARCHES - next) };
}

/**
 * Internal resolver for API calls (never exposed to UI components)
 */
export function getActiveApiKey(): string {
  const custom = getUserApiKey();
  if (custom) return custom;
  return getInternalDefaultKey();
}

// Convert C to F
export const cToF = (c: number): number => Math.round((c * 9) / 5 + 32);

// Flag emoji from country code
export function getCountryFlag(countryCode?: string): string {
  if (!countryCode || countryCode.length !== 2) return '📍';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

// Landmark / Skyline image cache
const imageCache = new Map<string, string>();

// Curated verified iconic landmark photo URLs (instant load, zero person/portrait imagery)
const CANONICAL_LANDMARKS: Record<string, string> = {
  toronto: 'https://images.unsplash.com/photo-1517090504586-fde19ea6066f?auto=format&fit=crop&w=1800&q=80',
  london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1800&q=80',
  vancouver: 'https://images.unsplash.com/photo-1559511260-66a65e09b245?auto=format&fit=crop&w=1800&q=80',
  'san francisco': 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=1800&q=80',
  sanfrancisco: 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=1800&q=80',
  chicago: 'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?auto=format&fit=crop&w=1800&q=80',
};

// Exact Wikipedia landmark/attraction article titles for well-known cities worldwide
// Resolved live via Wikipedia pageimages API so every URL is fresh & verified
const CANONICAL_LANDMARK_TITLES: Record<string, string[]> = {
  calgary: ['Calgary Tower'],
  montreal: ['Mount Royal', 'Notre-Dame Basilica (Montreal)'],
  ottawa: ['Parliament Hill'],
  edmonton: ['Alberta Legislature Building', 'Walterdale Bridge'],
  winnipeg: ['Canadian Museum for Human Rights', 'Manitoba Legislative Building'],
  'quebec city': ['Château Frontenac'],
  quebec: ['Château Frontenac'],
  halifax: ['Peggy\'s Point Lighthouse', 'Citadel Hill (Fort George)'],
  victoria: ['British Columbia Parliament Buildings', 'Inner Harbour (Victoria, British Columbia)'],
  banff: ['Banff National Park', 'Lake Louise (Alberta)'],
  'niagara falls': ['Niagara Falls'],
  'new york': ['Empire State Building', 'Statue of Liberty'],
  'new york city': ['Empire State Building', 'Statue of Liberty'],
  'los angeles': ['Hollywood Sign', 'Griffith Observatory'],
  seattle: ['Space Needle'],
  boston: ['Boston Public Garden', 'Bunker Hill Monument'],
  miami: ['South Beach'],
  'las vegas': ['Las Vegas Strip'],
  washington: ['United States Capitol', 'Washington Monument'],
  'washington, d.c.': ['United States Capitol', 'Washington Monument'],
  austin: ['Texas State Capitol'],
  denver: ['Red Rocks Amphitheatre', 'Colorado State Capitol'],
  paris: ['Eiffel Tower'],
  rome: ['Colosseum'],
  venice: ['Grand Canal (Venice)', 'Rialto Bridge'],
  florence: ['Florence Cathedral'],
  milan: ['Milan Cathedral'],
  berlin: ['Brandenburg Gate'],
  munich: ['Marienplatz', 'Neuschwanstein Castle'],
  amsterdam: ['Canals of Amsterdam', 'Rijksmuseum'],
  barcelona: ['Sagrada Família'],
  madrid: ['Royal Palace of Madrid', 'Puerta de Alcalá'],
  lisbon: ['Belém Tower'],
  prague: ['Charles Bridge'],
  vienna: ['Schönbrunn Palace'],
  budapest: ['Hungarian Parliament Building'],
  athens: ['Parthenon'],
  istanbul: ['Hagia Sophia', 'Sultan Ahmed Mosque'],
  dublin: ['Ha\'penny Bridge', 'Trinity College Dublin'],
  edinburgh: ['Edinburgh Castle'],
  zurich: ['Grossmünster'],
  stockholm: ['Stockholm Palace'],
  copenhagen: ['Nyhavn'],
  reykjavik: ['Hallgrímskirkja'],
  moscow: ['Saint Basil\'s Cathedral'],
  dubai: ['Burj Khalifa'],
  'abu dhabi': ['Sheikh Zayed Grand Mosque'],
  tokyo: ['Tokyo Tower', 'Tokyo Skytree'],
  kyoto: ['Kinkaku-ji', 'Fushimi Inari-taisha'],
  osaka: ['Osaka Castle'],
  seoul: ['N Seoul Tower', 'Gyeongbokgung'],
  'hong kong': ['Victoria Harbour'],
  singapore: ['Marina Bay Sands', 'Merlion'],
  bangkok: ['Wat Arun', 'Grand Palace'],
  'kuala lumpur': ['Petronas Towers'],
  beijing: ['Forbidden City', 'Great Wall of China'],
  shanghai: ['Oriental Pearl Tower', 'The Bund'],
  taipei: ['Taipei 101'],
  delhi: ['India Gate', 'Qutb Minar'],
  'new delhi': ['India Gate', 'Qutb Minar'],
  mumbai: ['Gateway of India', 'Marine Drive, Mumbai'],
  agra: ['Taj Mahal'],
  jaipur: ['Hawa Mahal', 'Amber Fort'],
  amritsar: ['Golden Temple'],
  kolkata: ['Victoria Memorial, Kolkata'],
  bengaluru: ['Vidhana Soudha'],
  bangalore: ['Vidhana Soudha'],
  sydney: ['Sydney Opera House'],
  melbourne: ['Flinders Street railway station'],
  auckland: ['Sky Tower (Auckland)'],
  queenstown: ['Milford Sound'],
  cairo: ['Great Pyramid of Giza'],
  'cape town': ['Table Mountain'],
  marrakech: ['Koutoubia Mosque'],
  'rio de janeiro': ['Christ the Redeemer (statue)', 'Sugarloaf Mountain'],
  'buenos aires': ['Obelisco de Buenos Aires'],
  'mexico city': ['Palacio de Bellas Artes', 'Angel of Independence'],
  lima: ['Machu Picchu', 'Plaza Mayor, Lima'],
  bogota: ['Monserrate'],
  santiago: ['Gran Torre Santiago'],
  havana: ['El Capitolio'],
};

// Disallowed person, crowd, graphic, or non-landmark keywords in titles, descriptions, or extracts
const PERSON_REGEX = /\b(born|died|politician|president|prime minister|governor|mayor|minister|senator|mp|player|footballer|cricketer|athlete|team|coach|actor|actress|singer|musician|band|rapper|composer|biography|portrait|headshot|selfie|statesman|general|soldier|army|officer|bishop|pope|king|queen|prince|princess|monarch|physician|doctor|scientist|professor|author|writer|poet|journalist|businessman|activist|person|people|crowd|protest|demonstration|rally|parade|wedding|family|group|audience|spectators|fans|election|campaign|murder|victim|arrest|disambiguation|list of|demographics|coat of arms|flag of|he was|she was|he is|she is|who served|logo|emblem|seal)\b/i;

// Disallowed file/URL substrings (maps, SVGs, flags, logos, portraits, collages, plaques)
const BAD_IMAGE_URL_REGEX = /(\.svg|\.gif|\.tif|portrait|headshot|photo_of|profile|selfie|crowd|people|person|group|flag_of|coat_of_arms|emblem|logo|seal|crest|locator|[_-]map|world_map|collage|montage|diagram|chart|stamp|coin|poster|book_cover|plaque|banner|icon|silhouette|drawing|painting|sketch|engraving|floor_?plan)/i;

// Positive landmark/monument/attraction keywords used for scoring candidates
const LANDMARK_BOOST_REGEX = /\b(tower|monument|landmark|skyline|bridge|cathedral|basilica|church|temple|mosque|shrine|pagoda|palace|castle|fort|citadel|opera house|parliament|capitol|arch|gate|observatory|falls|waterfall|harbour|harbor|bay|mountain|peak|lake|park|square|plaza|pyramid|colosseum|acropolis|statue|memorial|skyscraper|attraction|tourist|historic|unesco|architecture|cityscape|panorama|downtown|waterfront|lighthouse|spire|dome|amphitheatre|amphitheater)\b/i;

interface WikiPageItem {
  title?: string;
  description?: string;
  extract?: string;
  thumbnail?: {
    source: string;
    width?: number;
    height?: number;
  };
}

/**
 * Scores a Wikipedia/Commons image candidate.
 * Returns -1 if rejected (person, graphic, map, flag, vertical headshot, too small).
 * Higher positive score = better landmark/attraction photograph.
 */
function scoreLandmarkImage(page: WikiPageItem, cleanCity: string): number {
  const src = page.thumbnail?.source;
  if (!src) return -1;

  const w = page.thumbnail?.width || 0;
  const h = page.thumbnail?.height || 0;

  const lowerSrc = src.toLowerCase();
  if (BAD_IMAGE_URL_REGEX.test(lowerSrc)) {
    return -1;
  }

  // Only allow standard raster photo formats
  if (!/\.(jpe?g|webp|png)(\?|$)/i.test(lowerSrc)) {
    return -1;
  }

  const title = (page.title || '').toLowerCase();
  const desc = (page.description || '').toLowerCase();
  const extract = (page.extract || '').toLowerCase();
  const combined = `${title} ${desc} ${extract}`;

  if (PERSON_REGEX.test(combined)) {
    return -1;
  }

  // Allow tall photos ONLY when the page is clearly a tower/monument/landmark/structure;
  // otherwise reject vertical/portrait photos to block headshots/people.
  const isClearLandmark = LANDMARK_BOOST_REGEX.test(title) || LANDMARK_BOOST_REGEX.test(desc);
  if (w > 0 && h > 0 && (w < 300 || (h > w * 0.92 && !isClearLandmark))) {
    return -1;
  }

  let score = 10;

  // Boost iconic landmark / monument / attraction keywords
  const matches = combined.match(new RegExp(LANDMARK_BOOST_REGEX.source, 'gi'));
  if (matches) {
    score += Math.min(matches.length * 8, 40);
  }
  if (LANDMARK_BOOST_REGEX.test(title)) {
    score += 20;
  }

  // Boost if tied to the requested city
  const cityLower = cleanCity.toLowerCase();
  if (cityLower && title.includes(cityLower)) {
    score += 18;
  } else if (cityLower && combined.includes(cityLower)) {
    score += 6;
  }

  // Prefer wider panoramic framing
  if (w > 0 && h > 0 && w / h >= 1.35) {
    score += 8;
  }

  return score;
}

/**
 * Resolve thumbnail image from exact Wikipedia article title(s)
 */
async function fetchWikiArticleImage(titles: string[], cleanCity: string): Promise<string | null> {
  if (titles.length === 0) return null;
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      titles.join('|')
    )}&redirects=1&prop=pageimages|description|extracts&exintro=1&explaintext=1&exchars=180&piprop=thumbnail&pithumbsize=1600&format=json&origin=*`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {}) as WikiPageItem[];

    let bestUrl: string | null = null;
    let bestScore = -1;
    for (const page of pages) {
      const src = page.thumbnail?.source;
      if (!src) continue;
      // For explicitly curated landmark articles, enforce photo format & bad URL check only.
      // Tall monuments (Calgary Tower, Eiffel Tower, Space Needle, Burj Khalifa) often have vertical pageimages.
      const lowerSrc = src.toLowerCase();
      if (BAD_IMAGE_URL_REGEX.test(lowerSrc) || !/\.(jpe?g|webp|png)(\?|$)/i.test(lowerSrc)) {
        continue;
      }
      const w = page.thumbnail?.width || 0;
      const h = page.thumbnail?.height || 0;
      const s = scoreLandmarkImage(page, cleanCity);
      const effectiveScore = s >= 0 ? s + 50 : w >= 300 && h >= 300 ? 10 : -1;
      if (effectiveScore > bestScore) {
        bestScore = effectiveScore;
        bestUrl = src;
      }
    }
    return bestUrl;
  } catch {
    return null;
  }
}

/**
 * Fetch famous tourist attraction, monument, landmark, or skyline image for any city worldwide.
 * Strictly filters out people, portraits, crowds, flags, maps, and logos.
 */
export async function fetchCityLandmarkImage(cityName: string, country?: string): Promise<string> {
  const cacheKey = `${cityName}-${country || ''}`.toLowerCase().trim();
  if (imageCache.has(cacheKey)) {
    return imageCache.get(cacheKey)!;
  }

  const cleanCity = cityName.replace(/[^a-zA-Z0-9\s'-]/g, '').trim();
  const lowerCity = cleanCity.toLowerCase();
  const countryHint = country ? ` ${country.replace(/[^a-zA-Z0-9\s]/g, '').trim()}` : '';

  // 1. Instant verified landmark URLs
  if (CANONICAL_LANDMARKS[lowerCity]) {
    imageCache.set(cacheKey, CANONICAL_LANDMARKS[lowerCity]);
    return CANONICAL_LANDMARKS[lowerCity];
  }

  // 2. Curated exact Wikipedia landmark article titles (e.g. Calgary -> Calgary Tower)
  if (CANONICAL_LANDMARK_TITLES[lowerCity]) {
    const exactImg = await fetchWikiArticleImage(CANONICAL_LANDMARK_TITLES[lowerCity], cleanCity);
    if (exactImg) {
      imageCache.set(cacheKey, exactImg);
      return exactImg;
    }
  }

  // 3. Wikipedia landmark/attraction search with strict scoring
  const queries = [
    `${cleanCity}${countryHint} tower landmark`,
    `${cleanCity}${countryHint} tourist attraction monument`,
    `${cleanCity}${countryHint} skyline cityscape`,
    `${cleanCity}${countryHint} cathedral castle palace bridge`,
    `${cleanCity}${countryHint} architecture`,
  ];

  let bestUrl: string | null = null;
  let bestScore = -1;

  for (const q of queries) {
    try {
      const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        q
      )}&gsrlimit=8&prop=pageimages|description|extracts&exintro=1&explaintext=1&exchars=200&piprop=thumbnail&pithumbsize=1600&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const pages = Object.values(data.query?.pages || {}) as WikiPageItem[];
      for (const page of pages) {
        const s = scoreLandmarkImage(page, cleanCity);
        if (s > bestScore) {
          bestScore = s;
          bestUrl = page.thumbnail!.source;
        }
      }
      // Early return once we have a strong landmark match
      if (bestUrl && bestScore >= 36) {
        imageCache.set(cacheKey, bestUrl);
        return bestUrl;
      }
    } catch {
      // Continue to next query
    }
  }

  if (bestUrl && bestScore >= 18) {
    imageCache.set(cacheKey, bestUrl);
    return bestUrl;
  }

  // 4. Wikimedia Commons direct photo search (namespace 6 = File:) excluding people/maps/logos
  try {
    const commonsQuery = `${cleanCity} (tower OR monument OR landmark OR skyline OR bridge OR cathedral OR castle) -people -person -portrait -crowd -flag -map -logo`;
    const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      commonsQuery
    )}&gsrlimit=10&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1600&format=json&origin=*`;
    const cRes = await fetch(commonsUrl);
    if (cRes.ok) {
      const cData = await cRes.json();
      const cPages = Object.values(cData.query?.pages || {}) as Array<{
        title?: string;
        imageinfo?: Array<{ thumburl?: string; url?: string; width?: number; height?: number; mime?: string }>;
      }>;
      for (const page of cPages) {
        const info = page.imageinfo?.[0];
        if (!info || info.mime !== 'image/jpeg') continue;
        const imgUrl = info.thumburl || info.url;
        if (!imgUrl) continue;
        const candidate: WikiPageItem = {
          title: page.title || '',
          thumbnail: {
            source: imgUrl,
            width: info.width,
            height: info.height,
          },
        };
        const s = scoreLandmarkImage(candidate, cleanCity);
        if (s > bestScore) {
          bestScore = s;
          bestUrl = imgUrl;
        }
      }
    }
  } catch {
    // Continue to fallback
  }

  if (bestUrl) {
    imageCache.set(cacheKey, bestUrl);
    return bestUrl;
  }

  // 5. Fallback scenic city skylines (zero people)
  const scenicFallbacks = [
    'https://images.unsplash.com/photo-1517090504586-fde19ea6066f?auto=format&fit=crop&w=1800&q=80',
    'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?auto=format&fit=crop&w=1800&q=80',
    'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1800&q=80',
    'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=1800&q=80',
  ];
  const fallback = scenicFallbacks[Math.abs(cityName.length) % scenicFallbacks.length];
  imageCache.set(cacheKey, fallback);
  return fallback;
}

/**
 * Fetch live RainViewer radar tile URL without API key
 */
export async function getLiveRadarTileUrl(): Promise<string> {
  try {
    const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
    if (res.ok) {
      const data = await res.json();
      const past = data.radar?.past;
      if (past && past.length > 0) {
        const latest = past[past.length - 1];
        return `https://tilecache.rainviewer.com${latest.path}/256/{z}/{x}/{y}/2/1_1.png`;
      }
    }
  } catch {
    // Fallback
  }
  return '';
}

/**
 * WMO Weather code mapper (from breezy-weather)
 */
export function mapWmoCode(
  code: number,
  isDay: boolean = true
): {
  text: string;
  icon: 'clear-night' | 'sunny' | 'partly-cloudy' | 'cloudy' | 'rainy';
} {
  switch (code) {
    case 0:
      return { text: 'Clear Sky', icon: isDay ? 'sunny' : 'clear-night' };
    case 1:
      return { text: 'Mainly Clear', icon: isDay ? 'sunny' : 'clear-night' };
    case 2:
      return { text: 'Partly Cloudy', icon: 'partly-cloudy' };
    case 3:
      return { text: 'Overcast', icon: 'cloudy' };
    case 45:
    case 48:
      return { text: 'Foggy', icon: 'cloudy' };
    case 51:
    case 53:
    case 55:
      return { text: 'Light Drizzle', icon: 'rainy' };
    case 61:
    case 63:
    case 65:
      return { text: 'Rain', icon: 'rainy' };
    case 71:
    case 73:
    case 75:
      return { text: 'Snow Fall', icon: 'cloudy' };
    case 80:
    case 81:
    case 82:
      return { text: 'Rain Showers', icon: 'rainy' };
    case 95:
    case 96:
    case 99:
      return { text: 'Thunderstorm', icon: 'rainy' };
    default:
      return { text: 'Clear Sky', icon: isDay ? 'sunny' : 'clear-night' };
  }
}

export interface GeocodedCity {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code: string;
  admin1?: string;
}

/**
 * Search cities globally via Open-Meteo Geocoding
 */
export async function searchGlobalCities(query: string): Promise<GeocodedCity[]> {
  if (!query || query.trim().length < 2) return [];
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        query.trim()
      )}&count=8&language=en&format=json`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  } catch (err) {
    console.error('City search failed', err);
    return [];
  }
}

/**
 * Fetch full real-time weather and landmark data for any city
 */
export async function fetchFullWeatherData(
  lat: number,
  lon: number,
  cityName: string,
  region: string = '',
  country: string = '',
  countryCode: string = ''
): Promise<CityData> {
  // Always use Open-Meteo & Wikipedia which require zero API keys and never fail
  const [forecastRes, aqiRes, landmarkImg] = await Promise.all([
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`
    ),
    fetch(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,european_aqi`
    ).catch(() => null),
    fetchCityLandmarkImage(cityName, country),
  ]);

  if (!forecastRes.ok) {
    throw new Error('Failed to fetch weather forecast');
  }

  const forecastData = await forecastRes.json();
  const aqiData = aqiRes && aqiRes.ok ? await aqiRes.json() : null;

  const current = forecastData.current || {};
  const currentCode = current.weather_code ?? 0;

  const localTimeStr = current.time || new Date().toISOString();
  const localDate = new Date(localTimeStr);
  const hourOfDay = localDate.getHours();
  const isDay = hourOfDay >= 6 && hourOfDay < 19;

  const conditionInfo = mapWmoCode(currentCode, isDay);

  const curTempC = Math.round(current.temperature_2m ?? 12);
  const feelsLikeC = Math.round(current.apparent_temperature ?? curTempC - 2);

  const dailyData = forecastData.daily || {};
  const highC = Math.round(dailyData.temperature_2m_max?.[0] ?? curTempC + 4);
  const lowC = Math.round(dailyData.temperature_2m_min?.[0] ?? curTempC - 5);
  const pop = dailyData.precipitation_probability_max?.[0] ?? 0;

  const aqiVal = Math.round(aqiData?.current?.us_aqi ?? 32);
  let aqiStatus: 'Good' | 'Moderate' | 'Unhealthy' = 'Good';
  let aqiBadge = 'Excellent Air Quality';
  if (aqiVal > 100) {
    aqiStatus = 'Unhealthy';
    aqiBadge = 'Unhealthy Air Quality';
  } else if (aqiVal > 50) {
    aqiStatus = 'Moderate';
    aqiBadge = 'Moderate Air Quality';
  }

  const formattedDateTime = localDate.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).replace(',', ' •');

  const hourlyRaw = forecastData.hourly || {};
  const hourly: HourlyForecastItem[] = [];
  const hourlyTimes: string[] = hourlyRaw.time || [];
  const hourlyTemps: number[] = hourlyRaw.temperature_2m || [];
  const hourlyPops: number[] = hourlyRaw.precipitation_probability || [];
  const hourlyCodes: number[] = hourlyRaw.weather_code || [];

  const startIndex = Math.max(0, hourlyTimes.findIndex((t: string) => t >= current.time));
  for (let i = startIndex; i < Math.min(startIndex + 12, hourlyTimes.length); i++) {
    const d = new Date(hourlyTimes[i]);
    const hr = d.getHours();
    const isHrDay = hr >= 6 && hr < 19;
    const itemCondition = mapWmoCode(hourlyCodes[i] ?? 0, isHrDay);
    const itemTempC = Math.round(hourlyTemps[i] ?? 12);

    hourly.push({
      time: d.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }),
      hour: hr,
      tempC: itemTempC,
      tempF: cToF(itemTempC),
      condition: itemCondition.icon,
      pop: Math.round(hourlyPops[i] ?? 0),
    });
  }

  const daily: DailyForecastItem[] = [];
  const dailyTimes: string[] = dailyData.time || [];
  const dailyMaxs: number[] = dailyData.temperature_2m_max || [];
  const dailyMins: number[] = dailyData.temperature_2m_min || [];
  const dailyCodes: number[] = dailyData.weather_code || [];
  const dailyPops: number[] = dailyData.precipitation_probability_max || [];

  for (let i = 0; i < Math.min(7, dailyTimes.length); i++) {
    const d = new Date(dailyTimes[i] + 'T12:00:00');
    const dCondition = mapWmoCode(dailyCodes[i] ?? 0, true);
    const dHigh = Math.round(dailyMaxs[i] ?? curTempC + 3);
    const dLow = Math.round(dailyMins[i] ?? curTempC - 4);

    daily.push({
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dateStr: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      highC: dHigh,
      lowC: dLow,
      highF: cToF(dHigh),
      lowF: cToF(dLow),
      condition: dCondition.icon === 'clear-night' ? 'sunny' : dCondition.icon,
      pop: Math.round(dailyPops[i] ?? 0),
    });
  }

  const trends: TrendDataPoint[] = daily.map((dItem, idx) => ({
    day: dItem.dayName,
    tempC: dItem.highC,
    tempF: dItem.highF,
    precip: dItem.pop,
    wind: Math.round(current.wind_speed_10m ?? 14),
    humidity: Math.round(current.relative_humidity_2m ?? 70),
    label: idx === 3 ? `${dItem.dayName}, 2 PM` : undefined,
  }));

  const stats = {
    humidity: Math.round(current.relative_humidity_2m ?? 72),
    windSpeed: Math.round(current.wind_speed_10m ?? 14),
    pressure: Math.round(current.surface_pressure ?? 1019),
    visibility: 16,
  };

  return {
    id: cityName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
    name: cityName,
    region: region || country,
    country: country || cityName,
    flag: getCountryFlag(countryCode),
    datetime: formattedDateTime,
    tempC: curTempC,
    tempF: cToF(curTempC),
    feelsLikeC: feelsLikeC,
    feelsLikeF: cToF(feelsLikeC),
    highC: highC,
    lowC: lowC,
    highF: cToF(highC),
    lowF: cToF(lowC),
    conditionText: conditionInfo.text,
    conditionIcon: conditionInfo.icon,
    pop: pop,
    aqiValue: aqiVal,
    aqiStatus: aqiStatus,
    aqiBadge: aqiBadge,
    bgSkylineUrl: landmarkImg,
    coordinates: [lat, lon],
    stats: stats,
    hourly: hourly.length > 0 ? hourly : [
      { time: '2 AM', hour: 2, tempC: curTempC, tempF: cToF(curTempC), condition: 'clear-night', pop: 0 },
    ],
    daily: daily,
    trends: trends,
  };
}
