
const apiKey = "c3645fbb24666fc1fb299c3522689c71";
let isCelsius = true;

// Weather info elements
const safeGet = id => document.getElementById(id) || null;
const unitToggle = safeGet("unitToggle");
const searchBtn = safeGet("searchBtn");
const cityInput = safeGet("cityInput");
const weatherCard = safeGet("weatherCard");
const errorMsg = safeGet("errorMsg");

const cityName = safeGet("cityName");
const temperature = safeGet("temperature");
const description = safeGet("description");
const weatherIcon = safeGet("weatherIcon");
const feelsLike = safeGet("feelsLike");
const humidity = safeGet("humidity");
const windSpeed = safeGet("windSpeed");

// Extra detail elements 
const pressure = safeGet("pressure");
const visibility = safeGet("visibility");
const sunrise = safeGet("sunrise");
const sunset = safeGet("sunset");

// show error text
function showError(text) {
  if (errorMsg) {
    errorMsg.textContent = text;
    errorMsg.style.display = "block";
  } else {
    console.warn("Error element missing:", text);
  }
}

//  hide error
function hideError() {
  if (errorMsg) errorMsg.style.display = "none";
}

function setText(el, text) {
  if (el) el.textContent = text;
}

// fetch URL
function buildUrl(city) {
  return `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
}

// Main fetch function
async function getWeather(city) {
  try {
    if (!city || !city.trim()) {
      showError("Please enter a valid city name.");
      return;
    }

    showError("Fetching weather data...");

    const url = buildUrl(city.trim());
    console.log("Fetching:", url);

    const response = await fetch(url).catch(err => {
      // network-level error
      throw new Error("network");
    });

    // get JSON even if not ok so we can read message
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      // specific status handling
      if (response.status === 401) throw new Error("invalid_key");
      if (response.status === 404) throw new Error("not_found");
      //  API Error Handling
      const msg = data && data.message ? data.message : "api_error";
      const e = new Error(msg);
      e.code = response.status;
      throw e;
    }

    //  hide error
    hideError();

    // Show card if exists
    if (weatherCard) weatherCard.classList.remove("hidden");

    // Update UI safely
    setText(cityName, `${data.name || ""}${data.sys && data.sys.country ? ", " + data.sys.country : ""}`);

    // Temperature conversion
    const tempC = data.main && typeof data.main.temp === "number" ? data.main.temp : null;
    if (temperature && tempC !== null) {
      const tempF = (tempC * 9) / 5 + 32;
      setText(temperature, isCelsius ? `${Math.round(tempC)}°C` : `${Math.round(tempF)}°F`);
    }

    setText(description, data.weather && data.weather[0] && data.weather[0].description ? data.weather[0].description : "");
    if (weatherIcon && data.weather && data.weather[0] && data.weather[0].icon) {
      weatherIcon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
      weatherIcon.alt = data.weather[0].main || "weather icon";
    }

    // feels-like: convert only display; 
    if (feelsLike && data.main && typeof data.main.feels_like === "number") {
      const fC = data.main.feels_like;
      const fF = (fC * 9) / 5 + 32;
      setText(feelsLike, isCelsius ? `${Math.round(fC)}°C` : `${Math.round(fF)}°F`);
    }

    setText(humidity, data.main && data.main.humidity ? `${data.main.humidity}%` : "");
    setText(windSpeed, data.wind && typeof data.wind.speed === "number" ? `${Math.round(data.wind.speed)} km/h` : "");

    setText(pressure, data.main && data.main.pressure ? `${data.main.pressure}` : "");
    setText(visibility, data.visibility ? `${data.visibility} m` : "");

    if (sunrise && data.sys && data.sys.sunrise) {
      const t = new Date(data.sys.sunrise * 1000);
      setText(sunrise, t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }
    if (sunset && data.sys && data.sys.sunset) {
      const t = new Date(data.sys.sunset * 1000);
      setText(sunset, t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }
  } catch (err) {
    // Map internal errors
    console.error("getWeather error:", err);
    if (err.message === "network") {
      showError("Network issue — please check your connection.");
    } else if (err.message === "invalid_key") {
      showError("Invalid API key — check your configuration.");
    } else if (err.message === "not_found" || err.message === "City not found" || err.message.toLowerCase().includes("city")) {
      showError("City not found — please Enter a valid city name.");
    } else {
      // if API provided message 
      showError(err.message || "Something went wrong. Please try again.");
    }
    if (weatherCard) weatherCard.classList.add("hidden");
  }
}

// Safe event wiring
if (searchBtn && cityInput) {
  searchBtn.addEventListener("click", () => {
    const city = cityInput.value || "";
    console.log("City entered:", city);
    if (!city.trim()) {
      showError("Please enter a city name");
      return;
    }
    getWeather(city);
    cityInput.value = "";
  });

  cityInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") searchBtn.click();
  });
} else {
  console.warn("Search button or city input missing from HTML.");
}

// Safe unit toggle wiring
if (unitToggle) {
  unitToggle.addEventListener("click", () => {
    isCelsius = !isCelsius;
    // If weather displayed, update temps without new fetch
    if (cityName && cityName.textContent) {
      const currentCity = cityName.textContent.split(",")[0];
      if (currentCity) {
        // Re-use last displayed data by re-fetching (safe)
        getWeather(currentCity);
      }
    }
  });
} else {
  console.warn("unitToggle button missing from HTML.");
}
