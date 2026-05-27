<script>
	import { Home, MessageSquare, Ghost, Gamepad2, GraduationCap, Wallet, Bot, Trophy, Vote, Shield } from 'lucide-svelte';
	import { page } from '$app/stores';
	import { userStore, db as firestore } from '$lib/firebase/auth';
	import { doc, onSnapshot } from 'firebase/firestore';
    import { totalUnread } from '$lib/notifications';

	const navItems = [
		{ name: 'Home', icon: Home, path: '/' },
		{ name: 'Chat', icon: MessageSquare, path: '/chat' },
		{ name: 'Gossips', icon: Ghost, path: '/gossips' },
		{ name: 'Games', icon: Trophy, path: '/games' },
		{ name: 'Study', icon: GraduationCap, path: '/study' },
		{ name: 'Moval', icon: Wallet, path: '/moval' },
		{ name: 'AI', icon: Bot, path: '/ai' },
		{ name: 'Mini', icon: Gamepad2, path: '/minigames' },
		{ name: 'Vote', icon: Vote, path: '/voting' }
	];

	let isSigmaMaster = false;
	$: if ($userStore) {
		const userRef = doc(firestore, 'users', $userStore.uid);
		onSnapshot(userRef, (doc) => {
			isSigmaMaster = doc.exists() && doc.data().username === 'sigma';
		});
	}
</script>

<aside class="w-16 h-full border-r-2 border-black flex flex-col justify-between py-4 bg-white/20 z-50 overflow-hidden">
	<!-- Vertical Icon Stack -->
	<nav class="flex flex-col items-center gap-4 overflow-y-auto no-scrollbar px-1">
		{#if isSigmaMaster}
			<div class="p-2 bg-[#d33682] text-white rounded-lg mb-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]" title="Master Storage Active">
				<Shield size={20} />
			</div>
		{/if}
		
		{#each (navItems || []) as item}
			<a href={item.path} class="flex flex-col items-center group relative">
				<div class="p-2 rounded-lg transition-all { $page.url.pathname === item.path ? 'bg-black text-white' : 'hover:bg-black/5' }">
					<svelte:component this={item.icon} size={20} />
				</div>
                {#if item.name === 'Chat' && $totalUnread > 0}
                    <div class="absolute -top-1 -right-1 w-4 h-4 bg-red-600 border-2 border-black rounded-full flex items-center justify-center">
                        <span class="text-[7px] text-white font-black">{$totalUnread}</span>
                    </div>
                {/if}
				<span class="text-[8px] uppercase font-bold mt-1 tracking-tighter opacity-60">{item.name}</span>
			</a>
		{/each}
	</nav>

	<!-- One Bar / Admin Utility Icon -->
	<div class="flex flex-col items-center border-t-2 border-dashed border-black/20 pt-4 pb-2">
		<a href="/settings" class="p-2 hover:bg-black/5 rounded-lg transition-colors">
			<Shield size={20} class="text-red-600" />
		</a>
		<span class="text-[8px] uppercase font-bold mt-1 opacity-60">Admin</span>
	</div>
</aside>

<style>
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
	.no-scrollbar {
		-ms-overflow-style: none;
		scrollbar-width: none;
	}
</style>
