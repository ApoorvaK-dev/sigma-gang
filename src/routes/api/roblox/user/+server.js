import { json } from '@sveltejs/kit';

/**
 * PROXY FOR ROBLOX USER INFO & BADGES
 * GET /api/roblox/user?id=123
 */
export async function GET({ url }) {
    const userId = url.searchParams.get('id');
    if (!userId) return json({ error: 'Missing ID' }, { status: 400 });

    try {
        // 1. Fetch Basic Info
        const userRes = await fetch(`https://users.roblox.com/v1/users/${userId}`);
        const userData = await userRes.json();
        
        // 2. Fetch Thumbnail
        const thumbRes = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=150x150&format=Png&isCircular=false`);
        const thumbData = await thumbRes.json();

        // 3. Fetch Blox Fruits Specific Badges for "Lie Detection"
        // Second Sea ID: 2124525048, Third Sea ID: 2124741300
        const badgeIds = "2124525048,2124741300";
        const badgeRes = await fetch(`https://badges.roblox.com/v1/users/${userId}/badges?badgeIds=${badgeIds}`);
        const badgeData = await badgeRes.json();
        
        return json({
            ...userData,
            avatar: thumbData.data?.[0]?.imageUrl || null,
            badges: badgeData.data || []
        });
    } catch (e) {
        return json({ error: e.message }, { status: 500 });
    }
}
