import { json } from '@sveltejs/kit';

/**
 * BATCH PROXY FOR ROBLOX PRESENCE & HEADSHOTS
 * POST /api/roblox/presence
 * Body: { ids: [1, 2, 3] }
 */
export async function POST({ request }) {
    try {
        const { ids } = await request.json();
        if (!ids || !ids.length) return json({ userPresences: [], thumbnails: [] });

        // 1. Fetch Presence
        const presenceResponse = await fetch('https://presence.roblox.com/v1/presence/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userIds: ids })
        });
        const presenceData = await presenceResponse.json();

        // 2. Fetch Thumbnails (Headshots)
        const thumbUrl = `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${ids.join(',')}&size=150x150&format=Png&isCircular=false`;
        const thumbResponse = await fetch(thumbUrl);
        const thumbData = await thumbResponse.json();

        return json({
            userPresences: presenceData.userPresences || [],
            thumbnails: thumbData.data || []
        });
    } catch (e) {
        return json({ error: e.message }, { status: 500 });
    }
}
