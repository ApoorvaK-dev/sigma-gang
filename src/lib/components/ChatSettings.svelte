<script>
	import { ArrowLeft, ShieldCheck, UserMinus, Ban, Link, Zap, ShieldAlert, RefreshCw, Copy, Check } from 'lucide-svelte';
	import { promoteAdmin, removeMember, blockUser, generateInvite, leaveGroup, syncAllUsersToGang, purgeLegacyGroups } from '$lib/storage';
	import { userStore } from '$lib/firebase/auth';

	export let activeChat;
	export let allUsers = [];
	export let isSigma = false;
	export let onClose = () => {};
	export let onLeave = () => {};

    let inviteCode = "";
    let isProcessing = false;
    let copied = false;
    let linkCopied = false;

	$: isAdmin = activeChat?.admins?.includes($userStore?.uid) || isSigma;

	function getUsername(uid) {
		return allUsers.find(u => u.id === uid)?.username || 'Unknown Node';
	}

	async function handleGenerateInvite() {
        if (!activeChat?.id) return;
        isProcessing = true;
        try {
            inviteCode = await generateInvite(activeChat.id);
            await navigator.clipboard.writeText(inviteCode);
            copied = true;
            setTimeout(() => copied = false, 2000);
        } catch (err) {
            alert(`Invite Error: ${err.message}`);
        } finally {
            isProcessing = false;
        }
	}

    async function copyInviteLink() {
        if (!inviteCode) return;
        const link = `${window.location.origin}/chat?invite=${inviteCode}`;
        try {
            await navigator.clipboard.writeText(link);
            linkCopied = true;
            setTimeout(() => linkCopied = false, 2000);
        } catch (err) {
            console.warn("Clipboard access denied");
        }
    }

	async function handleLeaveGroup() {
		if (!confirm("TERMINATE THIS LINK? YOU WILL BE REMOVED FROM THE NODE.")) return;
		await leaveGroup(activeChat.id, $userStore.uid);
		onLeave();
	}

    async function handleSyncGang() {
        if (!confirm("🚨 MASTER COMMAND: Sync ALL users to the GANG node?")) return;
        isProcessing = true;
        await syncAllUsersToGang();
        isProcessing = false;
        alert("Gang Sync Complete.");
    }

    async function handlePurgeLegacy() {
        if (!confirm("🚨 DANGER: PURGE ALL GROUPS EXCEPT 'GANG'? This is irreversible.")) return;
        isProcessing = true;
        await purgeLegacyGroups();
        isProcessing = false;
        alert("Purge Complete.");
        onLeave();
    }
</script>

<div class="p-4 bg-white/70 h-full overflow-y-auto space-y-6">
	<div class="flex items-center gap-4 border-b-2 border-black pb-4">
		<button class="p-1 hover:bg-black/5 rounded" on:click={onClose}><ArrowLeft size={28} /></button>
		<h2 class="text-2xl font-bold uppercase">Node Configuration</h2>
	</div>

	<div class="space-y-4">
		<h3 class="text-xs font-black uppercase opacity-50 tracking-[0.2em]">Administrative Tools</h3>
		<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
			<button 
                on:click={handleGenerateInvite} 
                disabled={isProcessing}
                class="p-4 border-2 border-black flex flex-col items-center justify-center bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
            >
				<div class="flex items-center gap-2 font-bold mb-1">
                    {#if inviteCode} 
                        <span class="text-[#d33682] tracking-[0.2em]">{inviteCode}</span>
                        {#if copied} <Check size={16} class="text-green-600" /> {:else} <Copy size={16} /> {/if}
                    {:else} 
                        <span>GENERATE INVITE</span> 
                        {#if isProcessing} <RefreshCw size={16} class="animate-spin"/> {:else} <Link size={20} /> {/if}
                    {/if}
                </div>
                <span class="text-[8px] opacity-50 uppercase font-black">
                    {#if copied} COPIED TO CLIPBOARD {:else if inviteCode} SHARE THIS CODE {:else} CLICK TO GENERATE {/if}
                </span>
			</button>
			
            {#if inviteCode}
                <button on:click={copyInviteLink} class="p-4 border-2 border-black flex items-center justify-between bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all">
                    <span class="font-bold uppercase text-xs">{linkCopied ? 'Link Copied!' : 'Copy Invite Link'}</span>
                    {#if linkCopied} <Check size={20} class="text-green-600" /> {:else} <Link size={20} /> {/if}
                </button>
            {:else if isAdmin}
                <button on:click={() => alert("Broadcast features coming soon.")} class="p-4 border-2 border-black flex items-center justify-between bg-black text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all">
                    <span class="font-bold">BROADCAST SIGNAL</span><Zap size={20} />
                </button>
            {/if}
		</div>
	</div>

    {#if isSigma}
        <div class="space-y-4 pt-4 border-t-2 border-black border-dashed">
            <h3 class="text-xs font-black uppercase text-red-600 tracking-[0.2em]">Master Controls (Sigma)</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button on:click={handleSyncGang} disabled={isProcessing} class="p-4 border-2 border-black flex items-center justify-between bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all">
                    <span class="font-bold uppercase text-[10px]">Sync All Users to Gang</span>
                    {#if isProcessing}<RefreshCw size={16} class="animate-spin"/>{:else}<ShieldCheck size={20} />{/if}
                </button>
                <button on:click={handlePurgeLegacy} disabled={isProcessing} class="p-4 border-2 border-black flex items-center justify-between bg-red-600 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all">
                    <span class="font-bold uppercase text-[10px]">Purge Legacy Groups</span>
                    {#if isProcessing}<RefreshCw size={16} class="animate-spin"/>{:else}<ShieldAlert size={20} />{/if}
                </button>
            </div>
        </div>
    {/if}

	<div class="space-y-4">
		<h3 class="text-xs font-black uppercase opacity-50 tracking-[0.2em]">Connected Nodes ({activeChat?.members?.length || 0})</h3>
		<div class="space-y-2">
			{#each activeChat?.members || [] as memberUid}
				<div class="p-4 border-2 border-black flex items-center justify-between bg-white group">
					<div class="flex items-center gap-3">
						<div class="w-8 h-8 border-2 border-black rounded-full overflow-hidden"><img src="https://api.dicebear.com/7.x/pixel-art/svg?seed={memberUid}" alt="U" class="w-full h-full grayscale" /></div>
						<div><span class="font-bold">{getUsername(memberUid)}</span>{#if activeChat.admins?.includes(memberUid)}<span class="ml-2 text-[8px] bg-black text-white px-1 font-bold">ADMIN</span>{/if}</div>
					</div>
					{#if isAdmin && memberUid !== $userStore.uid}
						<div class="flex gap-2">
							{#if !activeChat.admins?.includes(memberUid)}<button on:click={() => promoteAdmin(activeChat.id, memberUid)} class="p-1 hover:bg-green-50 text-green-600" title="Promote to Admin"><ShieldCheck size={16} /></button>{/if}
							<button on:click={() => removeMember(activeChat.id, memberUid)} class="p-1 hover:bg-orange-50 text-orange-600" title="Remove Member"><UserMinus size={16} /></button>
							<button on:click={() => blockUser(activeChat.id, memberUid)} class="p-1 hover:bg-red-50 text-red-600" title="Block Node"><Ban size={16} /></button>
						</div>
					{/if}
				</div>
			{/each}
		</div>
	</div>

	<div class="pt-10">
		<button on:click={handleLeaveGroup} class="w-full py-4 border-2 border-red-600 text-red-600 font-bold uppercase tracking-widest hover:bg-red-50 transition-all">TERMINATE LINK (LEAVE)</button>
	</div>
</div>
