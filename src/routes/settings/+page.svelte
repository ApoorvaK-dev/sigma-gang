<script>
	export let params = {};
	import { onMount, onDestroy } from 'svelte';
    import Skeleton from '$lib/components/Skeleton.svelte';
	import { userStore, logout, db } from '$lib/firebase/auth';
	import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
	import { goto } from '$app/navigation';
	import { Shield, HardDrive, CheckCircle2, RefreshCw, Zap, Trash2 } from 'lucide-svelte';

	let isSigmaMaster = false;
    let robloxIdInput = "";
    let robloxData = null;
    let linkingLoading = false;
    let unsubscribeUser;

	$: if ($userStore && !unsubscribeUser) {
		const userRef = doc(db, 'users', $userStore.uid);
		unsubscribeUser = onSnapshot(userRef, (doc) => {
			isSigmaMaster = doc.exists() && doc.data().username === 'sigma';
            if (doc.exists() && doc.data().robloxId) {
                robloxIdInput = doc.data().robloxId;
                if (!robloxData || robloxData.id !== doc.data().robloxId) {
                    fetchRobloxData(doc.data().robloxId);
                }
            }
		});
	}

    onDestroy(() => {
        if (unsubscribeUser) unsubscribeUser();
    });

    async function fetchRobloxData(id) {
        try {
            const res = await fetch(`/api/roblox/user?id=${id}`);
            robloxData = await res.json();
        } catch (e) { console.error(e); }
    }

    async function handleLinkRoblox() {
        if (!robloxIdInput) return;
        linkingLoading = true;
        try {
            const res = await fetch(`/api/roblox/user?id=${robloxIdInput}`);
            const data = await res.json();
            if (data.name) {
                await updateDoc(doc(db, 'users', $userStore.uid), {
                    robloxId: robloxIdInput,
                    robloxUsername: data.name
                });
                robloxData = data;
                alert(`Node Linked: ${data.displayName}`);
            } else {
                alert("Invalid Roblox ID");
            }
        } catch (e) { alert("Linking failed: " + e.message); }
        linkingLoading = false;
    }

	let nodes = [
		{ id: 1, name: 'Local Peer (LAN)', connected: true },
		{ id: 2, name: 'Kilocode Gateway', connected: true },
		{ id: 3, name: 'Opencode Fallback', connected: false },
		{ id: 4, name: 'Global Relay #42', connected: true }
	];

	function toggleNode(id) {
		nodes = nodes.map(n => n.id === id ? { ...n, connected: !n.connected } : n);
	}

	async function handleLogout() {
		await logout();
		goto('/login');
	}
</script>

<div class="space-y-8 max-w-2xl mx-auto">
	<div class="border-b-2 border-gray-200 pb-4 flex justify-between items-end">
		<div>
			<h2 class="text-3xl font-bold uppercase tracking-tighter">System Settings</h2>
			<p class="text-sm text-gray-400">Manage your decentralized connectivity and PWA status.</p>
		</div>
		{#if $userStore}
			<wired-button class="text-xs bg-red-50" on:click={handleLogout}>Sign Out</wired-button>
		{/if}
	</div>

	<!-- Identity Anchor Card -->
	<section class="space-y-4">
		<h3 class="text-xl font-bold uppercase text-gray-500">Identity Anchor</h3>
		<wired-card elevation="2" class="p-6 bg-white flex items-center gap-6 rotate-[-1deg]">
			{#if $userStore}
				<div class="w-20 h-20 border-4 border-black p-1">
					<img src={$userStore.photoURL} alt="Profile" class="w-full h-full grayscale" />
				</div>
				<div class="flex-1">
					<div class="text-2xl font-bold">{$userStore.displayName}</div>
					<div class="text-sm opacity-50">{$userStore.email}</div>
					{#if isSigmaMaster}
						<div class="mt-2 flex items-center gap-1.5 text-[#d33682] font-black uppercase text-[10px]">
							<Shield size={12} />
							<span>Sigma Master Node Active</span>
						</div>
					{:else}
						<div class="text-[10px] font-mono mt-2 truncate w-48 opacity-30">UID: {$userStore.uid}</div>
					{/if}
				</div>
			{:else}
				<div class="w-20 h-20 border-4 border-dashed border-gray-300 flex items-center justify-center">
					<span class="text-2xl">?</span>
				</div>
				<div class="flex-1 space-y-2">
					<div class="font-bold">Not Authenticated</div>
					<wired-button on:click={() => goto('/login')}>Sign in with Google</wired-button>
				</div>
			{/if}
		</wired-card>
	</section>

    <!-- Roblox Link Card -->
	<section class="space-y-4">
		<h3 class="text-xl font-bold uppercase text-gray-500">Roblox Uplink</h3>
		<wired-card elevation="3" class="p-6 bg-white space-y-4 rotate-[0.5deg]">
            {#if robloxData}
                <div class="flex items-center gap-6">
                    <div class="w-16 h-16 rounded-full border-2 border-black overflow-hidden bg-gray-100">
                        <img src={robloxData.avatar} alt="R" class="w-full h-full" />
                    </div>
                    <div class="flex-1">
                        <p class="text-xs font-black uppercase opacity-40 italic">Active Link</p>
                        <p class="text-xl font-black uppercase italic italic">{robloxData.displayName}</p>
                        <p class="text-[9px] font-bold opacity-30 tracking-widest">@{robloxData.name} // ID: {robloxData.id}</p>
                    </div>
                    <button on:click={() => { robloxData = null; robloxIdInput = ""; }} class="p-2 text-red-600 hover:bg-red-50 rounded-full transition-colors"><Trash2 size={18} /></button>
                </div>
            {:else}
                <div class="space-y-4">
                    <p class="text-xs font-bold opacity-60 uppercase italic">Connect your Roblox identity to enable real-time tracking.</p>
                    <div class="flex gap-2">
                        <input 
                            bind:value={robloxIdInput}
                            placeholder="Enter Roblox User ID" 
                            class="flex-1 bg-gray-50 border-2 border-black p-3 text-sm font-mono outline-none focus:bg-white"
                        />
                        <button 
                            on:click={handleLinkRoblox}
                            disabled={linkingLoading}
                            class="px-6 py-2 bg-black text-white font-black uppercase text-xs hover:bg-[#d33682] transition-all disabled:opacity-50"
                        >
                            {linkingLoading ? 'LINKING...' : 'LINK_NODE'}
                        </button>
                    </div>
                    <p class="text-[8px] opacity-40 uppercase tracking-widest leading-relaxed">Find your ID in your profile URL (e.g. roblox.com/users/<span class="text-black font-black underline">1234567</span>/profile)</p>
                </div>
            {/if}
		</wired-card>
	</section>

	<!-- Node Connectivity -->
	<section class="space-y-4">
		<h3 class="text-xl font-bold uppercase text-gray-500">Node Connectivity</h3>
		<div class="grid gap-3">
			{#each (nodes || []) as node}
				<wired-card elevation="1" class="p-4 flex items-center justify-between bg-white">
					<div class="flex flex-col">
						<span class="font-bold">{node.name}</span>
						<span class="text-[10px] uppercase {node.connected ? 'text-green-600' : 'text-red-600'}">
							{node.connected ? 'Connected' : 'Disconnected'}
						</span>
					</div>
					<wired-toggle checked={node.connected} on:change={() => toggleNode(node.id)}></wired-toggle>
				</wired-card>
			{/each}
		</div>
	</section>

	<!-- App Info -->
	<section class="pt-8 border-t-2 border-gray-200 opacity-40">
		<div class="flex justify-between items-center text-xs font-mono">
			<span>Version 2.0.0-pwa</span>
			<span>Build: Sigma-Master-Control</span>
		</div>
	</section>
</div>
