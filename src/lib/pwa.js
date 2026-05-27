import { writable } from 'svelte/store';

// Set this to true to globally require PWA mode for access
export const REQUIRE_PWA = true;

export const deferredPrompt = writable(null);
export const isInstalled = writable(false);
export const swRegistration = writable(null);
export const updateAvailable = writable(false);

export function initPwa() {
	if (typeof window === 'undefined' || typeof navigator === 'undefined') return;

	// Register Service Worker
	if ('serviceWorker' in navigator) {
		const swPath = '/service-worker.js';
		
		navigator.serviceWorker.register(swPath, { type: 'module' })
			.then(reg => {
				console.log('SW registered:', reg);
				swRegistration.set(reg);

				reg.addEventListener('updatefound', () => {
					const newWorker = reg.installing;
					newWorker.addEventListener('statechange', () => {
						if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
							updateAvailable.set(true);
						}
					});
				});
			})
			.catch(err => {
				if (window.location.hostname !== 'localhost') {
					console.error('SW registration failed:', err);
				}
			});
	}

	// Handle Install Prompt
	window.addEventListener('beforeinstallprompt', (e) => {
		console.log('beforeinstallprompt fired');
		e.preventDefault();
		deferredPrompt.set(e);
	});

	window.addEventListener('appinstalled', () => {
		console.log('App installed successfully');
		isInstalled.set(true);
		deferredPrompt.set(null);
	});

	// Check if already installed
	const checkInstallation = () => {
		const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
		isInstalled.set(!!isStandalone);
	};

	checkInstallation();
	window.matchMedia('(display-mode: standalone)').addListener(checkInstallation);
}

export function updateBadge(count) {
	if (typeof navigator !== 'undefined' && 'setAppBadge' in navigator) {
		if (count > 0) {
			navigator.setAppBadge(count).catch(() => {});
		} else {
			navigator.clearAppBadge().catch(() => {});
		}
	}
}
