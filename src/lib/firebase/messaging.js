import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { app } from "./auth";
import { db } from "./auth";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";

const messaging = typeof window !== 'undefined' ? getMessaging(app) : null;

export async function requestNotificationPermission(userId) {
    if (!messaging) return;

    try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            // Get service worker registration to ensure we use the right one
            const registration = await navigator.serviceWorker.ready;
            
            const token = await getToken(messaging, {
                serviceWorkerRegistration: registration,
                vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY
            });
            
            if (token) {
                console.log("FCM Token:", token);
                const userRef = doc(db, 'users', userId);
                await updateDoc(userRef, {
                    fcmTokens: arrayUnion(token)
                });
            }
        }
    } catch (err) {
        console.error("FCM Token failed:", err);
    }
}

export function onForegroundMessage(callback) {
    if (!messaging) return;
    return onMessage(messaging, (payload) => {
        console.log("Foreground Message:", payload);
        callback(payload);
    });
}
