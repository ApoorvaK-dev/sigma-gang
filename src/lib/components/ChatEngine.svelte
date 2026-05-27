<script>
	import { onMount, tick, onDestroy } from 'svelte';
	import { userStore, db as firestore } from '$lib/firebase/auth';
	import { collection, query, onSnapshot, doc, orderBy, limit } from 'firebase/firestore';
	import { ArrowLeft, Send, Image as ImageIcon, RefreshCw, Zap, X, FileText, Trash2, ShieldAlert, Settings, Copy, Check, Phone, Video } from 'lucide-svelte';
	import { decryptPayload, encryptPayload, generateKey } from '$lib/crypto-chat';
	import { downloadFromDrive, sendSecureMessage, uploadMediaToVault, deleteForMe, deleteForEveryone, deletePermanently, deleteAllMessages } from '$lib/storage';
    import { setCall } from '$lib/stores/call';

	export let activeChat;
	export let isSigma = false;
	export let onClose = () => {};
	export let onOpenSettings = () => {};

	let newMessage = "";
	let scrollContainer;
	let isSyncing = false;
	let messages = [];
	let unsubscribeMessages;
	let backgroundUploads = [];
    let copiedMsgId = null;

	// Media Preview State
	let pendingFile = null;
	let pendingPreviewUrl = null;
	let mediaCaption = "";
	let fileType = 'text';

	$: if (activeChat) {
		loadMessages();
	}

	async function loadMessages() {
		if (unsubscribeMessages) unsubscribeMessages();
		messages = [];

		const msgRef = collection(firestore, 'chats', activeChat.id, 'messages');
		const q = query(msgRef, orderBy('timestamp', 'asc'), limit(100));
		
		unsubscribeMessages = onSnapshot(q, async (snapshot) => {
			const newMessages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
			messages = await decryptMessages(newMessages);
			tick().then(scrollToBottom);
		}, (err) => console.error("Messages stream failed:", err));
	}

	async function decryptMessages(rawMessages) {
		const filteredMessages = rawMessages.filter(msg => !msg.deletedBy?.includes($userStore?.uid));
		return Promise.all(filteredMessages.map(async (msg) => {
			if (msg.deletedForEveryone) { msg.decryptedText = "Purged from Node"; return msg; }
			if (msg.decryptedText || msg.decryptedUrl) return msg; 
			try {
				if (msg.type === 'text' && msg.encryptedText && msg.key && msg.iv) {
					const rawData = Uint8Array.from(atob(msg.encryptedText), c => c.charCodeAt(0));
					const decryptedData = await decryptPayload(new Blob([rawData]), msg.key, msg.iv);
					msg.decryptedText = new TextDecoder().decode(decryptedData);
				} else if ((msg.type === 'media' || msg.type === 'file') && msg.fileUrl && msg.key && msg.iv) {
					if (msg.type === 'media') {
						const encryptedBlob = await downloadFromDrive(msg.fileUrl);
						const decryptedData = await decryptPayload(encryptedBlob, msg.key, msg.iv);
						msg.decryptedUrl = URL.createObjectURL(new Blob([decryptedData]));
					}
					if (msg.encryptedCaption) {
						const captionData = Uint8Array.from(atob(msg.encryptedCaption), c => c.charCodeAt(0));
						const decryptedCaption = await decryptPayload(new Blob([captionData]), msg.key, msg.iv);
						msg.decryptedCaption = new TextDecoder().decode(decryptedCaption);
					}
				}
			} catch (err) { console.error("Decryption failed:", err); }
			return msg;
		}));
	}

	async function sendMessage() {
		if (!newMessage.trim() || !activeChat || !$userStore) return;
		const text = newMessage;
		newMessage = "";
		try {
			const { key, base64: base64Key } = await generateKey();
			const { encryptedBlob, iv } = await encryptPayload(text, key);
			const arrayBuffer = await encryptedBlob.arrayBuffer();
			const base64Encrypted = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
			await sendSecureMessage(activeChat.id, {
				sender: $userStore.displayName,
				senderUid: $userStore.uid,
				type: 'text',
				time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
				encryptedText: base64Encrypted 
			}, { key: base64Key, iv });
		} catch (err) { newMessage = text; alert("Message failed."); }
	}

	function handleFileSelect(e) {
		const file = e.target.files[0];
		if (!file) return;
		pendingFile = file;
		fileType = file.type.startsWith('image/') ? 'media' : 'file';
		if (fileType === 'media') pendingPreviewUrl = URL.createObjectURL(file);
		mediaCaption = "";
	}

	function cancelUpload() {
		if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
		pendingFile = null;
		pendingPreviewUrl = null;
		mediaCaption = "";
	}

	async function uploadMedia() {
		if (!pendingFile || !$userStore || !activeChat) return;
		const file = pendingFile;
		const caption = mediaCaption;
		const type = fileType;
		const chatId = activeChat.id;
		const uploadId = Date.now();
		backgroundUploads = [...backgroundUploads, { id: uploadId, name: file.name, progress: 0 }];
		cancelUpload();
		try {
			const { key, base64: base64Key } = await generateKey();
			const { encryptedBlob, iv } = await encryptPayload(file, key);
			const { fileUrl, fileId } = await uploadMediaToVault(encryptedBlob, file.name);
			const metadata = {
				sender: $userStore.displayName,
				senderUid: $userStore.uid,
				type,
				fileName: file.name,
				fileId,
				time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
				fileUrl
			};
			if (caption.trim()) {
				const { encryptedBlob: captionBlob } = await encryptPayload(caption, key);
				const captionBuffer = await captionBlob.arrayBuffer();
				metadata.encryptedCaption = btoa(String.fromCharCode(...new Uint8Array(captionBuffer)));
			}
			await sendSecureMessage(activeChat.id, metadata, { key: base64Key, iv });
			setTimeout(() => { backgroundUploads = backgroundUploads.filter(u => u.id !== uploadId); }, 2000);
		} catch (err) { backgroundUploads = backgroundUploads.map(u => u.id === uploadId ? { ...u, error: true } : u); }
	}

	function scrollToBottom() { if (scrollContainer) scrollContainer.scrollTop = scrollContainer.scrollHeight; }

	async function downloadFile(msg) {
		if (!msg.fileUrl || !msg.key || !msg.iv) return;
		try {
			const encryptedBlob = await downloadFromDrive(msg.fileUrl);
			const decryptedData = await decryptPayload(encryptedBlob, msg.key, msg.iv);
			const url = URL.createObjectURL(new Blob([decryptedData]));
			const a = document.createElement('a'); a.href = url; a.download = msg.fileName || 'download'; a.click();
			URL.revokeObjectURL(url);
		} catch (err) { alert("Download failed."); }
	}

    async function handleWipeNode() {
        if (confirm("🚨 WARNING: This will permanently delete EVERY message in this node for ALL users. Proceed with Caution?")) {
            await deleteAllMessages(activeChat.id);
        }
    }

    async function handleDeleteForEveryone(msgId) {
        if (confirm("Purge this message for all users?")) {
            await deleteForEveryone(activeChat.id, msgId);
        }
    }

    async function handleDeletePermanently(msgId, fileId) {
        if (confirm("🚨 SIGMA ACTION: Delete this record and its cloud storage file PERMANENTLY?")) {
            await deletePermanently(activeChat.id, msgId, fileId);
        }
    }

    async function copyToClipboard(text, id) {
        try {
            await navigator.clipboard.writeText(text);
            copiedMsgId = id;
            setTimeout(() => copiedMsgId = null, 2000);
        } catch (err) {
            console.warn("Clipboard access denied");
        }
    }

    function handleStartCall(type) {
        if (activeChat.type !== 'dm') {
            alert("Group calling is currently disabled for P2P optimization.");
            return;
        }
        setCall({
            type,
            callerId: $userStore.uid,
            callerName: $userStore.displayName || 'Sigma Node',
            receiverId: activeChat.peerUid,
            isIncoming: false,
            status: 'initiating'
        });
    }

	onDestroy(() => {
		if (unsubscribeMessages) unsubscribeMessages();
	});

	$: isAdmin = activeChat?.admins?.includes($userStore?.uid) || isSigma;
</script>

<div class="flex flex-col h-full w-full">
	<!-- HEADER -->
	<div class="p-3 border-b-2 border-black flex items-center justify-between bg-white/80 backdrop-blur-md z-30">
		<div class="flex items-center gap-4 min-w-0 flex-1">
			<button class="p-1 hover:bg-black/5 rounded transition-transform active:scale-90 flex-shrink-0" on:click={onClose}><ArrowLeft size={28} /></button>
			<div class="flex items-center gap-3 min-w-0">
				<div class="w-10 h-10 border-2 border-black rounded-full overflow-hidden shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex-shrink-0"><img src="https://api.dicebear.com/7.x/pixel-art/svg?seed={activeChat.id}" alt="A" class="w-full h-full grayscale" /></div>
				<div class="min-w-0"><h3 class="text-xl font-bold uppercase truncate">{activeChat.name}</h3><span class="text-[8px] uppercase font-bold opacity-40">Secure Node Active</span></div>
			</div>
		</div>
		<div class="flex gap-1 flex-shrink-0">
            <button on:click={() => handleStartCall('voice')} class="p-2 hover:bg-black/5 rounded text-[#d33682]" title="Voice Call"><Phone size={20} /></button>
            <button on:click={() => handleStartCall('video')} class="p-2 hover:bg-black/5 rounded text-[#d33682]" title="Video Call"><Video size={20} /></button>
			{#if isSigma}<button on:click={handleWipeNode} class="p-2 text-red-600 hover:bg-red-50 rounded" title="Wipe Node"><ShieldAlert size={20} /></button>{/if}
			{#if activeChat.type !== 'dm'}<button on:click={onOpenSettings} class="p-2 hover:bg-black/5 rounded"><Settings size={20} /></button>{/if}
		</div>
	</div>

	<!-- UPLOAD STATUS -->
	{#if backgroundUploads && backgroundUploads.length > 0}
		<div class="px-4 py-2 bg-black text-white text-[10px] font-bold uppercase tracking-widest flex flex-col gap-1">
			{#each (backgroundUploads || []) as upload}
				<div class="flex justify-between items-center">
					<span class="truncate max-w-[200px]">{upload.name}</span>
					{#if upload.error}<span class="text-red-500">Failed</span>
					{:else}<div class="flex items-center gap-2"><RefreshCw size={10} class="animate-spin" /><span>Uploading...</span></div>{/if}
				</div>
			{/each}
		</div>
	{/if}

	<!-- MESSAGES -->
	<div bind:this={scrollContainer} class="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar bg-[url('https://www.transparenttextures.com/patterns/notebook.png')]">
		{#each (messages || []) as msg}
			<div class="flex flex-col {msg.senderUid === $userStore?.uid ? 'items-end' : 'items-start'} group">
				<div class="relative max-w-[85%] p-3 bg-white border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
					{#if msg.deletedForEveryone}<p class="text-xs italic opacity-30 uppercase font-black tracking-widest py-2">Purged from Node</p>
					{:else if msg.decryptedText || msg.decryptedUrl || msg.type === 'file'}
						{#if msg.type === 'text'}<p class="text-xl leading-snug whitespace-pre-wrap">{msg.decryptedText}</p>
						{:else if msg.type === 'media'}
							{#if msg.decryptedUrl}<img src={msg.decryptedUrl} alt="Vault" class="w-full max-h-64 object-cover border-b-2 border-black mb-2" />
							{:else}<div class="w-full h-32 flex items-center justify-center bg-gray-100 border-b-2 border-black mb-2"><RefreshCw size={24} class="animate-spin opacity-20" /></div>{/if}
							{#if msg.decryptedCaption}<p class="text-lg italic opacity-80">{msg.decryptedCaption}</p>{/if}
						{:else if msg.type === 'file'}
							<button on:click={() => downloadFile(msg)} class="flex items-center gap-3 p-3 bg-gray-50 border-2 border-dashed border-black w-full hover:bg-gray-100 transition-all">
								<FileText size={24} /><div class="text-left"><p class="text-xs font-bold truncate max-w-[150px]">{msg.fileName || 'Encrypted File'}</p><p class="text-[8px] opacity-50">CLICK TO DOWNLOAD</p></div>
							</button>
							{#if msg.decryptedCaption}<p class="text-sm italic opacity-80 mt-2">{msg.decryptedCaption}</p>{/if}
						{/if}
					{:else}<div class="flex items-center gap-3 opacity-30 py-2"><RefreshCw size={14} class="animate-spin" /><span class="text-[9px] font-black uppercase tracking-widest">Unlocking Node...</span></div>{/if}
					
					<div class="flex justify-between items-center mt-2 gap-4 border-t border-black/10 pt-1">
						<div class="flex items-center gap-1"><Zap size={8} class="text-yellow-500" /><span class="text-[8px] font-bold uppercase opacity-30 italic">{msg.sender}</span></div>
						<span class="text-[8px] font-bold opacity-30">{msg.time}</span>
					</div>

					<div class="absolute -top-3 -right-3 hidden group-hover:flex gap-1">
                        {#if msg.decryptedText || msg.decryptedCaption}
                            <button on:click={() => copyToClipboard(msg.decryptedText || msg.decryptedCaption, msg.id)} class="p-1 bg-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-50">
                                {#if copiedMsgId === msg.id} <Check size={12} class="text-green-600" /> {:else} <Copy size={12} /> {/if}
                            </button>
                        {/if}
						<button on:click={() => deleteForMe(activeChat.id, msg.id, $userStore.uid)} class="p-1 bg-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-50"><Trash2 size={12} /></button>
						{#if msg.senderUid === $userStore.uid || isAdmin}<button on:click={() => handleDeleteForEveryone(msg.id)} class="p-1 bg-black text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-800"><X size={12} /></button>{/if}
                        {#if isSigma}<button on:click={() => handleDeletePermanently(msg.id, msg.fileId)} class="p-1 bg-red-600 text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-red-800"><ShieldAlert size={12} /></button>{/if}
					</div>
				</div>
			</div>
		{:else}
			<div class="h-full flex flex-col items-center justify-center opacity-20 py-20">
				<div class="text-4xl mb-4 italic font-black">Σ</div>
				<p class="text-[10px] font-black uppercase tracking-[0.2em]">Broadcast Node Empty</p>
			</div>
		{/each}
	</div>

	<!-- INPUT -->
	<div class="p-4 bg-white border-t-2 border-black pb-8 md:pb-4">
		{#if pendingFile}
			<div class="mb-4 space-y-4">
				{#if fileType === 'media'}<div class="relative w-full max-h-48 overflow-hidden border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"><img src={pendingPreviewUrl} alt="Preview" class="w-full h-full object-cover" /><button on:click={cancelUpload} class="absolute top-2 right-2 p-1 bg-black text-white rounded-full"><X size={16} /></button></div>
				{:else}<div class="flex items-center justify-between p-4 border-2 border-dashed border-black bg-gray-50 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"><div class="flex items-center gap-3"><FileText size={24} /><div><p class="text-xs font-bold truncate max-w-[200px]">{pendingFile.name}</p><p class="text-[8px] opacity-50 uppercase">Ready</p></div></div><button on:click={cancelUpload} class="p-1 hover:bg-black/5 rounded-full"><X size={16} /></button></div>{/if}
				<div class="flex items-end gap-3"><div class="flex-1 border-b-2 border-black border-dashed pb-1"><textarea bind:value={mediaCaption} placeholder="Add a caption..." class="w-full bg-transparent border-none outline-none text-lg px-1 h-8 resize-none no-scrollbar"></textarea></div><button class="p-2 bg-[#d33682] text-white shadow-[2px_2px_0px_0px_rgba(211,54,130,1)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all" on:click={uploadMedia}><Send size={20} /></button></div>
			</div>
		{:else}
			<div class="flex items-end gap-3">
				<input type="file" id="media-upload" class="hidden" on:change={handleFileSelect} />
				<button class="p-2 border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all" on:click={() => document.getElementById('media-upload').click()}><ImageIcon size={20} /></button>
				<div class="flex-1 border-b-2 border-black border-dashed pb-1"><textarea bind:value={newMessage} placeholder="Transmit..." class="w-full bg-transparent border-none outline-none text-xl px-1 h-8 resize-none no-scrollbar" on:keydown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendMessage())}></textarea></div>
				<button class="p-2 bg-black text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all" on:click={sendMessage}><Send size={20} /></button>
			</div>
		{/if}
	</div>
</div>

<style>
	.no-scrollbar::-webkit-scrollbar { display: none; }
	.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
