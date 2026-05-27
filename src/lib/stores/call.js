import { writable } from 'svelte/store';

/**
 * State: null | { id, type, callerId, receiverId, status, callerName, isIncoming }
 */
export const callStore = writable(null);

export function setCall(data) {
    callStore.set(data);
}

export function endCallStore() {
    callStore.set(null);
}
