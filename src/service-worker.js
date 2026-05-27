import { build, files, version } from '$service-worker';
import { initializeApp } from "firebase/app";
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";

const CACHE = `sigma-cache-${version}`;
const ASSETS = [...build, ...files, '/'];

// Firebase config should match the one in auth.js
const firebaseConfig = {
  apiKey: "AIzaSyCUW7hUkNiBJ3Kza7xwKaU5bUngch5Qv8M",
  authDomain: "the-sigma-gang.firebaseapp.com",
  projectId: "the-sigma-gang",
  storageBucket: "the-sigma-gang.firebasestorage.app",
  messagingSenderId: "584567816066",
  appId: "1:584567816066:web:3081905e1011ef0f60199b"
};

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

onBackgroundMessage(messaging, (payload) => {
  console.log('[service-worker.js] Received background message ', payload);
  const notificationTitle = payload.notification?.title || "New Message";
  const notificationOptions = {
    body: payload.notification?.body || "You have a new transmission.",
    icon: '/icons/icon-192x192.png',
    badge: '/favicon.png',
    data: payload.data
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('install', (event) => {
	async function addFilesToCache() {
		const cache = await caches.open(CACHE);
		await cache.addAll(ASSETS);
	}
	event.waitUntil(addFilesToCache());
    self.skipWaiting(); // WhatsApp style: update immediately
});

self.addEventListener('activate', (event) => {
	async function deleteOldCaches() {
		for (const key of await caches.keys()) {
			if (key !== CACHE) await caches.delete(key);
		}
	}
	event.waitUntil(deleteOldCaches());
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
	if (event.request.method !== 'GET') return;

	const url = new URL(event.request.url);

	// Bypass cache for Gun.js signaling, dev environments, or Auth providers
	const isLocal = 
		url.hostname === 'localhost' || 
		url.hostname === '127.0.0.1' || 
		url.hostname.startsWith('192.168.') || 
		url.hostname.startsWith('10.') || 
		url.hostname.startsWith('172.');

	if (
		url.pathname.startsWith('/gun') || 
		isLocal ||
		url.protocol === 'chrome-extension:' ||
		url.pathname.startsWith('/api') ||
		url.hostname.includes('google.com') ||
		url.hostname.includes('googleapis.com') ||
		url.hostname.includes('firebaseapp.com') ||
		url.hostname.includes('firebase.google.com')
	) {
		return;
	}


	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			
			// Try cache first for assets
			if (ASSETS.includes(url.pathname) || ASSETS.includes(url.href)) {
				const cachedResponse = await cache.match(event.request);
				if (cachedResponse) return cachedResponse;
			}

			// Network first, then fallback to cache
			try {
				const response = await fetch(event.request);
				
				if (response.status === 200) {
					cache.put(event.request, response.clone());
				}
				
				return response;
			} catch (err) {
				const cachedResponse = await cache.match(event.request);
				if (cachedResponse) return cachedResponse;

				// For navigation requests, return the index page as a fallback
				if (event.request.mode === 'navigate') {
					return cache.match('/');
				}

				return Response.error();
			}
		})()
	);
});
