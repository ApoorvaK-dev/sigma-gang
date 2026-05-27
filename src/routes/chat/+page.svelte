<script>
	import { onMount, tick } from 'svelte';
	import { userStore, db as firestore } from '$lib/firebase/auth';
	import { collection, query, onSnapshot, doc, setDoc } from 'firebase/firestore';
	import { Link, Plus, Bell, BellOff } from 'lucide-svelte';
	import { joinGroup, createGroup } from '$lib/storage';
	import { unreadCounts, markAsRead, notificationsPaused, toggleNotifications } from '$lib/notifications';

    export let params = {};
	
	// Components
	import ChatEngine from '$lib/components/ChatEngine.svelte';
	import ChatSettings from '$lib/components/ChatSettings.svelte';

	// UI State
	let view = 'list'; 
	let activeTab = 'groups'; 
	let activeChat = null;
	let isSigma = false;
	let currentUserData = null;

	// DATA CHANNELS
	let groups = [];
	let dms = [];
	let allUsers = [];

	const GLOBAL_HUB_ID = 'gang'; 

	onMount(() => {
		const groupsRef = collection(firestore, 'chats');
		const unsubscribeGroups = onSnapshot(query(groupsRef), (snapshot) => {
			const fetchedGroups = [];
			snapshot.forEach((doc) => { 
				const data = doc.data();
				if (data.type !== 'dm' && (data.members?.includes($userStore?.uid) || data.type === 'global')) {
					fetchedGroups.push({ id: doc.id, ...data }); 
				}
			});
			groups = fetchedGroups.sort((a, b) => a.id === GLOBAL_HUB_ID ? -1 : b.id === GLOBAL_HUB_ID ? 1 : 0);
		});

		const usersRef = collection(firestore, 'users');
		const usersUnsubscribe = onSnapshot(usersRef, (snapshot) => {
			const fetchedUsers = [];
			snapshot.forEach((doc) => {
				const data = doc.data();
				if (data.onboarded) {
					fetchedUsers.push({ id: doc.id, ...data });
					if (doc.id === $userStore?.uid) {
						currentUserData = { id: doc.id, ...data };
						if (data.username === 'sigma') isSigma = true;
					}
				}
			});
			allUsers = fetchedUsers;
			dms = fetchedUsers
				.filter(u => u.id !== $userStore?.uid && !currentUserData?.blockedDMs?.includes(u.id))
				.map(u => ({ id: getDMId($userStore.uid, u.id), peerUid: u.id, name: u.username, type: 'dm' }));
		}, (err) => console.error("Users stream failed:", err));

		return () => { unsubscribeGroups(); usersUnsubscribe(); };
	});

	function getDMId(uid1, uid2) {
		return uid1 < uid2 ? `${uid1}_${uid2}` : `${uid2}_${uid1}`;
	}

	async function openChat(chat) {
		activeChat = chat;
		view = 'chat';
        markAsRead(chat.id);
	}

	function closeChat() { view = 'list'; activeChat = null; }

	async function handleJoinViaLink() {
		const inviteId = prompt("Enter Invite Code:");
		if (!inviteId) return;
		try {
			await joinGroup(inviteId, $userStore.uid);
			alert("Joined successfully!");
		} catch (err) { alert(err.message); }
	}

    async function handleCreateGroup() {
        const name = prompt("Enter Group Name:");
        if (!name) return;
        try {
            await createGroup(name, $userStore.uid);
        } catch (err) {
            alert("Group creation failed.");
        }
    }
</script>

<div class="flex flex-col h-full w-full overflow-hidden bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:24px_24px] bg-fixed font-sketch">
	{#if view === 'list'}
		<div class="p-4 border-b-2 border-black flex items-center justify-between bg-white/70 backdrop-blur-md">
			<div class="flex gap-2">
				<button class="px-4 py-2 border-2 border-black font-bold text-xs transition-all {activeTab === 'groups' ? 'bg-black text-white shadow-none translate-x-1 translate-y-1' : 'bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-50 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'}" on:click={() => activeTab = 'groups'}>GROUPS</button>
				<button class="px-4 py-2 border-2 border-black font-bold text-xs transition-all {activeTab === 'dms' ? 'bg-black text-white shadow-none translate-x-1 translate-y-1' : 'bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-50 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'}" on:click={() => activeTab = 'dms'}>DMs</button>
			</div>
			<div class="flex gap-2 items-center">
                <button 
                    on:click={toggleNotifications} 
                    class="p-2 border-2 border-black {$notificationsPaused ? 'bg-orange-100' : 'bg-white'} shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
                    title={$notificationsPaused ? "Resume Notifications" : "Pause Notifications"}
                >
                    {#if $notificationsPaused} <BellOff size={20} class="text-orange-600" /> {:else} <Bell size={20} /> {/if}
                </button>
				<button on:click={handleJoinViaLink} class="p-2 border-2 border-black bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all" title="Join via Link"><Link size={20} /></button>
                <button on:click={handleCreateGroup} class="p-2 border-2 border-black bg-[#d33682] text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all" title="Create Group"><Plus size={20} /></button>
			</div>
		</div>
		<div class="flex-1 overflow-y-auto no-scrollbar pb-10">
			{#if activeTab === 'groups'}
				{#each (groups || []) as group}
					<button class="w-full p-4 flex items-center gap-4 border-b-2 border-dashed border-gray-400 text-left hover:bg-black/5 transition-all" on:click={() => openChat(group)}>
						<div class="w-14 h-14 relative border-2 border-black rounded-full overflow-hidden bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                            <img src="https://api.dicebear.com/7.x/pixel-art/svg?seed={group.id}" alt="Avatar" class="w-full h-full grayscale" />
                            {#if $unreadCounts[group.id]}
                                <div class="absolute top-0 right-0 w-4 h-4 bg-red-600 border-2 border-black rounded-full flex items-center justify-center">
                                    <span class="text-[8px] text-white font-black">{$unreadCounts[group.id]}</span>
                                </div>
                            {/if}
                        </div>
						<div class="flex-1">
                            <h3 class="text-xl font-bold uppercase">{group.name}</h3>
                            <p class="text-[8px] font-black uppercase opacity-40">{group.id === GLOBAL_HUB_ID ? 'Main Gang HQ' : `${group.members?.length || 0} Members`}</p>
                        </div>
					</button>
				{/each}
			{:else}
				{#each (dms || []) as dm}
					<button class="w-full p-4 flex items-center gap-4 border-b-2 border-dashed border-gray-400 text-left hover:bg-black/5" on:click={() => openChat(dm)}>
						<div class="relative w-14 h-14 border-2 border-black rounded-full bg-white overflow-hidden shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                            <img src="https://api.dicebear.com/7.x/pixel-art/svg?seed={dm.peerUid}" alt="A" class="w-full h-full grayscale" />
                            {#if $unreadCounts[dm.id]}
                                <div class="absolute top-0 right-0 w-4 h-4 bg-red-600 border-2 border-black rounded-full flex items-center justify-center">
                                    <span class="text-[8px] text-white font-black">{$unreadCounts[dm.id]}</span>
                                </div>
                            {/if}
                        </div>
						<div class="flex-1"><h3 class="text-xl font-bold uppercase">{dm.name}</h3><p class="text-[8px] opacity-50 uppercase font-black italic">Active Node Link</p></div>
					</button>
				{/each}
			{/if}
		</div>
	{:else if view === 'list'}
		<div class="p-4 border-b-2 border-black flex items-center justify-between bg-white/70 backdrop-blur-md">
			<!-- This part seems redundant or incorrect based on previous logic, let's keep it clean -->
		</div>
	{:else if view === 'chat'}
		<ChatEngine 
            {activeChat} 
            {isSigma} 
            onClose={closeChat} 
            onOpenSettings={() => view = 'settings'} 
        />
	{:else if view === 'settings'}
		<ChatSettings {activeChat} {allUsers} {isSigma} onClose={() => view = 'chat'} onLeave={closeChat} />
	{/if}
</div>

<style>
	.no-scrollbar::-webkit-scrollbar { display: none; }
	.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
