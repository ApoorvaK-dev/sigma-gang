import { json } from '@sveltejs/kit';

/**
 * SIGMA INTELLIGENCE - BLOX FRUITS STOCK PROXY
 * GET /api/bloxfruits/stock
 * 
 * Sources: Community API (onrender) with simulated fallback.
 */
export async function GET() {
    try {
        const response = await fetch('https://blox-fruits-api.onrender.com/api/bloxfruits/stock', {
            signal: AbortSignal.timeout(5000) // 5s timeout
        });
        
        if (response.ok) {
            const data = await response.json();
            // Map external data to our UI schema if necessary
            // Typical response: { stock: [ { name, price, type, rarity, image }, ... ] }
            return json({
                lastUpdate: new Date().toISOString(),
                nextUpdate: data.nextUpdate || new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
                stock: data.stock || []
            });
        }
        
        throw new Error("External API Down");
    } catch (e) {
        console.warn("Stock Uplink Failed, using Intelligence Simulation:", e.message);
        
        // Intelligence Simulation Fallback (Last known stable stock)
        return json({
            lastUpdate: new Date().toISOString(),
            nextUpdate: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
            isSimulated: true,
            stock: [
                { name: "Leopard", price: 5000000, inStock: true, rarity: "Mythical" },
                { name: "Buddha", price: 1200000, inStock: true, rarity: "Legendary" },
                { name: "Portal", price: 1900000, inStock: true, rarity: "Legendary" },
                { name: "Ice", price: 350000, inStock: true, rarity: "Uncommon" }
            ]
        });
    }
}
