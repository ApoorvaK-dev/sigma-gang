<script>
    export let params = {};
    import { userStore, db } from '$lib/firebase/auth';
    import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';
    import { ensureGlobalGang } from '$lib/storage';

    let username = '';
    let bio = '';
    let saving = false;

    async function completeOnboarding() {
        if (!username || username.length < 3) {
            alert('Alias must be at least 3 characters.');
            return;
        }

        const finalUsername = username.toLowerCase().trim();
        saving = true;
        try {
            // Save to Firestore
            const userDoc = doc(db, 'users', $userStore.uid);
            await setDoc(userDoc, {
                username: finalUsername,
                bio,
                onboarded: true,
                photoURL: $userStore.photoURL,
                email: $userStore.email,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            }, { merge: true });

            // Auto-join the global Sigma Gang group
            await ensureGlobalGang($userStore.uid);

            goto('/install-gate');
        } catch (err) {
            console.error(err);
            alert('Error initializing node.');
        } finally {
            saving = false;
        }
    }

    onMount(() => {
        if (!$userStore) goto('/login');
    });
</script>

<div class="flex flex-col items-center justify-center min-h-full p-6 max-w-md mx-auto space-y-8">
    <div class="text-center space-y-2">
        <h1 class="text-4xl font-bold italic rotate-[-1deg]">WELCOME SIGMA</h1>
        <p class="text-sm opacity-60 italic">Your data is now managed via central high-speed infrastructure.</p>
    </div>

    <wired-card elevation="5" class="w-full p-8 bg-white space-y-6">
        <div class="space-y-4">
            <div class="space-y-1">
                <label class="text-xs font-bold uppercase block">Alias (Unique)</label>
                <input 
                    type="text" 
                    bind:value={username}
                    placeholder="e.g. shadow_worker"
                    class="w-full p-3 border-2 border-black font-sketch focus:outline-none focus:ring-2 ring-[#d33682]"
                />
            </div>

            <div class="space-y-1">
                <label class="text-xs font-bold uppercase block">Philosophy (Bio)</label>
                <textarea 
                    bind:value={bio}
                    placeholder="What is your mission?"
                    class="w-full p-3 border-2 border-black font-sketch h-24 focus:outline-none focus:ring-2 ring-[#d33682]"
                ></textarea>
            </div>
        </div>

        <button 
            on:click={completeOnboarding}
            disabled={saving}
            class="w-full py-4 bg-[#d33682] text-white font-bold text-lg uppercase tracking-widest border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 disabled:opacity-50 transition-all"
        >
            {saving ? 'Syncing...' : 'Initialize Profile'}
        </button>
    </wired-card>
</div>
