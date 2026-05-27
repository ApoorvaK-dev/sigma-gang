import { json } from '@sveltejs/kit';

/**
 * SIGMA INTELLIGENCE - BLOX FRUITS CHARACTER AGGREGATOR
 * GET /api/bloxfruits/player?id=123
 * 
 * Aggregates Roblox platform data into a unified Blox Fruits profile.
 */
export async function GET({ url }) {
    const userId = url.searchParams.get('id');
    if (!userId) return json({ error: 'Missing Identity ID' }, { status: 400 });

    try {
        // 1. Fetch Badges for Level Calculation
        // Second Sea: 2124525048, Third Sea: 2124741300
        const badgeIds = "2124525048,2124741300";
        const badgeRes = await fetch(`https://badges.roblox.com/v1/users/${userId}/badges?badgeIds=${badgeIds}`);
        const badgeData = await badgeRes.json();
        const badges = badgeData.data || [];

        // 2. Fetch Character Appearance (For Showcase Visuals)
        const thumbRes = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=150x150&format=Png&isCircular=false`);
        const thumbData = await thumbRes.json();

        // 3. Logic: Calculate Verified Stats
        const hasThirdSea = badges.some(b => b.id === 2124741300);
        const hasSecondSea = badges.some(b => b.id === 2124525048);

        let verifiedLevelRange = "0 - 699";
        let minLevel = 0;
        let seaTier = 1;

        if (hasThirdSea) {
            verifiedLevelRange = "1500 - 2800";
            minLevel = 1500;
            seaTier = 3;
        } else if (hasSecondSea) {
            verifiedLevelRange = "700 - 1499";
            minLevel = 700;
            seaTier = 2;
        }

        return json({
            userId,
            seaTier,
            minLevel,
            verifiedLevelRange,
            badges: badges.map(b => ({ id: b.id, name: b.name })),
            headshot: thumbData.data?.[0]?.imageUrl || null,
            lastScan: new Date().toISOString(),
            status: "Success - Sigma Intelligence Uplink Active"
        });
    } catch (e) {
        return json({ error: "Intelligence Uplink Failure", message: e.message }, { status: 500 });
    }
}
