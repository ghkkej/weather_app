
// API Configuration
const API_KEY = "255249e35eb64c79d530418fbd4b6cce";
const BASE_URL = "https://api.openweathermap.org/data/2.5";
const GEO_URL = "https://api.openweathermap.org/geo/1.0";

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const unitToggle = document.getElementById('unitToggle');
const themeToggle = document.getElementById('themeToggle');
const weatherDisplay = document.getElementById('weatherDisplay');
const loadingSkeleton = document.getElementById('loadingSkeleton');
const errorMessage = document.getElementById('errorMessage');
const weatherBackground = document.getElementById('weatherBackground');
const rainContainer = document.getElementById('rainContainer');
const starsContainer = document.getElementById('starsContainer');
const recentSearches = document.getElementById('recentSearches');
const recentList = document.getElementById('recentList');

// State Variables
let isCelsius = true;
let isDarkMode = false;
let currentWeatherData = null;
let recentCities = JSON.parse(localStorage.getItem('recentCities')) || [];

if (recentCities.length > 0 && typeof recentCities[0] === 'string') {
    recentCities = recentCities.map(city => ({ city: city, weatherMain: 'Clear', icon: '01d' }));
    localStorage.setItem('recentCities', JSON.stringify(recentCities));
}

document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    loadRecentSearches();
    checkUserPreferences();
});

// Setup Event Listeners
function setupEventListeners() {
    searchBtn.addEventListener('click', () => searchWeather(searchInput.value));
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchWeather(searchInput.value);
    });
    locationBtn.addEventListener('click', getCurrentLocation);
    unitToggle.addEventListener('click', toggleTemperatureUnit);
    themeToggle.addEventListener('click', toggleTheme);

    // Search input focus/blur for recent searches
    searchInput.addEventListener('focus', showRecentSearches);
    searchInput.addEventListener('blur', () => setTimeout(hideRecentSearches, 200));
}

// Weather Search Function
async function searchWeather(city) {
    if (!city.trim()) return;

    showLoading();
    hideError();

    try {
        // Get coordinates for the city
        const coords = await getCoordinates(city);
        if (!coords) throw new Error('City not found');

        // Get current weather
        const currentWeather = await getCurrentWeather(coords.lat, coords.lon);
        currentWeatherData = currentWeather;

        // Get forecast data (hourly and daily)
        const forecastData = await getForecastData(coords.lat, coords.lon);

        // Update UI
        updateWeatherDisplay(currentWeather, forecastData);
        updateBackground(currentWeather.weather[0].main, currentWeather.weather[0].icon);
        addToRecentSearches(city);

        showWeather();
    } catch (error) {
        console.error('Weather search error:', error);
        showError();
    } finally {
        hideLoading();
    }
}

// Get Coordinates from City Name
async function getCoordinates(city) {
    try {
        const response = await fetch(`${GEO_URL}/direct?q=${city}&limit=1&appid=${API_KEY}`);
        const data = await response.json();
        if (data.length === 0) return null;
        return { lat: data[0].lat, lon: data[0].lon, name: data[0].name, country: data[0].country };
    } catch (error) {
        console.error('Geocoding error:', error);
        return null;
    }
}

// Get Current Weather
async function getCurrentWeather(lat, lon) {
    const units = isCelsius ? 'metric' : 'imperial';
    const response = await fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=${units}&appid=${API_KEY}`);
    if (!response.ok) throw new Error('Weather API error');
    return await response.json();
}

// Get Forecast Data
async function getForecastData(lat, lon) {
    const units = isCelsius ? 'metric' : 'imperial';
    const response = await fetch(`${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${API_KEY}`);
    if (!response.ok) throw new Error('Forecast API error');
    return await response.json();
}

// Update Weather Display
function updateWeatherDisplay(current, forecast) {
    // Main weather info
    document.getElementById('temperature').textContent = `${Math.round(current.main.temp)}°${isCelsius ? 'C' : 'F'}`;
    document.getElementById('cityName').textContent = current.name;
    document.getElementById('country').textContent = getCountryName(current.sys.country);
    document.getElementById('weatherCondition').textContent = current.weather[0].description;
    document.getElementById('feelsLike').textContent = `Feels like ${Math.round(current.main.feels_like)}°${isCelsius ? 'C' : 'F'}`;

    // Weather icon
    const iconCode = current.weather[0].icon;
    document.getElementById('weatherIcon').src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;

    // Details
    document.getElementById('humidity').textContent = `${current.main.humidity}%`;
    document.getElementById('windSpeed').textContent = `${current.wind.speed} ${isCelsius ? 'km/h' : 'mph'}`;
    document.getElementById('pressure').textContent = `${current.main.pressure} hPa`;
    document.getElementById('visibility').textContent = `${(current.visibility / 1000).toFixed(1)} km`;

    // Mock UV Index and AQI (OpenWeatherMap free tier doesn't provide these)
    document.getElementById('uvIndex').textContent = getMockUVIndex(current.weather[0].main);
    document.getElementById('aqi').textContent = getMockAQI(current.weather[0].main);

    // Sunrise/Sunset
    const sunrise = new Date(current.sys.sunrise * 1000);
    const sunset = new Date(current.sys.sunset * 1000);
    document.getElementById('sunrise').textContent = formatTime(sunrise);
    document.getElementById('sunset').textContent = formatTime(sunset);

    // Recommendations
    document.getElementById('workoutAdvice').textContent = getWorkoutRecommendation(current);
    document.getElementById('travelAdvice').textContent = getTravelRecommendation(current);

    // Hourly Forecast
    updateHourlyForecast(forecast);

    // Daily Forecast
    updateDailyForecast(forecast);
}

// Update Hourly Forecast
function updateHourlyForecast(forecast) {
    const hourlyContainer = document.getElementById('hourlyForecast');
    hourlyContainer.innerHTML = '';

    // Get next 24 hours (8 * 3-hour intervals)
    const hourlyData = forecast.list.slice(0, 8);

    hourlyData.forEach(item => {
        const time = new Date(item.dt * 1000);
        const hour = time.getHours();
        const displayHour = hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`;

        const hourlyItem = document.createElement('div');
        hourlyItem.className = 'hourly-item';
        hourlyItem.innerHTML = `
            <p class="hourly-time">${displayHour}</p>
            <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png" alt="" class="hourly-icon">
            <p class="hourly-temp">${Math.round(item.main.temp)}°</p>
        `;
        hourlyContainer.appendChild(hourlyItem);
    });
}

// Update Daily Forecast
function updateDailyForecast(forecast) {
    const dailyContainer = document.getElementById('dailyForecast');
    dailyContainer.innerHTML = '';

    // Group by day
    const dailyData = {};
    forecast.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dayKey = date.toDateString();

        if (!dailyData[dayKey]) {
            dailyData[dayKey] = {
                temps: [],
                weather: item.weather[0],
                date: date
            };
        }
        dailyData[dayKey].temps.push(item.main.temp);
    });

    // Take next 7 days
    const days = Object.values(dailyData).slice(0, 7);

    days.forEach(day => {
        const maxTemp = Math.max(...day.temps);
        const minTemp = Math.min(...day.temps);
        const dayName = day.date.toLocaleDateString('en-US', { weekday: 'short' });

        const dailyItem = document.createElement('div');
        dailyItem.className = 'daily-item';
        dailyItem.innerHTML = `
            <div class="daily-day">${dayName}</div>
            <img src="https://openweathermap.org/img/wn/${day.weather.icon}.png" alt="" class="daily-icon">
            <div class="daily-temps">
                <div class="daily-max">${Math.round(maxTemp)}°</div>
                <div class="daily-min">${Math.round(minTemp)}°</div>
            </div>
        `;
        dailyContainer.appendChild(dailyItem);
    });
}

function getWorkoutRecommendation(current) {
    const main = current.weather[0].main;
    const temp = current.main.temp;
    const icon = current.weather[0].icon;

    if (main === 'Rain' || main === 'Drizzle' || main === 'Thunderstorm' || main === 'Snow' || main === 'Mist' || main === 'Fog') {
        return 'Pick an indoor workout today — wet or cool conditions outside.';
    }

    if (!icon.includes('d')) {
        return 'Evening exercise is fine, but keep it light and close to home.';
    }

    if (temp >= 30) {
        return 'A morning or evening workout is best — it’s very warm outside.';
    }

    if (temp <= 8) {
        return 'Cool weather is great for a run, just warm up well first.';
    }

    return 'Great weather to workout outside — take advantage of it!';
}

function getTravelRecommendation(current) {
    const main = current.weather[0].main;
    const visibility = current.visibility;
    const wind = current.wind.speed;
    const icon = current.weather[0].icon;

    if (main === 'Thunderstorm' || main === 'Snow' || visibility < 5000) {
        return 'Travel may be challenging — use caution and allow extra time.';
    }

    if (main === 'Rain' || main === 'Drizzle') {
        return 'Wet roads ahead — drive carefully and keep distance.';
    }

    if (wind > 14) {
        return 'Windy conditions are present — secure loose items during travel.';
    }

    if (!icon.includes('d')) {
        return 'Night travel is okay — keep headlights on and stay alert.';
    }

    return 'Excellent travel conditions — smooth roads ahead.';
}

// Update Background based on weather
function updateBackground(weatherMain, icon) {
    const body = document.body;
    const background = document.getElementById('weatherBackground');

    const themeClasses = ['sunny-bg', 'rainy-bg', 'night-bg', 'cloudy-bg'];
    body.classList.remove(...themeClasses);
    background.classList.remove(...themeClasses);

    let bgClass = 'cloudy-bg';
    if (weatherMain === 'Clear' && icon.includes('d')) {
        bgClass = 'sunny-bg';
    } else if (weatherMain === 'Rain' || weatherMain === 'Drizzle') {
        bgClass = 'rainy-bg';
        createRainAnimation();
    } else if (weatherMain === 'Thunderstorm') {
        bgClass = 'rainy-bg';
        createRainAnimation();
    } else if (weatherMain === 'Snow') {
        bgClass = 'cloudy-bg';
    } else if (icon.includes('n')) {
        bgClass = 'night-bg';
        createStarsAnimation();
    }

    body.classList.add(bgClass);
    background.classList.add(bgClass);

    if (bgClass !== 'rainy-bg') clearRainAnimation();
    if (bgClass !== 'night-bg') clearStarsAnimation();
}

// Create Rain Animation
function createRainAnimation() {
    clearRainAnimation();
    for (let i = 0; i < 50; i++) {
        const drop = document.createElement('div');
        drop.className = 'rain-drop';
        drop.style.left = Math.random() * 100 + '%';
        drop.style.animationDelay = Math.random() * 2 + 's';
        drop.style.animationDuration = (Math.random() * 0.5 + 0.5) + 's';
        rainContainer.appendChild(drop);
    }
}

// Clear Rain Animation
function clearRainAnimation() {
    rainContainer.innerHTML = '';
}

// Create Stars Animation
function createStarsAnimation() {
    clearStarsAnimation();
    for (let i = 0; i < 100; i++) {
        const star = document.createElement('div');
        star.className = 'star';
        star.style.left = Math.random() * 100 + '%';
        star.style.top = Math.random() * 100 + '%';
        star.style.animationDelay = Math.random() * 2 + 's';
        starsContainer.appendChild(star);
    }
}

// Clear Stars Animation
function clearStarsAnimation() {
    starsContainer.innerHTML = '';
}

// Get Current Location
function getCurrentLocation() {
    if (navigator.geolocation) {
        locationBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Getting location...';
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                try {
                    const weather = await getCurrentWeather(latitude, longitude);
                    currentWeatherData = weather;
                    const forecast = await getForecastData(latitude, longitude);
                    updateWeatherDisplay(weather, forecast);
                    updateBackground(weather.weather[0].main, weather.weather[0].icon);
                    showWeather();
                } catch (error) {
                    showError();
                }
                locationBtn.innerHTML = '<i class="fas fa-map-marker-alt me-2"></i>Use Current Location';
            },
            (error) => {
                console.error('Geolocation error:', error);
                alert('Unable to get your location. Please allow location access.');
                locationBtn.innerHTML = '<i class="fas fa-map-marker-alt me-2"></i>Use Current Location';
            }
        );
    } else {
        alert('Geolocation is not supported by this browser.');
    }
}

// Toggle Temperature Unit
function toggleTemperatureUnit() {
    isCelsius = !isCelsius;
    document.getElementById('unitText').textContent = isCelsius ? '°C' : '°F';
    localStorage.setItem('temperatureUnit', isCelsius ? 'celsius' : 'fahrenheit');

    const cityToSearch = searchInput.value.trim() || (currentWeatherData ? currentWeatherData.name : '');
    if (cityToSearch) {
        searchInput.value = cityToSearch;
        searchWeather(cityToSearch);
    }
}

// Toggle Theme
function toggleTheme() {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark-mode', isDarkMode);
    document.getElementById('themeIcon').className = isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
}

// Load Recent Searches
function loadRecentSearches() {
    if (recentCities.length > 0) {
        recentSearches.style.display = 'block';
        updateRecentSearchesUI();
    }
}

// Add to Recent Searches
function addToRecentSearches(city) {
    const cityName = city.toLowerCase();
    recentCities = recentCities.filter(c => c.city.toLowerCase() !== cityName);
    recentCities.unshift({ city: city, weatherMain: currentWeatherData.weather[0].main, icon: currentWeatherData.weather[0].icon });
    recentCities = recentCities.slice(0, 5); // Keep only 5 recent searches
    localStorage.setItem('recentCities', JSON.stringify(recentCities));
    updateRecentSearchesUI();
}

// Update Recent Searches UI
function updateRecentSearchesUI() {
    recentList.innerHTML = '';
    recentCities.forEach(item => {
        const badge = document.createElement('span');
        badge.className = 'badge rounded-pill me-2 mb-2';
        badge.textContent = item.city;
        badge.onclick = () => {
            searchInput.value = item.city;
            // Update background immediately with cached weather
            updateBackground(item.weatherMain, item.icon);
            searchWeather(item.city);
        };
        recentList.appendChild(badge);
    });
    recentSearches.style.display = recentCities.length > 0 ? 'block' : 'none';
}

// Show/Hide Recent Searches
function showRecentSearches() {
    if (recentCities.length > 0) {
        recentSearches.style.display = 'block';
    }
}

function hideRecentSearches() {
    recentSearches.style.display = 'none';
}

// Check User Preferences
function checkUserPreferences() {
    const savedUnit = localStorage.getItem('temperatureUnit');
    const savedTheme = localStorage.getItem('theme');

    if (savedUnit === 'fahrenheit') {
        isCelsius = false;
        document.getElementById('unitText').textContent = '°F';
    }

    if (savedTheme === 'dark') {
        isDarkMode = true;
        document.body.classList.add('dark-mode');
        document.getElementById('themeIcon').className = 'fas fa-sun';
    }
}

// UI State Functions
function showLoading() {
    weatherDisplay.style.display = 'none';
    errorMessage.style.display = 'none';
    loadingSkeleton.style.display = 'block';
}

function hideLoading() {
    loadingSkeleton.style.display = 'none';
}

function showWeather() {
    weatherDisplay.style.display = 'block';
    weatherDisplay.classList.add('fade-in');
}

function showError() {
    weatherDisplay.style.display = 'none';
    errorMessage.style.display = 'block';
}

function hideError() {
    errorMessage.style.display = 'none';
}

// Utility Functions
function getCountryName(countryCode) {
    const countries = {
        'US': 'United States', 'GB': 'United Kingdom', 'CA': 'Canada', 'AU': 'Australia',
        'DE': 'Germany', 'FR': 'France', 'IT': 'Italy', 'ES': 'Spain', 'JP': 'Japan',
        'KR': 'South Korea', 'CN': 'China', 'IN': 'India', 'BR': 'Brazil', 'MX': 'Mexico'
    };
    return countries[countryCode] || countryCode;
}

function formatTime(date) {
    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

function getMockUVIndex(weatherMain) {
    const uvMap = {
        'Clear': '7', 'Clouds': '3', 'Rain': '1', 'Drizzle': '2',
        'Thunderstorm': '1', 'Snow': '1', 'Mist': '2', 'Fog': '1'
    };
    return uvMap[weatherMain] || '3';
}

function getMockAQI(weatherMain) {
    const aqiMap = {
        'Clear': '25', 'Clouds': '45', 'Rain': '15', 'Drizzle': '20',
        'Thunderstorm': '30', 'Snow': '10', 'Mist': '60', 'Fog': '70'
    };
    return aqiMap[weatherMain] || '35';
}