<script>
    export let params = {};
    import { deferredPrompt, isInstalled } from '$lib/pwa';
    import { userStore } from '$lib/firebase/auth';
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';

    let isIOS = false;

    function install() {
        if ($deferredPrompt) {
            $deferredPrompt.prompt();
            $deferredPrompt.userChoice.then((choiceResult) => {
                if (choiceResult.outcome === 'accepted') {
                    console.log('User accepted install');
                }
            });
        }
    }

    $: if ($isInstalled) {
        goto('/');
    }

    onMount(() => {
        if (!$userStore) goto('/login');
        isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    });
</script>

<div class="fixed inset-0 bg-[#fdf6e3] z-[200] flex flex-col items-center justify-center p-8 text-center space-y-12">
    <div class="space-y-4">
        <div class="w-24 h-24 bg-[#d33682] rounded-3xl mx-auto flex items-center justify-center text-white text-5xl font-bold shadow-2xl animate-pulse">
            Σ
        </div>
        <h1 class="text-4xl font-black italic uppercase tracking-tighter">The Sigma App</h1>
        <p class="max-w-xs mx-auto text-sm opacity-70 leading-relaxed font-bold">
            To unlock your decentralized node, you must install the application to your device.
        </p>
    </div>

    <wired-card elevation="5" class="p-8 bg-white max-w-sm w-full space-y-8 rotate-[1deg]">
        {#if isIOS}
            <!-- iOS Instructions -->
            <div class="space-y-6">
                <h3 class="font-black uppercase text-sm border-b-2 border-black pb-2">iOS Instructions</h3>
                <div class="space-y-4 text-left">
                    <div class="flex items-center gap-4">
                        <div class="bg-gray-100 p-2 rounded-lg font-bold">1</div>
                        <div class="text-[10px] uppercase font-black">Tap the <span class="text-blue-500">Share</span> icon (the square with an arrow)</div>
                    </div>
                    <div class="flex items-center gap-4">
                        <div class="bg-gray-100 p-2 rounded-lg font-bold">2</div>
                        <div class="text-[10px] uppercase font-black">Scroll down and tap <span class="font-bold underline">"Add to Home Screen"</span></div>
                    </div>
                    <div class="flex items-center gap-4">
                        <div class="bg-gray-100 p-2 rounded-lg font-bold">3</div>
                        <div class="text-[10px] uppercase font-black">Tap <span class="text-[#d33682]">Add</span> to launch the node</div>
                    </div>
                </div>
            </div>
        {:else}
            <!-- Android / Desktop Instructions -->
            <div class="space-y-6">
                <h3 class="font-black uppercase text-sm border-b-2 border-black pb-2">Android Instructions</h3>
                <div class="space-y-4 text-left">
                    <div class="flex items-center gap-4">
                        <div class="bg-gray-100 p-2 rounded-lg font-bold">1</div>
                        <div class="text-[10px] uppercase font-black">Click the <span class="text-[#d33682]">Install Now</span> button below</div>
                    </div>
                    <div class="flex items-center gap-4">
                        <div class="bg-gray-100 p-2 rounded-lg font-bold">2</div>
                        <div class="text-[10px] uppercase font-black">Accept the prompt to add to your Home Screen</div>
                    </div>
                </div>

                {#if $deferredPrompt}
                    <button 
                        on:click={install}
                        class="w-full py-4 bg-[#d33682] text-white font-bold text-lg uppercase border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all"
                    >
                        Install Now
                    </button>
                {:else}
                    <div class="p-4 bg-gray-50 border-2 border-dashed border-black text-[9px] uppercase font-bold text-gray-400">
                        Browser menu (⋮) > Install App / Add to Home Screen
                    </div>
                {/if}
            </div>
        {/if}
    </wired-card>

    <div class="flex flex-col gap-2">
        <p class="text-[9px] uppercase tracking-[0.2em] opacity-30 font-black">
            Required for: Offline Persistence & Encryption
        </p>
        <button on:click={() => window.location.reload()} class="text-[10px] underline uppercase font-black opacity-50">Already installed? Reload</button>
    </div>
</div>
