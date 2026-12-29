const CACHE_NAME = 'zapalky-v1';
const ASSETS = [
  './',

  './css/image_buttons.css',
  './css/print.css',
  './css/recordings.css',
  './css/style_level.css',
  './css/style_menu.css',
  './css/style_number_level.css',
  './css/style_start.css',

  './data/levels.json',

  // './docs/Zapalkove_hlavolamy.pdf',

  './fonts/Fredoka.ttf',

  // images
  './images/arab_numbers.png',
  './images/close.png',
  './images/favicon.png',
  './images/hint.png',
  './images/home.png',
  './images/check.png',
  './images/instructions.png',
  './images/key.png',
  './images/logic.svg',
  './images/next.png',
  './images/pause.png',
  './images/play.png',
  './images/print.png',
  './images/reset.png',
  './images/rim_numbers.png',
  './images/sensors.png',
  './images/sspicka.png',
  './images/star.png',
  './images/stop.png',
  './images/video_storage.png',
  './images/video.png',
  // images

  './js/recorder.js',
  './js/script.js',

  './pages/level.html',
  './pages/menu.html',

  './index.html',
  './manifest.json',

];

// On install: opens the cache and saves all app files for offline use
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

// On each request: returns the cached file if there is one, otherwise loads it from the network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});