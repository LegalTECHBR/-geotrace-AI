import axios from "axios";
import { ENV } from "../_core/env";

export interface WeatherData {
  temperature: number;
  feelsLike: number;
  description: string;
  icon: string;
  humidity: number;
  windSpeed: number;
  city: string;
}

/**
 * Fetches current weather from OpenWeather API for given coordinates.
 */
export async function getWeather(lat: number, lng: number): Promise<WeatherData | null> {
  try {
    const apiKey = (ENV as any).openWeatherApiKey;
    if (!apiKey) {
      console.warn("[WeatherService] OPENWEATHER_API_KEY not configured");
      return null;
    }

    const response = await axios.get("https://api.openweathermap.org/data/2.5/weather", {
      params: {
        lat,
        lon: lng,
        appid: apiKey,
        units: "metric",
        lang: "pt_br",
      },
      timeout: 5000,
    });

    const data = response.data;

    return {
      temperature: Math.round(data.main.temp),
      feelsLike: Math.round(data.main.feels_like),
      description: data.weather[0]?.description || "N/A",
      icon: data.weather[0]?.icon || "01d",
      humidity: data.main.humidity,
      windSpeed: Math.round(data.wind.speed * 3.6), // m/s to km/h
      city: data.name,
    };
  } catch (error) {
    console.error("[WeatherService] Failed to fetch weather:", error);
    return null;
  }
}
