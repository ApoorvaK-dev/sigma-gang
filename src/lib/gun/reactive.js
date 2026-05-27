import { writable } from 'svelte/store';
import { db } from './store';

/**
 * Creates a Svelte store that syncs with a Gun.js node.
 * @param {string} path - The dot-separated path to the Gun node (e.g., 'users.123.balance')
 * @param {any} initialValue - Initial value for the store
 */
export function gunStore(path, initialValue = null) {
    const { subscribe, set } = writable(initialValue);
    
    let node = db;
    path.split('.').forEach(part => {
        node = node.get(part);
    });

    node.on((data) => {
        set(data);
    });

    return {
        subscribe,
        update: (val) => node.put(val)
    };
}
