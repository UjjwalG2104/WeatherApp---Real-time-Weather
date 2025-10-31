// ===== CONSTANTS =====
const WEATHER_API_KEY = 'YOUR_OPENWEATHER_API_KEY';
const GEOCODING_API_KEY = 'YOUR_GEOCODING_API_KEY';
const AIR_QUALITY_API_KEY = 'YOUR_AIR_QUALITY_API_KEY';

// API Endpoints
const API_ENDPOINTS = {
    WEATHER: 'https://api.openweathermap.org/data/2.5/weather',
    FORECAST: 'https://api.openweathermap.org/data/2.5/forecast',
    GEOCODING: 'https://api.openweathermap.org/geo/1.0/direct',
    REVERSE_GEOCODING: 'https://api.openweathermap.org/geo/1.0/reverse',
    AIR_QUALITY: 'https://api.openweathermap.org/data/2.5/air_pollution',
    WEATHER_ICON: 'https://openweathermap.org/img/wn/'
};

// Weather condition codes for different weather types
const WEATHER_CONDITIONS = {
    THUNDERSTORM: [200, 201, 202, 210, 211, 212, 221, 230, 231, 232],
    DRIZZLE: [300, 301, 302, 310, 311, 312, 313, 314, 321],
    RAIN: [500, 501, 502, 503, 504, 511, 520, 521, 522, 531],
    SNOW: [600, 601, 602, 611, 612, 613, 615, 616, 620, 621, 622],
    ATMOSPHERE: [701, 711, 721, 731, 741, 751, 761, 762, 771, 781],
    CLEAR: [800],
    CLOUDS: [801, 802, 803, 804]
};

// Weather theme configurations
const WEATHER_THEMES = {
    CLEAR: {
        primary: '#FFD700',
        secondary: '#FFA500',
        background: 'linear-gradient(135deg, #56CCF2, #2F80ED)'
    },
    CLOUDS: {
        primary: '#A9A9A9',
        secondary: '#696969',
        background: 'linear-gradient(135deg, #B2B2B2, #7A7A7A)'
    },
    RAIN: {
        primary: '#6495ED',
        secondary: '#4169E1',
        background: 'linear-gradient(135deg, #4B6CB7, #182848)'
    },
    THUNDERSTORM: {
        primary: '#9370DB',
        secondary: '#663399',
        background: 'linear-gradient(135deg, #1F1C2C, #928DAB)'
    },
    SNOW: {
        primary: '#E0F7FA',
        secondary: '#B2EBF2',
        background: 'linear-gradient(135deg, #E0EAFC, #CFDEF3)'
    },
    DEFAULT: {
        primary: '#00F0FF',
        secondary: '#00B4D8',
        background: 'linear-gradient(135deg, #0F2027, #203A43, #2C5364)'
    }
};

// ===== DOM ELEMENTS =====
const locationInput = document.getElementById('location-input');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const locationElement = document.getElementById('location');
const tempElement = document.getElementById('temp');
const weatherDescElement = document.getElementById('weather-desc');
const humidityElement = document.getElementById('humidity');
const windElement = document.getElementById('wind');
const pressureElement = document.getElementById('pressure');
const visibilityElement = document.getElementById('visibility');
const feelsLikeElement = document.getElementById('feels-like');
const currentDateElement = document.getElementById('current-date');
const weatherIcon = document.getElementById('weather-icon');
const forecastElement = document.getElementById('forecast');
const mapElement = document.getElementById('map');
const themeToggle = document.getElementById('theme-toggle');
const mapTypeBtn = document.getElementById('map-type-btn');
const mapRefreshBtn = document.getElementById('map-refresh-btn');
const toastElement = document.getElementById('toast');

// State
let map;
let mapLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
});
let markers = [];
let currentLocation = null;
let mapType = 'street'; // 'street' or 'satellite'

// Initialize map
function initMap(lat = 0, lon = 0, zoom = 2) {
    if (map) {
        map.off();
        map.remove();
    }
    
    map = L.map('map').setView([lat || 0, lon || 0], zoom || 2);
    
    // Add default tile layer
    mapLayer.addTo(map);
    
    // Add scale control
    L.control.scale({ imperial: false }).addTo(map);
    
    // Add event listeners for map interaction
    map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        updateWeather(lat, lng);
    });
}

// Initialize map with default view
initMap();

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Initialize theme from localStorage or prefer-color-scheme
    initTheme();
    
    // Set current date
    updateCurrentDate();
    
    // Load last saved weather data or get current location
    loadLastWeatherData();
    
    // Set up event listeners
    setupEventListeners();
});

function setupEventListeners() {
    searchBtn.addEventListener('click', searchLocation);
    locationBtn.addEventListener('click', getCurrentLocation);
    themeToggle.addEventListener('click', toggleTheme);
    mapTypeBtn.addEventListener('click', toggleMapType);
    mapRefreshBtn.addEventListener('click', refreshMap);
    
    locationInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchLocation();
    });
    
    // Add touch event for mobile devices
    locationInput.addEventListener('touchend', (e) => {
        if (window.innerWidth < 768) {
            e.target.focus();
        }
    });
}

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    // Update icon
    themeToggle.innerHTML = newTheme === 'dark' 
        ? '<i class="fas fa-sun"></i>' 
        : '<i class="fas fa-moon"></i>';
    
    // Add rotation animation
    themeToggle.classList.add('rotating');
    setTimeout(() => {
        themeToggle.classList.remove('rotating');
    }, 800);
    
    showToast(`Switched to ${newTheme} mode`);
}

// Map Controls
function toggleMapType() {
    if (mapType === 'street') {
        mapType = 'satellite';
        mapLayer.remove();
        mapLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
        }).addTo(map);
        mapTypeBtn.innerHTML = '<i class="fas fa-map"></i>';
    } else {
        mapType = 'street';
        mapLayer.remove();
        mapLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);
        mapTypeBtn.innerHTML = '<i class="fas fa-satellite"></i>';
    }
    
    showToast(`Switched to ${mapType} view`);
}

function refreshMap() {
    if (currentLocation) {
        const { lat, lon } = currentLocation;
        map.setView([lat, lon], map.getZoom());
        showToast('Map view refreshed');
    }
}

// Date and Time
function updateCurrentDate() {
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    currentDateElement.textContent = new Date().toLocaleDateString('en-US', options);
}

// Toast Notifications
function showToast(message, duration = 3000) {
    toastElement.textContent = message;
    toastElement.classList.add('show');
    
    setTimeout(() => {
        toastElement.classList.remove('show');
    }, duration);
}

// Initialize service worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('ServiceWorker registration successful');
            })
            .catch(err => {
                console.log('ServiceWorker registration failed: ', err);
            });
    });
}

// Get weather by location name
async function searchLocation() {
    const location = locationInput.value.trim();
    if (!location) {
        showToast('Please enter a location');
        locationInput.focus();
        return;
    }

    try {
        // Show loading state
        document.body.classList.add('loading');
        
        // Using OpenWeather Geocoding API to get coordinates
        const response = await fetch(`/api/geocode?q=${encodeURIComponent(location)}`);
        
        if (!response.ok) {
            throw new Error('Location not found');
        }
        
        const data = await response.json();
        
        if (data && data.length > 0) {
            const { lat, lon, name, country } = data[0];
            await updateWeather(lat, lon, `${name}, ${country}`);
            locationInput.blur(); // Remove focus from search input on mobile
        } else {
            throw new Error('Location not found. Please try another search.');
        }
    } catch (error) {
        console.error('Search Error:', error);
        showToast(error.message || 'Error fetching location. Please try again.');
    } finally {
        document.body.classList.remove('loading');
    }
}

// Get current location
function getCurrentLocation() {
    if (navigator.geolocation) {
        // Show loading state
        locationBtn.disabled = true;
        locationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    await updateWeather(latitude, longitude);
                    showToast('Location updated');
                } catch (error) {
                    console.error('Location Error:', error);
                    showToast('Error getting weather for your location');
                } finally {
                    locationBtn.disabled = false;
                    locationBtn.innerHTML = '<i class="fas fa-location-arrow"></i>';
                }
            },
            (error) => {
                console.error('Geolocation Error:', error);
                let errorMessage = 'Unable to retrieve your location. ';
                
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage += 'Please enable location permissions in your browser settings.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage += 'Location information is unavailable.';
                        break;
                    case error.TIMEOUT:
                        errorMessage += 'The request to get your location timed out.';
                        break;
                    default:
                        errorMessage += 'Please try again or search for a location manually.';
                }
                
                showToast(errorMessage);
                locationBtn.disabled = false;
                locationBtn.innerHTML = '<i class="fas fa-location-arrow"></i>';
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    } else {
        showToast('Geolocation is not supported by your browser');
    }
}

// Update weather data
async function updateWeather(lat, lon, locationName = null) {
    try {
        // Show loading state
        document.body.classList.add('loading');
        
        // Fetch weather data
        const [weatherResponse, forecastResponse] = await Promise.all([
            fetch(`/api/weather?lat=${lat}&lon=${lon}`),
            fetch(`/api/forecast?lat=${lat}&lon=${lon}`)
        ]);
        
        if (!weatherResponse.ok || !forecastResponse.ok) {
            throw new Error('Error fetching weather data');
        }
        
        const [weatherData, forecastData] = await Promise.all([
            weatherResponse.json(),
            forecastResponse.json()
        ]);
        
        if (weatherData.cod !== 200) {
            throw new Error(weatherData.message || 'Error fetching weather data');
        }
        
        // Update current location
        currentLocation = { lat, lon };
        
        // Update UI with weather data
        updateCurrentWeatherUI(weatherData, locationName);
        updateForecastUI(forecastData);
        updateMap(lat, lon, weatherData);
        
        // Save to local storage for offline use
        saveWeatherData(weatherData, forecastData, lat, lon);
        
        // Update page title
        document.title = `${Math.round(weatherData.main.temp)}°C | ${locationName || weatherData.name} - WeatherPro`;
        
        return true;
        
    } catch (error) {
        console.error('Weather Update Error:', error);
        showToast(error.message || 'Error updating weather data');
        return false;
    } finally {
        document.body.classList.remove('loading');
    }
}

// Update current weather UI
function updateCurrentWeatherUI(data, locationName = null) {
    // Location and date
    locationElement.innerHTML = `<i class="fas fa-map-marker-alt"></i> <span>${locationName || `${data.name}, ${data.sys.country}`}</span>`;
    updateCurrentDate();
    
    // Main weather info
    tempElement.textContent = Math.round(data.main.temp);
    weatherDescElement.textContent = data.weather[0].description;
    
    // Weather details
    humidityElement.textContent = `${data.main.humidity}%`;
    windElement.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
    pressureElement.textContent = `${data.main.pressure} hPa`;
    visibilityElement.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    feelsLikeElement.textContent = Math.round(data.main.feels_like);
    
    // Weather icon
    const iconCode = data.weather[0].icon;
    weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    weatherIcon.alt = data.weather[0].description;
    
    // Set dynamic background based on weather condition
    setWeatherTheme(data.weather[0].main, data.weather[0].icon.includes('n'));
}

// Update forecast UI
function updateForecastUI(forecastData) {
    if (!forecastData || !forecastData.list) {
        console.warn('No forecast data available');
        return;
    }
    
    // Group forecast by day
    const dailyForecast = {};
    const today = new Date().toDateString();
    
    forecastData.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dateStr = date.toDateString();
        
        // Skip today's forecast
        if (dateStr === today) return;
        
        // Initialize day if it doesn't exist
        if (!dailyForecast[dateStr]) {
            dailyForecast[dateStr] = {
                date: date,
                temps: [],
                weather: {},
                count: 0
            };
        }
        
        // Add temperature to calculate average later
        dailyForecast[dateStr].temps.push(item.main.temp);
        
        // Track most frequent weather condition
        const condition = item.weather[0].main;
        dailyForecast[dateStr].weather[condition] = (dailyForecast[dateStr].weather[condition] || 0) + 1;
        dailyForecast[dateStr].count++;
    });
    
    // Get next 5 days forecast
    const forecastDays = Object.values(dailyForecast)
        .sort((a, b) => a.date - b.date)
        .slice(0, 5);
    
    // Update forecast HTML
    forecastElement.innerHTML = forecastDays.map(day => {
        const dayName = day.date.toLocaleDateString('en-US', { weekday: 'short' });
        const dateStr = day.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        // Calculate average temperature
        const avgTemp = Math.round(day.temps.reduce((a, b) => a + b, 0) / day.temps.length);
        
        // Get most frequent weather condition
        const mostFrequentWeather = Object.entries(day.weather)
            .sort((a, b) => b[1] - a[1])[0][0];
            
        // Get appropriate icon for the weather condition
        const weatherIcon = getWeatherIcon(mostFrequentWeather);
        
        return `
            <div class="forecast-card">
                <div class="forecast-day">${dayName}</div>
                <div class="forecast-date">${dateStr}</div>
                <div class="forecast-icon">
                    <i class="${weatherIcon}"></i>
                </div>
                <div class="forecast-temp">
                    <span class="temp-max">${avgTemp}°</span>
                </div>
                <div class="forecast-desc">${mostFrequentWeather}</div>
            </div>
        `;
    }).join('');
}

// Update map with location and marker
function updateMap(lat, lon, weatherData) {
    // Set map view
    map.setView([lat, lon], 10);
    
    // Clear existing markers
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    
    // Add new marker with popup
    const marker = L.marker([lat, lon]).addTo(map);
    markers.push(marker);
    
    // Add popup with weather info
    const popupContent = `
        <div class="map-popup">
            <h4>${weatherData.name}</h4>
            <p>${Math.round(weatherData.main.temp)}°C - ${weatherData.weather[0].description}</p>
            <p>Humidity: ${weatherData.main.humidity}%</p>
            <p>Wind: ${Math.round(weatherData.wind.speed * 3.6)} km/h</p>
        </div>
    `;
    
    marker.bindPopup(popupContent).openPopup();
    
    // Add weather layer if available
    if (mapType === 'satellite') {
        // Add weather overlay for satellite view
        // This is a placeholder - in a real app, you'd use a weather layer API
    }
}

// Set dynamic theme based on weather
function setWeatherTheme(weatherCondition, isNight = false) {
    const root = document.documentElement;
    let primaryColor, bgColor;
    
    switch(weatherCondition.toLowerCase()) {
        case 'clear':
            primaryColor = isNight ? '#6b8cff' : '#ff9800';
            bgColor = isNight ? '#0a1128' : '#e3f2fd';
            break;
        case 'clouds':
            primaryColor = isNight ? '#90a4ae' : '#607d8b';
            bgColor = isNight ? '#263238' : '#eceff1';
            break;
        case 'rain':
        case 'drizzle':
            primaryColor = isNight ? '#64b5f6' : '#2196f3';
            bgColor = isNight ? '#0d47a1' : '#bbdefb';
            break;
        case 'thunderstorm':
            primaryColor = '#9c27b0';
            bgColor = isNight ? '#4a148c' : '#f3e5f5';
            break;
        case 'snow':
            primaryColor = '#b3e5fc';
            bgColor = isNight ? '#0d47a1' : '#e1f5fe';
            break;
        case 'mist':
        case 'fog':
        case 'haze':
            primaryColor = '#b0bec5';
            bgColor = isNight ? '#37474f' : '#cfd8dc';
            break;
        default:
            primaryColor = '#1a73e8';
            bgColor = isNight ? '#121212' : '#f8f9fa';
    }
    
    // Update CSS variables
    root.style.setProperty('--primary-color', primaryColor);
    root.style.setProperty('--primary-light', `${primaryColor}20`); // 20% opacity
    
    // Smooth transition for background color
    document.body.style.transition = 'background-color 1s ease';
    document.body.style.backgroundColor = bgColor;
    
    // Reset transition after animation
    setTimeout(() => {
        document.body.style.transition = '';
    }, 1000);
}

// Get appropriate weather icon
function getWeatherIcon(condition) {
    const icons = {
        'clear': 'fas fa-sun',
        'clouds': 'fas fa-cloud',
        'rain': 'fas fa-cloud-rain',
        'drizzle': 'fas fa-cloud-rain',
        'thunderstorm': 'fas fa-bolt',
        'snow': 'far fa-snowflake',
        'mist': 'fas fa-smog',
        'fog': 'fas fa-smog',
        'haze': 'fas fa-smog',
        'default': 'fas fa-cloud-sun'
    };
    
    return icons[condition.toLowerCase()] || icons['default'];
}

// Save weather data to local storage
function saveWeatherData(weatherData, forecastData, lat, lon) {
    const dataToSave = {
        timestamp: Date.now(),
        location: weatherData.name,
        country: weatherData.sys.country,
        temp: Math.round(weatherData.main.temp),
        description: weatherData.weather[0].description,
        icon: weatherData.weather[0].icon,
        humidity: weatherData.main.humidity,
        wind: Math.round(weatherData.wind.speed * 3.6),
        pressure: weatherData.main.pressure,
        visibility: weatherData.visibility / 1000,
        feels_like: Math.round(weatherData.main.feels_like),
        coordinates: { lat, lon },
        forecast: forecastData
    };
    
    try {
        localStorage.setItem('lastWeatherData', JSON.stringify(dataToSave));
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        // If localStorage is full, clear old data and try again
        if (error.name === 'QuotaExceededError') {
            localStorage.clear();
            localStorage.setItem('lastWeatherData', JSON.stringify(dataToSave));
        }
    }
}

// Load weather data from local storage
function loadLastWeatherData() {
    try {
        const savedData = localStorage.getItem('lastWeatherData');
        if (!savedData) {
            // No saved data, get current location
            if (navigator.geolocation) {
                getCurrentLocation();
            }
            return false;
        }
        
        const data = JSON.parse(savedData);
        const isDataFresh = (Date.now() - data.timestamp) < 3600000; // 1 hour
        
        if (isDataFresh) {
            // Update UI with saved data
            updateCurrentWeatherUI({
                ...data,
                main: {
                    temp: data.temp,
                    humidity: data.humidity,
                    pressure: data.pressure,
                    feels_like: data.feels_like
                },
                weather: [{
                    description: data.description,
                    icon: data.icon,
                    main: data.description.split(' ')[0]
                }],
                wind: {
                    speed: data.wind / 3.6 // Convert back to m/s
                },
                visibility: data.visibility * 1000, // Convert to meters
                sys: {
                    country: data.country
                },
                name: data.location
            }, `${data.location}, ${data.country}`);
            
            // Update forecast if available
            if (data.forecast) {
                updateForecastUI(data.forecast);
            }
            
            // Update map
            updateMap(data.coordinates.lat, data.coordinates.lon, {
                name: data.location,
                main: { temp: data.temp },
                weather: [{ description: data.description }],
                wind: { speed: data.wind / 3.6 },
                sys: { country: data.country }
            });
            
            return true;
        } else if (navigator.geolocation) {
            // Data is stale, get fresh data
            getCurrentLocation();
        }
    } catch (error) {
        console.error('Error loading saved data:', error);
        if (navigator.geolocation) {
            getCurrentLocation();
        }
    }
    
    return false;
}

// Check for service worker support
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('ServiceWorker registration successful');
                // Check for updates
                registration.update();
            })
            .catch(error => {
                console.log('ServiceWorker registration failed: ', error);
            });
    });
}

// Handle offline/online status
window.addEventListener('online', () => {
    showToast('You are back online');
    if (currentLocation) {
        updateWeather(currentLocation.lat, currentLocation.lon);
    }
});

window.addEventListener('offline', () => {
    showToast('You are currently offline. Using cached data.');
});

// Initialize the app with last known location or current location
if (navigator.geolocation) {
    // Try to get a quick, cached position first
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            updateWeather(latitude, longitude);
        },
        () => {
            // If cached position fails, try high accuracy
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    updateWeather(latitude, longitude);
                },
                () => {
                    // If all else fails, use last saved data or show search
                    loadLastWeatherData();
                },
                { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
            );
        },
        { enableHighAccuracy: false, maximumAge: 600000, timeout: 5000 }
    );
} else {
    // Fallback to last saved data if geolocation is not supported
    loadLastWeatherData();
}

// Add beforeinstallprompt event listener for PWA installation
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent Chrome 67 and earlier from automatically showing the prompt
    e.preventDefault();
    // Stash the event so it can be triggered later
    deferredPrompt = e;
    
    // Show install button or custom UI
    showToast('Install WeatherPro for a better experience!', 5000);
    
    // You can also add a custom install button that triggers the prompt
    // when clicked
});
