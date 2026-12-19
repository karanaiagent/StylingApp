export type WeatherSnapshot = {
  tempNow: number;
  minToday: number;
  maxToday: number;
  condition: string;
  climateLabel: string;
  styleHint: string;
};

type OpenMeteoResponse = {
  current?: { temperature_2m?: number; weather_code?: number };
  daily?: {
    temperature_2m_min?: number[];
    temperature_2m_max?: number[];
    weather_code?: number[];
  };
};

function conditionFromCode(code: number | undefined): string {
  if (code == null) return 'Current conditions';
  if (code === 0) return 'Clear skies';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Foggy';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  if (code <= 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorms';
  return 'Mixed conditions';
}

function climateLabelFromTemps(minToday: number, maxToday: number): string {
  const mid = (minToday + maxToday) / 2;
  if (mid >= 28) return 'Hot';
  if (mid >= 22) return 'Warm';
  if (mid >= 14) return 'Mild';
  if (mid >= 6) return 'Cool';
  return 'Cold';
}

function styleHintFromWeather(tempNow: number, condition: string): string {
  if (/rain|drizzle|thunder/i.test(condition)) {
    return 'Pack a water-resistant layer and skip suede or untreated leather.';
  }
  if (tempNow >= 26) {
    return 'Choose breathable cotton, linen, and lighter colours for the heat.';
  }
  if (tempNow >= 18) {
    return 'Light layers will carry you from day into evening.';
  }
  if (tempNow >= 10) {
    return 'A knit or light jacket will keep outfits comfortable.';
  }
  return 'Warmer layers and closed shoes will suit the cooler weather.';
}

export function celsiusToFahrenheit(celsius: number) {
  return Math.round((celsius * 9) / 5 + 32);
}

/** Live forecast from Open-Meteo. Returns null when the request fails. */
export async function fetchWeatherForCoords(
  lat: number,
  lng: number,
): Promise<WeatherSnapshot | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    return null;
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(lat))}` +
    `&longitude=${encodeURIComponent(String(lng))}` +
    `&current=temperature_2m,weather_code` +
    `&daily=temperature_2m_min,temperature_2m_max,weather_code` +
    `&timezone=auto&forecast_days=1`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = (await res.json()) as OpenMeteoResponse;
    const tempNow = json.current?.temperature_2m;
    const minToday = json.daily?.temperature_2m_min?.[0];
    const maxToday = json.daily?.temperature_2m_max?.[0];
    if (
      typeof tempNow !== 'number' ||
      typeof minToday !== 'number' ||
      typeof maxToday !== 'number'
    ) {
      return null;
    }

    const condition = conditionFromCode(
      json.current?.weather_code ?? json.daily?.weather_code?.[0],
    );
    return {
      tempNow: Math.round(tempNow),
      minToday: Math.round(minToday),
      maxToday: Math.round(maxToday),
      condition,
      climateLabel: climateLabelFromTemps(minToday, maxToday),
      styleHint: styleHintFromWeather(tempNow, condition),
    };
  } catch {
    return null;
  }
}
