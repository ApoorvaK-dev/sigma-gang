/**
 * THE SIGMA GANG - Zero-Knowledge Cryptography Utility
 * Handles AES-GCM client-side encryption/decryption.
 */

const ALGO = 'AES-GCM';

/**
 * Generates a new AES-GCM symmetric key.
 */
export async function generateKey() {
    const key = await crypto.subtle.generateKey(
        { name: ALGO, length: 256 },
        true,
        ['encrypt', 'decrypt']
    );
    const exported = await crypto.subtle.exportKey('raw', key);
    return {
        key,
        base64: btoa(String.fromCharCode(...new Uint8Array(exported)))
    };
}

/**
 * Imports a base64 key string into a CryptoKey.
 */
export async function importKey(base64Key) {
    const raw = Uint8Array.from(atob(base64Key), c => c.charCodeAt(0));
    return await crypto.subtle.importKey(
        'raw',
        raw,
        { name: ALGO },
        true,
        ['encrypt', 'decrypt']
    );
}

/**
 * Encrypts a payload (Text or Blob).
 */
export async function encryptPayload(payload, cryptoKey) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    let data;
    
    if (typeof payload === 'string') {
        data = new TextEncoder().encode(payload);
    } else {
        data = await payload.arrayBuffer();
    }

    const encrypted = await crypto.subtle.encrypt(
        { name: ALGO, iv },
        cryptoKey,
        data
    );

    return {
        encryptedBlob: new Blob([encrypted]),
        iv: btoa(String.fromCharCode(...iv))
    };
}

/**
 * Decrypts an encrypted Blob.
 */
export async function decryptPayload(encryptedBlob, base64Key, base64Iv) {
    const cryptoKey = await importKey(base64Key);
    const iv = Uint8Array.from(atob(base64Iv), c => c.charCodeAt(0));
    const encryptedData = await encryptedBlob.arrayBuffer();

    const decrypted = await crypto.subtle.decrypt(
        { name: ALGO, iv },
        cryptoKey,
        encryptedData
    );

    return decrypted;
}
