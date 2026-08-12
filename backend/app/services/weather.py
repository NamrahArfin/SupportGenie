import httpx
import logging

logger = logging.getLogger("supportgenie.weather")

class WeatherService:
    """
    Retrieves weather details from Open-Meteo API.
    Uses Open-Meteo Geocoding API to resolve names to coordinates first.
    """
    
    async def get_weather(self, location: str) -> dict:
        """
        Fetches current weather for a given location string.
        """
        location = location.strip()
        if not location:
            return {"error": "Location cannot be empty."}

        try:
            # 1. Geocode location using Open-Meteo free geocoding API
            geocode_url = f"https://geocoding-api.open-meteo.com/v1/search?name={location}&count=1&language=en&format=json"
            async with httpx.AsyncClient() as client:
                geo_resp = await client.get(geocode_url, timeout=10.0)
                if geo_resp.status_code != 200:
                    return {"error": f"Geocoding API returned status code {geo_resp.status_code}"}
                
                geo_data = geo_resp.json()
                results = geo_data.get("results")
                if not results or len(results) == 0:
                    return {"error": f"Could not find coordinates for location '{location}'"}
                
                city_info = results[0]
                lat = city_info.get("latitude")
                lon = city_info.get("longitude")
                name = city_info.get("name")
                country = city_info.get("country", "")
                
                # 2. Get current weather for coordinates
                weather_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current_weather=true"
                weather_resp = await client.get(weather_url, timeout=10.0)
                if weather_resp.status_code != 200:
                    return {"error": f"Weather API returned status code {weather_resp.status_code}"}
                
                weather_data = weather_resp.json()
                current_weather = weather_data.get("current_weather")
                if not current_weather:
                    return {"error": f"No weather data found for coordinates ({lat}, {lon})"}
                
                temp = current_weather.get("temperature")
                windspeed = current_weather.get("windspeed")
                weathercode = current_weather.get("weathercode")
                
                # Map standard WMO weather codes to human-readable labels
                weather_desc = self._get_weather_description(weathercode)
                
                return {
                    "location": f"{name}, {country}".strip(", "),
                    "temperature": f"{temp}°C",
                    "windspeed": f"{windspeed} km/h",
                    "condition": weather_desc,
                    "latitude": lat,
                    "longitude": lon
                }
                
        except httpx.RequestError as e:
            logger.error(f"HTTP request error fetching weather for {location}: {str(e)}")
            return {"error": "Weather service is currently offline. Please try again later."}
        except Exception as e:
            logger.exception(f"Unexpected error getting weather for {location}: {str(e)}")
            return {"error": "Failed to retrieve weather details due to an internal error."}

    def _get_weather_description(self, code: int) -> str:
        wmo_codes = {
            0: "Clear sky",
            1: "Mainly clear",
            2: "Partly cloudy",
            3: "Overcast",
            45: "Fog",
            48: "Depositing rime fog",
            51: "Light drizzle",
            53: "Moderate drizzle",
            55: "Dense drizzle",
            61: "Slight rain",
            63: "Moderate rain",
            65: "Heavy rain",
            71: "Slight snow fall",
            73: "Moderate snow fall",
            75: "Heavy snow fall",
            77: "Snow grains",
            80: "Slight rain showers",
            81: "Moderate rain showers",
            82: "Violent rain showers",
            85: "Slight snow showers",
            86: "Heavy snow showers",
            95: "Thunderstorm",
            96: "Thunderstorm with slight hail",
            99: "Thunderstorm with heavy hail"
        }
        return wmo_codes.get(code, "Unknown weather condition")

weather_service = WeatherService()
