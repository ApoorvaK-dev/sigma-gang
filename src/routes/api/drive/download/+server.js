import { error } from '@sveltejs/kit';

export async function GET() {
    throw error(410, "Puter Migration Active: Use puter.fs directly.");
}
