<script>
    export let params = {};
    import { loginWithGoogle, userStore } from '$lib/firebase/auth';
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';
    import { isInstalled } from '$lib/pwa';

    let localLoading = false;

    async function handleLogin() {
        if ($isInstalled) {
            alert('Security Protocol: Authentication must be performed in the Web Hub. Please open this site in your browser.');
            return;
        }

        localLoading = true;
        try {
            console.log('Opening Google Login Popup...');
            await loginWithGoogle();
        } catch (error) {
            console.error('Login error:', error);
            if (error.code === 'auth/popup-blocked') {
                alert('Popup blocked! Please allow popups for this site.');
            } else {
                alert('Login failed: ' + error.message);
            }
        } finally {
            localLoading = false;
        }
    }
</script>

<div class="flex flex-col items-center justify-center h-full text-center space-y-8 max-w-md mx-auto">
    <div class="space-y-4">
        <h1 class="text-5xl font-bold tracking-tighter italic underline decoration-8 decoration-[#d33682] rotate-[-2deg]">
            THE SIGMA GANG
        </h1>
        <p class="text-lg opacity-60">Identity anchoring and decentralized onboarding.</p>
    </div>

    <wired-card elevation="5" class="p-12 bg-white w-full space-y-8 rotate-[1deg]">
        <div class="space-y-2">
            <h2 class="text-2xl font-bold uppercase">Identity Gate</h2>
            {#if $userStore === undefined}
                <p class="text-xs text-[#d33682] animate-pulse">Checking existing session...</p>
            {:else if $isInstalled}
                <p class="text-xs text-red-500 font-bold uppercase animate-bounce">Login restricted in App Mode</p>
            {:else}
                <p class="text-xs text-gray-400">Secure decentralized session initialization.</p>
            {/if}
        </div>

        {#if localLoading || $userStore === undefined}
            <div class="flex flex-col items-center gap-4">
                <div class="animate-spin text-4xl">✏️</div>
                <span class="text-xs font-bold uppercase animate-pulse">
                    {$userStore === undefined ? 'Verifying Identity...' : 'Opening Identity Gate...'}
                </span>
            </div>
        {:else if $isInstalled}
            <div class="p-8 bg-white border-4 border-black space-y-6 text-left rotate-[-1deg] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                <div class="flex items-center gap-2 text-red-500">
                    <span class="text-2xl">⚠️</span>
                    <h3 class="font-black uppercase text-xs">Security Protocol</h3>
                </div>
                
                <p class="text-[10px] font-bold leading-tight uppercase">
                    This standalone node is locked. Identity verification must be performed in your mobile browser.
                </p>

                <div class="space-y-4">
                    <div class="flex gap-3 items-center">
                        <div class="bg-black text-white w-6 h-6 flex items-center justify-center text-[10px] font-black shrink-0">1</div>
                        <p class="text-[9px] font-black uppercase">Open Safari or Chrome</p>
                    </div>
                    <div class="flex gap-3 items-center">
                        <div class="bg-black text-white w-6 h-6 flex items-center justify-center text-[10px] font-black shrink-0">2</div>
                        <p class="text-[9px] font-black uppercase">Log in at <span class="underline text-[#d33682]">{window.location.host}</span></p>
                    </div>
                    <div class="flex gap-3 items-center">
                        <div class="bg-black text-white w-6 h-6 flex items-center justify-center text-[10px] font-black shrink-0">3</div>
                        <p class="text-[9px] font-black uppercase">Switch back here to unlock</p>
                    </div>
                </div>

                <div class="pt-4 border-t border-dashed border-black">
                   <button 
                        on:click={() => window.location.reload()}
                        class="w-full py-4 bg-[#d33682] text-white font-black uppercase text-xs tracking-widest shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all"
                    >
                        Check Activation Status
                    </button>
                </div>
            </div>
        {:else}
            <button 
                class="w-full h-16 text-xl bg-[#d33682] text-white font-bold rounded-none border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all uppercase tracking-widest"
                on:click={handleLogin}
            >
                Sign in with Google
            </button>
        {/if}

        {#if $isInstalled}
            <div class="p-4 bg-green-50 border-2 border-black text-[10px] uppercase font-black text-green-700">
                PWA Active: Ready for session synchronization
            </div>
        {/if}
    </wired-card>

    <div class="flex flex-col gap-2 text-[10px] font-bold uppercase opacity-30">
        <p>Step 1: Anchor Identity (Web)</p>
        <p>Step 2: Install Node (PWA)</p>
    </div>
</div>
