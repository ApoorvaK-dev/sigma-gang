import { writable, derived } from 'svelte/store';
import { browser } from '$app/environment';

// Persistent store for pause state
const initialPauseState = browser ? (localStorage.getItem('sigma_notifications_paused') === 'true') : false;

export const notificationsPaused = writable(initialPauseState);

if (browser) {
    notificationsPaused.subscribe(value => {
        localStorage.setItem('sigma_notifications_paused', value);
    });
}

export const unreadCounts = writable({}); // { chatId: count }

export const totalUnread = derived(unreadCounts, ($counts) => {
    return Object.values($counts).reduce((acc, count) => acc + count, 0);
});

export const lastSeenTimestamps = writable({}); // { chatId: timestamp }

export function markAsRead(chatId) {
    unreadCounts.update(counts => {
        const newCounts = { ...counts };
        delete newCounts[chatId];
        return newCounts;
    });
    lastSeenTimestamps.update(ts => ({ ...ts, [chatId]: Date.now() }));
}

export function toggleNotifications() {
    notificationsPaused.update(v => !v);
}
