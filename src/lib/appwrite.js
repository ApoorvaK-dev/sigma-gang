import { Client, Account, Databases, Storage } from "appwrite";

export const APPWRITE_ENDPOINT = import.meta.env.VITE_APPWRITE_ENDPOINT;
export const APPWRITE_PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID;

const client = new Client()
    .setEndpoint(APPWRITE_ENDPOINT)
    .setProject(APPWRITE_PROJECT_ID);

const account = new Account(client);
const databases = new Databases(client);
const storage = new Storage(client);

async function ensureSession() {
    try {
        await account.get();
    } catch (err) {
        try {
            await account.createAnonymousSession();
        } catch (sessionErr) {
            console.warn("Appwrite Session Failed:", sessionErr.message);
        }
    }
}

if (typeof window !== 'undefined') {
    ensureSession();
}

export { client, account, databases, storage, ensureSession };
