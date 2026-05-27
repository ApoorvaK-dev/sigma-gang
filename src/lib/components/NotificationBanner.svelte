<script>
	import { fade, fly } from 'svelte/transition';
	import { Bell, X, Zap } from 'lucide-svelte';
	import { onMount } from 'svelte';

	export let message = null;
	export let onDismiss = () => {};

	onMount(() => {
		const timer = setTimeout(onDismiss, 5000);
		return () => clearTimeout(timer);
	});
</script>

{#if message}
	<div 
		transition:fly={{ y: -100, duration: 400 }}
		class="fixed top-4 left-4 right-4 z-[9999] md:left-auto md:right-4 md:w-80"
	>
		<div class="bg-black text-white border-2 border-white shadow-[8px_8px_0px_0px_rgba(211,54,130,1)] p-4 flex gap-4 items-start relative">
			<div class="bg-[#d33682] p-2 rounded-full flex-shrink-0">
				<Zap size={20} class="text-white fill-white" />
			</div>
			
			<div class="flex-1 min-w-0">
				<h4 class="text-[10px] font-black uppercase tracking-widest text-[#d33682]">New Transmission</h4>
				<p class="text-sm font-bold truncate">{message.sender}: {message.text || 'Sent a file'}</p>
			</div>

			<button on:click={onDismiss} class="p-1 hover:bg-white/10 rounded">
				<X size={16} />
			</button>
		</div>
	</div>
{/if}
