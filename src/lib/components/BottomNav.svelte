<script>
	import { Home, Wallet, Vote, MessageSquare, Menu } from 'lucide-svelte';
	import { page } from '$app/stores';
	
	const items = [
		{ name: 'Home', icon: Home, path: '/' },
		{ name: 'Wallet', icon: Wallet, path: '/moval' },
		{ name: 'Votes', icon: Vote, path: '/voting' },
		{ name: 'Social', icon: MessageSquare, path: '/chat' },
		{ name: 'More', icon: Menu, path: '/settings' }
	];
</script>

<nav class="fixed bottom-0 left-0 right-0 h-16 bg-white border-t-2 border-gray-300 flex items-center justify-around px-2 md:hidden z-50">
	{#each items as item}
		<a href={item.path} class="flex flex-col items-center gap-1 flex-1 { $page.url.pathname === item.path ? 'text-black font-bold' : 'text-gray-400' }">
			<svelte:component this={item.icon} size={20} />
			<span class="text-[10px] uppercase">{item.name}</span>
		</a>
	{/each}
</nav>
