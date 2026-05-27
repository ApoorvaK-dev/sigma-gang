<script>
	import { deferredPrompt, isInstalled, REQUIRE_PWA } from '$lib/pwa';
	import { onMount } from 'svelte';
	
	let visible = false;

	// Only show this banner if PWA is NOT required as a gate
	// If PWA is required, the user will be stuck on the Install Gate anyway.
	$: if (!REQUIRE_PWA && $deferredPrompt && !$isInstalled) {
		setTimeout(() => { visible = true; }, 2000);
	}

	function install() {
		if ($deferredPrompt) {
			$deferredPrompt.prompt();
			$deferredPrompt.userChoice.then((choiceResult) => {
				if (choiceResult.outcome === 'accepted') {
					console.log('User accepted the install prompt');
				}
				deferredPrompt.set(null);
				visible = false;
			});
		}
	}

	function dismiss() {
		deferredPrompt.set(null);
		visible = false;
	}
</script>

{#if visible}
	<div class="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:w-80 z-[100] transform transition-all duration-500 ease-out translate-y-0 opacity-100">
		<wired-card elevation="5" fill="#fdf6e3" class="p-5 flex flex-col gap-4 shadow-2xl">
			<div class="flex items-start gap-3">
				<div class="w-12 h-12 bg-[#d33682] rounded-xl flex items-center justify-center text-white text-2xl font-bold shrink-0 shadow-inner">
					Σ
				</div>
				<div>
					<h3 class="font-bold text-[#586e75] text-lg leading-tight">Install Sigma</h3>
					<p class="text-xs text-[#93a1a1] mt-1">Get the full experience with offline access and notifications.</p>
				</div>
			</div>
			
			<div class="flex gap-2">
				<button 
					on:click={install}
					class="flex-1 py-2 px-4 bg-[#d33682] text-white font-bold rounded-lg hover:opacity-90 active:scale-95 transition-all shadow-md"
				>
					Install Now
				</button>
				<button 
					on:click={dismiss}
					class="px-4 py-2 text-[#93a1a1] text-sm hover:text-[#586e75] transition-colors"
				>
					Later
				</button>
			</div>
		</wired-card>
	</div>
{/if}

<style>
	@keyframes slideUp {
		from { transform: translateY(100px); opacity: 0; }
		to { transform: translateY(0); opacity: 1; }
	}
	div {
		animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1);
	}
</style>
