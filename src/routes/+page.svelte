<script>
	import { userStore } from '$lib/firebase/auth';
    import { goto } from '$app/navigation';
    export let params = {};

    let clickCount = 0;
    function handleTrigger() {
        clickCount++;
        if (clickCount >= 8) {
            goto('/sigma-dev-kit');
        }
        setTimeout(() => { clickCount = 0; }, 3000); // Reset if not clicked fast enough
    }
</script>

<div class="h-full flex flex-col items-center justify-center relative select-none">
	<!-- Main Canvas -->
	<div class="text-center space-y-3 animate-in fade-in zoom-in duration-1000">
		<h1 on:click={handleTrigger} class="text-7xl font-bold tracking-tighter leading-tight italic cursor-default">
			Welcome Back,<br/>
			<span class="text-[#d33682]">{$userStore?.displayName?.split(' ')[0] || 'Member'}</span>
		</h1>
		<div class="flex flex-col items-center gap-2 mt-4">
			<div class="h-[2px] w-12 bg-black/10"></div>
			<p class="text-xs uppercase tracking-[0.5em] opacity-40 font-bold">Protocol Active // Local-First</p>
			<div class="h-[2px] w-12 bg-black/10"></div>
		</div>
	</div>

	<!-- Decorative Notebook Grid Dots -->
	<div class="absolute inset-0 pointer-events-none opacity-[0.03] z-[-1]">
		<div class="w-full h-full bg-[radial-gradient(#000_2px,transparent_2px)] [background-size:24px_24px]"></div>
	</div>
</div>
