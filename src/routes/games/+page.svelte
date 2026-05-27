<script>
    import { onMount, onDestroy } from 'svelte';
    import { userStore, db } from '$lib/firebase/auth';
    import { collection, query, onSnapshot, orderBy, setDoc, doc, deleteDoc, updateDoc, serverTimestamp, limit, getDoc } from 'firebase/firestore';
    import { Gamepad2, Users, Plus, ExternalLink, Trash2, Zap, Trophy, Phone, Swords, Activity, Anchor, RefreshCw, ShieldAlert } from 'lucide-svelte';
    import { fade, slide } from 'svelte/transition';
    import { setCall } from '$lib/stores/call';

    export let params = {};

    let activeTab = 'lobby'; // 'lobby', 'bloxfruits'
    
    // Lobby State
    let sessions = [];
    let gangPresence = []; // Combined Sigma + Roblox status
    let gameName = "";
    let robloxLink = "";
    let unsubscribeSessions;
    let unsubscribeUsers;
    let presenceInterval;

    // Blox Fruits State
    let bfLeaderboard = [];
    let bfStock = [];
    let stockLoading = true;
    let nextStockUpdate = "";
    let myBounty = 0;
    let myFaction = 'pirate';
    let myLevel = 0;
    let myFruit = "";
    let mySword = "";

    // Showcase State
    let showcaseLoading = false;

    const FAVORITE_GAMES = [
        { name: 'Blox Fruits', link: 'roblox://placeId=2753915549', color: 'bg-blue-600' },
        { name: 'DOORS', link: 'roblox://placeId=6516141723', color: 'bg-amber-900' },
        { name: '99 Nights', link: 'roblox://placeId=15437812166', color: 'bg-purple-900' }, 
        { name: 'Together', link: 'roblox://placeId=14227397260', color: 'bg-pink-600' }
    ];

    onMount(() => {
        // Stream Active Sessions
        const q = query(collection(db, 'game_sessions'), orderBy('timestamp', 'desc'));
        unsubscribeSessions = onSnapshot(q, (snap) => {
            sessions = snap.docs.map(d => ({ id: d.id, ...d.data() })) || [];
        });

        // Stream User Data
        const uq = query(collection(db, 'users'), orderBy('bounty', 'desc'), limit(50));
        unsubscribeUsers = onSnapshot(uq, (snap) => {
            const users = [];
            const leaderboard = [];
            snap.docs.forEach(d => {
                const data = d.data();
                users.push({ id: d.id, ...data });
                if (data.bounty) leaderboard.push({ id: d.id, ...data });
                if (d.id === $userStore?.uid) {
                    myLevel = data.bf_level || 0;
                    myFruit = data.bf_fruit || "";
                    mySword = data.bf_sword || "";
                    myBounty = data.bounty || 0;
                    myFaction = data.faction || 'pirate';
                }
            });
            gangPresence = users || [];
            bfLeaderboard = leaderboard || [];
            
            // Initial presence check
            syncRobloxPresence(users);
        });

        // Background Presence Loop (Every 30s)
        presenceInterval = setInterval(() => syncRobloxPresence(gangPresence), 30000);

        fetchBloxFruitsStock();
        updatePresence('Browsing Hub');
    });

    async function syncRobloxPresence(users) {
        if (!users || !Array.isArray(users)) return;
        const linkedUsers = users.filter(u => u.robloxId);
        if (!linkedUsers.length) return;

        try {
            const res = await fetch('/api/roblox/presence', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: linkedUsers.map(u => parseInt(u.robloxId)) })
            });
            const data = await res.json();
            
            // Map Roblox presence and thumbnails back to our users
            gangPresence = (gangPresence || []).map(u => {
                const rPresence = data.userPresences?.find(rp => rp.userId === parseInt(u.robloxId));
                const rThumb = data.thumbnails?.find(rt => rt.targetId === parseInt(u.robloxId));
                
                let updatedUser = { ...u };
                if (rPresence) {
                    let status = "Online";
                    if (rPresence.userPresenceType === 2) status = `Playing: ${rPresence.lastLocation || 'Roblox'}`;
                    if (rPresence.userPresenceType === 3) status = "In Studio";
                    if (rPresence.userPresenceType === 0) status = "Offline";
                    updatedUser = { ...updatedUser, robloxStatus: status, robloxRaw: rPresence };
                }
                if (rThumb) {
                    updatedUser = { ...updatedUser, robloxHeadshot: rThumb.imageUrl };
                }
                return updatedUser;
            });
        } catch (e) { console.warn("Roblox Sync Failed"); }
    }

    async function updatePresence(activityText) {
        if (!$userStore) return;
        try {
            await updateDoc(doc(db, 'users', $userStore.uid), { activity: activityText });
        } catch (e) { console.warn("Presence update failed"); }
    }

    async function handleHostSession() {
        if (!gameName || !robloxLink) {
            alert("Protocol Error: Identity and Link Required.");
            return;
        }

        const sessionId = `${$userStore.uid}_${Date.now()}`;
        try {
            await setDoc(doc(db, 'game_sessions', sessionId), {
                gameName,
                robloxLink,
                hostName: $userStore.displayName || 'Anonymous Node',
                hostUid: $userStore.uid,
                timestamp: serverTimestamp(),
                players: 1
            });
            updatePresence(`Playing ${gameName}`);
            gameName = "";
            robloxLink = "";
        } catch (e) { alert("Uplink Failed: " + e.message); }
    }

    async function handleEndSession(id) {
        if (!confirm("🚨 TERMINATE GAME NODE?")) return;
        await deleteDoc(doc(db, 'game_sessions', id));
        updatePresence('Browsing Hub');
    }

    function handleJoin(link, game) {
        updatePresence(`Playing ${game}`);
        window.open(link, '_blank');
    }

    function quickFill(game) {
        gameName = game.name;
        robloxLink = game.link;
    }

    function initiateVoiceCollab(hostUid, hostName) {
        setCall({
            type: 'voice',
            callerId: $userStore.uid,
            callerName: $userStore.displayName || 'Sigma Node',
            receiverId: hostUid,
            isIncoming: false,
            status: 'initiating'
        });
    }

    async function updateMyBounty(amount) {
        myBounty += amount;
        if (myBounty < 0) myBounty = 0;
        await updateDoc(doc(db, 'users', $userStore.uid), { bounty: myBounty, faction: myFaction });
    }

    async function fetchBloxFruitsStock() {
        stockLoading = true;
        try {
            const res = await fetch('/api/bloxfruits/stock');
            const data = await res.json();
            bfStock = data.stock || [];
            if (data.nextUpdate) {
                nextStockUpdate = new Date(data.nextUpdate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            }
        } catch (e) { console.error("Stock Uplink Failed"); }
        stockLoading = false;
    }

    async function updateCharacterShowcase() {
        if (!$userStore) return;
        try {
            await updateDoc(doc(db, 'users', $userStore.uid), {
                bf_level: myLevel,
                bf_fruit: myFruit,
                bf_sword: mySword,
                faction: myFaction,
                bounty: myBounty,
                bf_verified: false 
            });
            alert("Local Data Saved. Initiating API Intelligence Sync...");
            
            const userSnap = await getDoc(doc(db, 'users', $userStore.uid));
            if (userSnap.exists() && userSnap.data().robloxId) {
                syncWithBloxFruitsAPI($userStore.uid, userSnap.data().robloxId);
            }
        } catch (e) { alert("Sync Failed"); }
    }

    async function syncWithBloxFruitsAPI(uid, robloxId) {
        try {
            const res = await fetch(`/api/bloxfruits/player?id=${robloxId}`);
            const apiData = await res.json();
            
            if (apiData.error) throw new Error(apiData.error);

            let authStatus = 'api_verified';
            if (myLevel > 2800) authStatus = 'fake';
            if (apiData.seaTier === 1 && myLevel >= 700) authStatus = 'api_mismatch';
            if (apiData.seaTier === 2 && myLevel >= 1500) authStatus = 'api_mismatch';

            await updateDoc(doc(db, 'users', uid), {
                bf_auth_status: authStatus,
                bf_sea_tier: apiData.seaTier,
                bf_api_headshot: apiData.headshot,
                bf_last_api_sync: serverTimestamp()
            });
        } catch (e) { console.warn("API Sync Failed:", e.message); }
    }

    async function toggleSigmaSeal(uid, currentStatus) {
        if (!isSigma) return;
        await updateDoc(doc(db, 'users', uid), {
            bf_verified: !currentStatus
        });
    }

    // Showcase data with API verification tags
    $: showcaseData = (gangPresence || [])
        .filter(u => u.bf_level || u.bf_fruit)
        .map(u => ({
            uid: u.id,
            username: u.username,
            level: u.bf_level || 0,
            fruit: u.bf_fruit || "Combat",
            sword: u.bf_sword || "None",
            isVerified: u.bf_verified || false,
            authStatus: u.bf_auth_status || 'unknown',
            seaTier: u.bf_sea_tier || 1,
            apiHeadshot: u.bf_api_headshot
        })) || [];

    // Check if current user is 'sigma' for verification power
    let isSigma = false;
    $: if ($userStore && gangPresence.length) {
        const me = gangPresence.find(u => u.id === $userStore.uid);
        if (me?.username === 'sigma') isSigma = true;
    }

    onDestroy(() => {
        if (unsubscribeSessions) unsubscribeSessions();
        if (unsubscribeUsers) unsubscribeUsers();
        if (presenceInterval) clearInterval(presenceInterval);
        updatePresence('Offline');
    });
</script>

<div class="h-full flex flex-col space-y-6 overflow-hidden">
    <!-- HEADER -->
    <header class="flex justify-between items-center p-4 bg-black text-white rounded-xl shadow-[4px_4px_0px_0px_rgba(211,54,130,1)] flex-shrink-0">
        <div class="flex items-center gap-3">
            <Gamepad2 class="text-[#d33682]" />
            <h1 class="text-2xl font-black uppercase italic tracking-tighter hidden md:block">Roblox Collab Hub</h1>
        </div>
        <div class="flex items-center gap-2">
            <button on:click={() => activeTab = 'lobby'} class="px-4 py-2 text-xs font-black uppercase tracking-widest border-2 {activeTab === 'lobby' ? 'bg-[#d33682] border-[#d33682]' : 'border-white/20 hover:border-white'} transition-all">Lobby</button>
            <button on:click={() => activeTab = 'bloxfruits'} class="px-4 py-2 text-xs font-black uppercase tracking-widest border-2 {activeTab === 'bloxfruits' ? 'bg-blue-600 border-blue-600' : 'border-white/20 hover:border-white'} transition-all flex items-center gap-2"><Anchor size={14} /> Intel</button>
        </div>
    </header>

    <div class="flex-1 overflow-hidden flex flex-col">
        {#if activeTab === 'lobby'}
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full overflow-hidden" in:fade>
                
                <!-- PRESENCE PANEL (Left) -->
                <div class="lg:col-span-3 h-full flex flex-col overflow-hidden px-1">
                    <div class="p-4 border-2 border-black bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex-1 overflow-hidden flex flex-col">
                        <h2 class="text-[10px] font-black uppercase italic flex items-center gap-2 mb-4 border-b-2 border-dashed border-black pb-2 shrink-0"><Activity size={14} /> Gang Real-Time</h2>
                        <div class="space-y-4 overflow-y-auto no-scrollbar pb-4 flex-1">
                            {#each (gangPresence || []).filter(u => u.activity !== 'Offline') as user}
                                <div class="flex items-start gap-3 group">
                                    <div class="relative shrink-0">
                                        <div class="w-10 h-10 rounded-full border-2 border-black overflow-hidden bg-gray-100 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:shadow-none transition-all">
                                            <img src={user.robloxHeadshot || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${user.id}`} alt="Avatar" class="w-full h-full {user.robloxHeadshot ? '' : 'grayscale'}" />
                                        </div>
                                        <div class="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-500 border-2 border-black rounded-full shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"></div>
                                    </div>
                                    <div class="min-w-0">
                                        <p class="text-[11px] font-black uppercase truncate leading-none mb-1">{user.username}</p>
                                        <p class="text-[9px] font-bold text-[#d33682] uppercase leading-none opacity-80">{user.activity}</p>
                                        {#if user.robloxStatus}
                                            <div class="mt-1.5 flex items-center gap-1">
                                                <div class="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                                                <p class="text-[8px] font-black text-blue-600 uppercase tracking-tighter truncate leading-tight">{user.robloxStatus}</p>
                                            </div>
                                        {/if}
                                    </div>
                                </div>
                            {:else}
                                <p class="text-[10px] uppercase font-bold opacity-30 text-center py-4">Silence in the Hub</p>
                            {/each}
                        </div>
                    </div>
                </div>

                <!-- MAIN HUB (Middle) -->
                <div class="lg:col-span-5 flex flex-col space-y-4 overflow-hidden">
                    <div class="flex items-center gap-2 px-2 shrink-0">
                        <Users size={18} class="opacity-40" />
                        <h2 class="text-xs font-black uppercase tracking-[0.4em] opacity-40">Active Nodes</h2>
                    </div>

                    <div class="flex-1 overflow-y-auto no-scrollbar space-y-4 pb-10 px-2">
                        {#each (sessions || []) as session (session.id)}
                            <div class="p-5 bg-white border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col gap-4 group" in:slide>
                                <div class="flex items-center gap-4">
                                    <div class="w-12 h-12 bg-gray-100 border-2 border-black rounded-lg flex items-center justify-center shrink-0">
                                        <Trophy size={24} class="opacity-20" />
                                    </div>
                                    <div class="flex-1 min-w-0">
                                        <h3 class="text-xl font-black uppercase italic truncate">{session.gameName}</h3>
                                        <p class="text-[9px] font-bold uppercase opacity-50"><Zap size={8} class="inline text-yellow-500 mr-1" /> Host: {session.hostName}</p>
                                    </div>
                                    {#if session.hostUid === $userStore?.uid}
                                        <button on:click={() => handleEndSession(session.id)} class="p-2 border-2 border-black text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
                                    {/if}
                                </div>
                                
                                <div class="flex gap-2">
                                    {#if session.hostUid !== $userStore?.uid}
                                        <button 
                                            on:click={() => initiateVoiceCollab(session.hostUid, session.hostName)}
                                            class="flex-1 py-3 bg-green-500 text-black border-2 border-black font-black uppercase text-[10px] flex justify-center items-center gap-2 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-0.5 active:translate-y-0.5"
                                        >
                                            <Phone size={14} /> VOICE_LINK
                                        </button>
                                    {/if}
                                    <button 
                                        on:click={() => handleJoin(session.robloxLink, session.gameName)}
                                        class="flex-1 py-3 bg-black text-white font-black uppercase text-[10px] flex justify-center items-center gap-2 shadow-[3px_3px_0px_0px_rgba(211,54,130,1)] active:shadow-none active:translate-x-0.5 active:translate-y-0.5"
                                    >
                                        <ExternalLink size={14} /> JOIN_GAME
                                    </button>
                                </div>
                            </div>
                        {:else}
                            <div class="h-64 flex flex-col items-center justify-center opacity-10 space-y-4">
                                <Gamepad2 size={80} />
                                <p class="text-xs font-black uppercase tracking-[0.5em]">Lobby Inactive</p>
                            </div>
                        {/each}
                    </div>
                </div>

                <!-- HOSTING PANEL (Right) -->
                <div class="lg:col-span-4 h-full overflow-y-auto no-scrollbar pb-10 shrink-0 px-1">
                    <div class="p-6 bg-white border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-4">
                        <h2 class="text-xl font-black uppercase italic text-[#d33682]">Initialize Node</h2>
                        
                        <div class="grid grid-cols-2 gap-2">
                            {#each (FAVORITE_GAMES || []) as game}
                                <button on:click={() => quickFill(game)} class="p-2 {game.color} text-white text-[9px] font-black uppercase border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-0.5 active:translate-y-0.5 truncate">{game.name}</button>
                            {/each}
                        </div>

                        <div class="space-y-4 pt-4 border-t-2 border-dashed border-black/20">
                            <input bind:value={gameName} placeholder="Identity..." class="w-full bg-gray-50 border-2 border-black p-3 text-xs font-black uppercase outline-none" />
                            <input bind:value={robloxLink} placeholder="roblox://placeId=..." class="w-full bg-gray-50 border-2 border-black p-3 text-xs outline-none" />
                            <button on:click={handleHostSession} class="w-full py-4 bg-black text-white font-black uppercase tracking-widest hover:bg-[#d33682] transition-all shadow-[4px_4px_0px_0px_rgba(211,54,130,1)]">UPLINK</button>
                        </div>
                    </div>
                </div>

            </div>
        {:else}
            <!-- BLOX FRUITS INTEL HUB -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full overflow-y-auto no-scrollbar pb-10 px-2 flex-1" in:fade>
                
                <!-- Stock Market -->
                <div class="lg:col-span-8 space-y-4">
                    <div class="flex justify-between items-center bg-blue-900 text-white p-4 border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                        <div class="flex items-center gap-3">
                            <Anchor size={24} class="animate-pulse" />
                            <h2 class="text-2xl font-black uppercase italic">Live Dealer Stock</h2>
                            {#if nextStockUpdate}
                                <span class="text-[8px] bg-black/20 px-2 py-0.5 rounded border border-white/20 font-black">REFRESH: {nextStockUpdate}</span>
                            {/if}
                        </div>
                        <button on:click={fetchBloxFruitsStock} class="p-2 bg-black text-white border-2 border-white"><RefreshCw size={16} class={stockLoading ? 'animate-spin' : ''} /></button>
                    </div>

                    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {#if stockLoading}
                            {#each Array(4) as _}
                                <div class="h-32 bg-gray-200 border-4 border-black animate-pulse shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"></div>
                            {/each}
                        {:else}
                            {#each (bfStock || []) as fruit}
                                <div class="bg-white border-4 border-black p-4 text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden group">
                                    <div class="absolute top-0 right-0 w-8 h-8 bg-green-500 rounded-bl-full z-0"></div>
                                    <div class="text-4xl mb-2 relative z-10">🔮</div>
                                    <h3 class="text-lg font-black uppercase tracking-tighter relative z-10">{fruit.name}</h3>
                                    <p class="text-[10px] font-bold opacity-50 relative z-10">STOCK: 100%</p>
                                    <p class="text-xs font-black text-blue-600 mt-2 relative z-10">${fruit.price.toLocaleString()}</p>
                                </div>
                            {/each}
                        {/if}
                    </div>

                    <!-- Showcase Fetch Display -->
                    <div class="mt-8 space-y-4">
                        <div class="flex items-center gap-3 bg-purple-900 text-white p-4 border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                            <Activity size={24} />
                            <h2 class="text-2xl font-black uppercase italic">Gang Showcase Fetch</h2>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {#each (showcaseData || []) as item}
                                <div class="p-4 bg-white border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center gap-4 relative overflow-hidden group">
                                    {#if item.isVerified}
                                        <div class="absolute -top-1 -right-1 bg-green-500 text-white p-1 border-2 border-black rotate-12 z-20" title="SIGMA SEAL VERIFIED">
                                            <Zap size={10} fill="white" />
                                        </div>
                                    {/if}

                                    <div class="w-12 h-12 bg-purple-100 rounded-full border-2 border-black flex items-center justify-center font-black shrink-0">Σ</div>
                                    <div class="flex-1 min-w-0">
                                        <div class="flex items-center gap-2">
                                            <p class="text-xs font-black uppercase truncate">{item.username}</p>
                                            {#if item.authStatus === 'api_verified'}
                                                <span class="text-[7px] bg-blue-600 text-white px-1 border border-black font-black" title="API Confirmed Progress">API_VERIFIED</span>
                                            {:else if item.authStatus === 'api_mismatch'}
                                                <span class="text-[7px] bg-orange-500 text-black px-1 border border-black font-black" title="Stats exceed API Sea Progress">API_MISMATCH</span>
                                            {:else if item.authStatus === 'fake'}
                                                <span class="text-[7px] bg-red-600 text-white px-1 border border-black font-black animate-pulse">FAKE_NODE</span>
                                            {/if}
                                            <span class="text-[7px] bg-black text-white px-1 border border-white/20 font-black">SEA_{item.seaTier}</span>
                                        </div>
                                        <div class="flex flex-wrap gap-1 mt-1">
                                            <span class="text-[8px] font-bold bg-gray-100 px-1 border border-black uppercase">LVL {item.level}</span>
                                            <span class="text-[8px] font-bold bg-blue-100 px-1 border border-black uppercase">{item.fruit}</span>
                                            <span class="text-[8px] font-bold bg-red-100 px-1 border border-black uppercase">{item.sword}</span>
                                        </div>
                                    </div>
                                    
                                    {#if isSigma}
                                        <button 
                                            on:click={() => toggleSigmaSeal(item.uid, item.isVerified)}
                                            class="p-2 border-2 border-black {item.isVerified ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'} opacity-0 group-hover:opacity-100 transition-all active:scale-90"
                                            title="Toggle Sigma Seal"
                                        >
                                            <ShieldAlert size={14} />
                                        </button>
                                    {/if}
                                </div>
                            {:else}
                                <p class="col-span-full text-center opacity-30 uppercase text-[10px] font-black py-4">No showcases synced</p>
                            {/each}
                        </div>
                    </div>
                </div>

                <!-- Bounty Leaderboard -->
                <div class="lg:col-span-4 space-y-4">
                    <div class="p-4 bg-red-900 text-white border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                        <div class="flex items-center gap-3 mb-6">
                            <Swords size={24} />
                            <h2 class="text-xl font-black uppercase italic">Gang Bounties</h2>
                        </div>

                        <div class="p-3 bg-black/30 border-2 border-white/20 mb-6 space-y-3">
                            <p class="text-[10px] font-black uppercase tracking-widest text-[#d33682]">Character Showcase Terminal</p>
                            <div class="grid grid-cols-2 gap-2">
                                <input type="number" bind:value={myLevel} placeholder="Level" class="bg-black text-white text-[10px] p-2 border border-white/20 outline-none" />
                                <input type="text" bind:value={myFruit} placeholder="Current Fruit" class="bg-black text-white text-[10px] p-2 border border-white/20 outline-none" />
                                <input type="text" bind:value={mySword} placeholder="Primary Sword" class="bg-black text-white text-[10px] p-2 border border-white/20 outline-none" />
                                <select bind:value={myFaction} class="bg-black text-white text-[10px] p-2 border border-white/20 outline-none font-black uppercase">
                                    <option value="pirate">🏴‍☠️ Pirate</option>
                                    <option value="marine">⚓ Marine</option>
                                </select>
                            </div>
                            <button on:click={updateCharacterShowcase} class="w-full bg-[#d33682] text-white text-[10px] font-black p-2 border-2 border-white hover:bg-white hover:text-black transition-all">SYNC_SHOWCASE</button>
                        </div>

                        <div class="space-y-2">
                            {#each (bfLeaderboard || []) as player, i}
                                <div class="flex items-center gap-3 p-3 bg-white/10 border-2 border-white/10">
                                    <span class="text-lg font-black opacity-30 w-5">#{i+1}</span>
                                    <div class="flex-1 min-w-0">
                                        <p class="text-xs font-black uppercase truncate">{player.faction === 'marine' ? '⚓' : '🏴‍☠️'} {player.username}</p>
                                        <p class="text-[9px] font-bold text-yellow-400">Bounty: {(player.bounty || 0).toLocaleString()}</p>
                                    </div>
                                </div>
                            {/each}
                        </div>
                    </div>
                </div>

            </div>
        {/if}
    </div>
</div>

<style>
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
