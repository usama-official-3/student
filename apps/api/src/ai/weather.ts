/** Lightweight live weather via Open-Meteo (no API key). */

const WEATHER_RE =
  /\b(weather|forecast|temperature|temp|rain|sunny|cloudy|humidity|wind)\b/i;

const WMO: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

export function isWeatherQuestion(message: string): boolean {
  return WEATHER_RE.test(message);
}

function extractPlace(message: string): string | null {
  const cleaned = message
    .replace(WEATHER_RE, ' ')
    .replace(/\b(today|tonight|tomorrow|now|current|please|tell|me|what|is|the|like|in|for|at)\b/gi, ' ')
    .replace(/[?!.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length >= 2 ? cleaned : null;
}

type GeoHit = {
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
};

async function geocode(place: string): Promise<GeoHit | null> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', place);
  url.searchParams.set('count', '1');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as { results?: GeoHit[] };
  return data.results?.[0] ?? null;
}

async function geocodeByIp(ip: string | undefined): Promise<GeoHit | null> {
  if (!ip || ip === '::1' || ip === '127.0.0.1' || ip.startsWith('::ffff:127.')) {
    return null;
  }
  const clean = ip.replace('::ffff:', '');
  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(clean)}?fields=status,city,regionName,country,lat,lon,timezone`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: string;
      city?: string;
      regionName?: string;
      country?: string;
      lat?: number;
      lon?: number;
      timezone?: string;
    };
    if (data.status !== 'success' || data.lat == null || data.lon == null) return null;
    return {
      name: data.city || data.regionName || 'Your area',
      country: data.country,
      admin1: data.regionName,
      latitude: data.lat,
      longitude: data.lon,
      timezone: data.timezone,
    };
  } catch {
    return null;
  }
}

async function forecast(lat: number, lon: number, timezone?: string) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m');
  url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min');
  url.searchParams.set('forecast_days', '1');
  url.searchParams.set('timezone', timezone || 'auto');
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather forecast unavailable');
  return (await res.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
    daily?: {
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
    };
    current_units?: {
      temperature_2m?: string;
      wind_speed_10m?: string;
    };
  };
}

export async function answerWeatherQuestion(
  message: string,
  clientIp?: string,
): Promise<string | null> {
  if (!isWeatherQuestion(message)) return null;

  try {
    const place = extractPlace(message);
    const geo = place ? await geocode(place) : await geocodeByIp(clientIp);
    if (!geo) {
      return place
        ? `I could not find weather for “${place}”. Try a city name, like “weather in Lahore”.`
        : 'Which city should I check? For example: “weather in Karachi” or “weather in London”.';
    }

    const data = await forecast(geo.latitude, geo.longitude, geo.timezone);
    const cur = data.current;
    if (!cur || cur.temperature_2m == null) {
      return 'Weather service returned no current conditions. Try again in a moment.';
    }

    const condition = WMO[cur.weather_code ?? -1] ?? 'Mixed conditions';
    const unit = data.current_units?.temperature_2m ?? '°C';
    const windUnit = data.current_units?.wind_speed_10m ?? 'km/h';
    const high = data.daily?.temperature_2m_max?.[0];
    const low = data.daily?.temperature_2m_min?.[0];
    const where = [geo.name, geo.admin1, geo.country].filter(Boolean).join(', ');

    const lines = [
      `Right now in ${where}: ${condition}, ${Math.round(cur.temperature_2m)}${unit}.`,
    ];
    if (high != null && low != null) {
      lines.push(`Today’s range: ${Math.round(low)}${unit} – ${Math.round(high)}${unit}.`);
    }
    if (cur.relative_humidity_2m != null) {
      lines.push(`Humidity ${Math.round(cur.relative_humidity_2m)}%.`);
    }
    if (cur.wind_speed_10m != null) {
      lines.push(`Wind ${Math.round(cur.wind_speed_10m)} ${windUnit}.`);
    }
    return lines.join(' ');
  } catch {
    return 'I could not reach the weather service right now. Try again in a moment.';
  }
}
