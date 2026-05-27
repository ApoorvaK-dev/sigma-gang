<script>
	export let params = {};
	import { onMount, tick, onDestroy } from 'svelte';
	import { userStore, db as firestore } from '$lib/firebase/auth';
	import { collection, query, onSnapshot, orderBy, limit, doc, getDoc, updateDoc } from 'firebase/firestore';
	import { Send, RefreshCw, Zap, Trash2, Ghost, Lock, Unlock, ShieldAlert } from 'lucide-svelte';
	import { decryptPayload, encryptPayload, generateKey } from '$lib/crypto-chat';
	import { sendSecureMessage, deleteForMe } from '$lib/storage';
    import { fade, slide } from 'svelte/transition';

    // Auth State
    let isLocked = true;
    let hasGossipPassword = false;
    let inputPassword = "";
    let setupPassword = "";
    let setupConfirm = "";
    let authLoading = true;
    let error = "";

	let newMessage = "";
	let scrollContainer;
	let messages = [];
	let unsubscribeMessages;
    let isSigma = false;

	const GOSSIP_NODE_ID = 'gossips-hub';

    // Consistent Phantom Alias Generation
    function getPhantomAlias(uid) {
        if (!uid) return "Anonymous Node";
        const animals = ["Fox", "Owl", "Wolf", "Lynx", "Crow", "Badger", "Viper", "Hawk", "Shadow", "Ghost"];
        const traits = ["Silent", "Mystic", "Sly", "Ancient", "Static", "Vague", "Deep", "Lost", "Neon", "Cyber"];
        const index1 = uid.charCodeAt(0) % animals.length;
        const index2 = uid.charCodeAt(uid.length - 1) % traits.length;
        return `${traits[index2]} ${animals[index1]}`;
    }

	$: myPhantomAlias = getPhantomAlias($userStore?.uid);

	onMount(async () => {
        if ($userStore) {
            await checkSecurity();
            checkSigma();
        }
	});

    async function checkSecurity() {
        authLoading = true;
        try {
            const userSnap = await getDoc(doc(firestore, 'users', $userStore.uid));
            if (userSnap.exists()) {
                const data = userSnap.data();
                hasGossipPassword = !!data.gossipPassword;
            }
        } catch (e) { console.error(e); }
        authLoading = false;
    }

    async function handleUnlock() {
        authLoading = true;
        const userSnap = await getDoc(doc(firestore, 'users', $userStore.uid));
        if (userSnap.exists() && userSnap.data().gossipPassword === inputPassword) {
            isLocked = false;
            loadMessages();
        } else {
            error = "SIG-MATCH FAILED: ACCESS DENIED";
            setTimeout(() => error = "", 2000);
        }
        authLoading = false;
    }

    async function handleSetup() {
        if (setupPassword !== setupConfirm) {
            error = "MISMATCH: PARITY ERROR";
            return;
        }
        if (setupPassword.length < 4) {
            error = "WEAK: ENTROPY REQUIRED";
            return;
        }
        authLoading = true;
        await updateDoc(doc(firestore, 'users', $userStore.uid), {
            gossipPassword: setupPassword
        });
        hasGossipPassword = true;
        isLocked = false;
        loadMessages();
        authLoading = false;
    }

    async function checkSigma() {
        if ($userStore?.uid) {
            const snap = await getDoc(doc(firestore, 'users', $userStore.uid));
            if (snap.exists() && snap.data().username === 'sigma') isSigma = true;
        }
    }

	async function loadMessages() {
		if (unsubscribeMessages) unsubscribeMessages();
		messages = [];

		const msgRef = collection(firestore, 'chats', GOSSIP_NODE_ID, 'messages');
		const q = query(msgRef, orderBy('timestamp', 'asc'), limit(50));
		
		unsubscribeMessages = onSnapshot(q, async (snapshot) => {
			const newMessages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
			messages = await decryptMessages(newMessages);
			tick().then(scrollToBottom);
		}, (err) => console.error("Gossip stream failed:", err));
	}

	async function decryptMessages(rawMessages) {
		const filteredMessages = rawMessages.filter(msg => !msg.deletedBy?.includes($userStore?.uid));
		return Promise.all(filteredMessages.map(async (msg) => {
			if (msg.decryptedText) return msg; 
			try {
				if (msg.type === 'text' && msg.encryptedText && msg.key && msg.iv) {
					const rawData = Uint8Array.from(atob(msg.encryptedText), c => c.charCodeAt(0));
					const decryptedData = await decryptPayload(new Blob([rawData]), msg.key, msg.iv);
					msg.decryptedText = new TextDecoder().decode(decryptedData);
				}
			} catch (err) { console.error("Decryption failed:", err); }
			return msg;
		}));
	}

	async function sendMessage() {
		if (!newMessage.trim() || !$userStore) return;
		const text = newMessage;
		newMessage = "";
		try {
			const { key, base64: base64Key } = await generateKey();
			const { encryptedBlob, iv } = await encryptPayload(text, key);
			const arrayBuffer = await encryptedBlob.arrayBuffer();
			const base64Encrypted = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
			
            await sendSecureMessage(GOSSIP_NODE_ID, {
				sender: myPhantomAlias, 
				senderUid: $userStore.uid,
				type: 'text',
				time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
				encryptedText: base64Encrypted 
			}, { key: base64Key, iv });
		} catch (err) { newMessage = text; alert("Shout failed."); }
	}

	function scrollToBottom() { if (scrollContainer) scrollContainer.scrollTop = scrollContainer.scrollHeight; }

	onDestroy(() => { if (unsubscribeMessages) unsubscribeMessages(); });
</script>

<div class="flex flex-col h-full w-full bg-[#fdf6e3] font-sketch relative overflow-hidden">
    
    {#if isLocked}
        <div class="absolute inset-0 z-50 bg-[#0a0b10] text-[#d33682] flex flex-col items-center justify-center p-8 text-center" in:fade>
            {#if authLoading}
                <RefreshCw size={48} class="animate-spin opacity-20" />
            {:else if !hasGossipPassword}
                <!-- First Time Setup -->
                <div class="max-w-xs space-y-6" in:slide>
                    <ShieldAlert size={48} class="mx-auto" />
                    <h2 class="text-2xl font-black uppercase italic">Initialize Shadow Key</h2>
                    <p class="text-[10px] uppercase tracking-widest opacity-60 italic">Access to the Gossip Void requires a secondary cryptographic barrier. This key is your only link.</p>
                    
                    <div class="space-y-4">
                        <input type="password" bind:value={setupPassword} placeholder="Shadow Key" class="w-full bg-black border-2 border-[#d33682] p-4 text-center text-xl outline-none focus:bg-[#d33682]/10" />
                        <input type="password" bind:value={setupConfirm} placeholder="Confirm Key" class="w-full bg-black border-2 border-[#d33682] p-4 text-center text-xl outline-none focus:bg-[#d33682]/10" />
                        {#if error}<p class="text-[10px] font-bold animate-pulse">{error}</p>{/if}
                        <button on:click={handleSetup} class="w-full py-4 bg-[#d33682] text-white font-black uppercase shadow-[0_0_20px_rgba(211,54,130,0.4)]">Activate Node</button>
                    </div>
                </div>
            {:else}
                <!-- Unlock Screen -->
                <div class="max-w-xs space-y-6" in:slide>
                    <Lock size={48} class="mx-auto" />
                    <h2 class="text-3xl font-black uppercase italic tracking-tighter">Gossips Hub</h2>
                    <p class="text-[9px] uppercase tracking-[0.4em] opacity-40">Identity Purged // Encrypted Hub</p>
                    
                    <div class="space-y-4">
                        <input 
                            type="password" 
                            bind:value={inputPassword} 
                            placeholder="••••••••" 
                            class="w-full bg-black border-b-4 border-[#d33682] p-4 text-center text-3xl outline-none" 
                            on:keydown={(e) => e.key === 'Enter' && handleUnlock()}
                        />
                        {#if error}<p class="text-[10px] font-bold text-red-500">{error}</p>{/if}
                        <button on:click={handleUnlock} class="w-full py-4 bg-transparent border-2 border-[#d33682] text-[#d33682] font-black uppercase hover:bg-[#d33682] hover:text-white transition-all">Unlock Channel</button>
                    </div>
                </div>
            {/if}
        </div>
    {/if}

	<!-- HEADER -->
	<div class="p-4 border-b-2 border-black flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-40">
		<div class="flex items-center gap-4">
			<div class="p-2 bg-black text-white rounded-lg shadow-[2px_2px_0px_0px_rgba(211,54,130,1)]">
				<Ghost size={24} />
			</div>
			<div>
				<h2 class="text-2xl font-black uppercase italic tracking-tighter">Gossips Hub</h2>
				<p class="text-[8px] font-bold text-[#d33682] uppercase tracking-[0.2em]">Shadow Layer Active</p>
			</div>
		</div>
        <div class="text-right">
            <span class="text-[8px] font-black opacity-30 uppercase block">Phantom Node</span>
            <span class="text-xs font-bold text-black uppercase">{myPhantomAlias}</span>
        </div>
	</div>

	<!-- MESSAGES -->
	<div bind:this={scrollContainer} class="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar bg-[url('https://www.transparenttextures.com/patterns/notebook.png')]">
		{#each (messages || []) as msg}
			<div class="flex flex-col {msg.senderUid === $userStore?.uid ? 'items-end' : 'items-start'} group">
				<div class="relative max-w-[85%] p-4 bg-white border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all">
					{#if msg.decryptedText}
						<p class="text-xl leading-snug whitespace-pre-wrap">{msg.decryptedText}</p>
					{:else}
						<div class="flex items-center gap-3 opacity-30 py-2">
                            <RefreshCw size={14} class="animate-spin" />
                            <span class="text-[9px] font-black uppercase tracking-widest">Decrypting Shout...</span>
                        </div>
					{/if}
					
					<div class="flex justify-between items-center mt-3 gap-4 border-t border-black/10 pt-2">
						<div class="flex items-center gap-1">
							<Zap size={8} class="text-yellow-500" />
							<span class="text-[8px] font-black uppercase text-[#d33682] italic">{msg.sender}</span>
						</div>
						<span class="text-[8px] font-bold opacity-30">{msg.time}</span>
					</div>

					<div class="absolute -top-3 -right-3 hidden group-hover:flex gap-1">
						<button on:click={() => deleteForMe(GOSSIP_NODE_ID, msg.id, $userStore.uid)} class="p-1 bg-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-50"><Trash2 size={12} /></button>
					</div>
				</div>
			</div>
		{:else}
			<div class="h-full flex flex-col items-center justify-center opacity-10 py-20">
				<Ghost size={64} class="mb-4" />
				<p class="text-xs font-black uppercase tracking-[0.3em]">Void Channel Empty</p>
			</div>
		{/each}
	</div>

	<!-- INPUT -->
	<div class="p-4 bg-white border-t-2 border-black pb-8 md:pb-4">
		<div class="flex items-end gap-3">
			<div class="flex-1 border-b-2 border-black border-dashed pb-1">
				<textarea 
					bind:value={newMessage} 
					placeholder="Transmit into shadow..." 
					class="w-full bg-transparent border-none outline-none text-xl px-1 h-10 resize-none no-scrollbar"
					on:keydown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendMessage())}
				></textarea>
			</div>
			<button 
				on:click={sendMessage}
				class="p-3 bg-black text-white shadow-[4px_4px_0px_0px_rgba(211,54,130,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
			>
				<Send size={24} />
			</button>
		</div>
	</div>
</div>

<style>
	.no-scrollbar::-webkit-scrollbar { display: none; }
	.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
