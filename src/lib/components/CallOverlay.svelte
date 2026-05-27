<script>
	import { onMount, onDestroy } from 'svelte';
	import { fade } from 'svelte/transition';
	import { PhoneOff, Mic, MicOff, Video, VideoOff, User, PhoneCall } from 'lucide-svelte';
	import { CallEngine } from '$lib/call-engine';
    import { callStore, endCallStore } from '$lib/stores/call';

    // Capture call data locally to prevent null pointer during exit transition
    let callData = $callStore;

	let callEngine = new CallEngine(() => {
        if (ringtone) ringtone.pause();
        endCallStore();
    });
	let localStream = null;
	let remoteStream = null;
	let localVideo;
	let remoteVideo;
	let micMuted = false;
	let videoOff = false;
    let ringtone;
    let isConnected = false;
    let unsubscribeIncomingStatus;

	onMount(async () => {
        setupRingtone();
		if (!callData.isIncoming) {
            // Outgoing call starts media immediately
            await startOutgoing();
        } else {
            // Incoming: Listen for cancellation before answering
            const { doc, onSnapshot } = await import('firebase/firestore');
            const { db } = await import('$lib/firebase/auth');
            unsubscribeIncomingStatus = onSnapshot(doc(db, 'calls', callData.id), (snap) => {
                const status = snap.data()?.status;
                if (status === 'ended' || status === 'declined') {
                    if (ringtone) ringtone.pause();
                    endCallStore();
                }
            });
        }
	});

    function setupRingtone() {
        ringtone = new Audio('https://assets.mixkit.co/active_storage/sfx/1359/1359-preview.mp3');
        ringtone.loop = true;
        if (callData.isIncoming && callData.status === 'ringing') {
            ringtone.play().catch(() => {});
        }
    }

	async function startOutgoing() {
        try {
            const streams = await callEngine.initMedia(callData.type);
            localStream = streams.local;
            remoteStream = streams.remote;
            await callEngine.createCall(callData.receiverId, callData.callerId, callData.callerName, callData.type);
            isConnected = true; 
        } catch (err) {
            console.error("Outgoing failed:", err);
            handleHangup();
        }
	}

    async function handleAccept() {
        if (ringtone) ringtone.pause();
        if (unsubscribeIncomingStatus) unsubscribeIncomingStatus();
        try {
            const streams = await callEngine.initMedia(callData.type);
            localStream = streams.local;
            remoteStream = streams.remote;
            await callEngine.answerCall(callData.id);
            isConnected = true;
        } catch (err) {
            console.error("Accept failed:", err);
            handleHangup();
        }
    }

    async function handleDecline() {
        if (ringtone) ringtone.pause();
        await callEngine.declineCall(callData.id);
        endCallStore();
    }

	async function handleHangup() {
        if (ringtone) ringtone.pause();
		await callEngine.endCall();
		endCallStore();
	}

	function toggleMic() {
		micMuted = !micMuted;
		if (localStream) localStream.getAudioTracks()[0].enabled = !micMuted;
	}

	function toggleVideo() {
		videoOff = !videoOff;
		if (localStream) localStream.getVideoTracks()[0].enabled = !videoOff;
	}

    // Reactive assignments to ensure srcObject is set when elements appear
    $: if (localVideo && localStream) localVideo.srcObject = localStream;
    $: if (remoteVideo && remoteStream) remoteVideo.srcObject = remoteStream;

	onDestroy(() => {
        if (ringtone) ringtone.pause();
        if (unsubscribeIncomingStatus) unsubscribeIncomingStatus();
		callEngine.cleanup();
	});
</script>

{#if callData}
<div class="fixed inset-0 z-[10000] bg-black flex flex-col font-sketch overflow-hidden" transition:fade>
	{#if callData.type === 'video' && isConnected}
		<video bind:this={remoteVideo} autoplay playsinline class="w-full h-full object-cover opacity-80" />
	{:else}
		<div class="flex-1 flex flex-col items-center justify-center space-y-6">
			<div class="w-40 h-40 rounded-full border-4 border-[#d33682] overflow-hidden bg-gray-900 shadow-[0_0_50px_rgba(211,54,130,0.5)] {isConnected ? '' : 'animate-pulse'}">
				<img src="https://api.dicebear.com/7.x/pixel-art/svg?seed={callData.callerName}" alt="User" class="w-full h-full grayscale" />
			</div>
			<h2 class="text-4xl font-black text-white uppercase tracking-tighter italic">{callData.callerName}</h2>
			<p class="text-[#d33682] font-black uppercase tracking-[0.3em] animate-pulse">
				{isConnected ? 'Link Active' : (callData.isIncoming ? 'Incoming Signal...' : 'Transmitting...')}
			</p>
            <!-- Audio element for voice calls to ensure sound plays -->
            <video bind:this={remoteVideo} autoplay playsinline class="hidden" />
		</div>
	{/if}

	{#if callData.type === 'video' && isConnected}
		<div class="absolute top-6 right-6 w-32 h-44 border-2 border-white rounded-xl overflow-hidden bg-black shadow-2xl">
			<video bind:this={localVideo} autoplay playsinline muted class="w-full h-full object-cover {videoOff ? 'hidden' : ''}" />
			{#if videoOff}
				<div class="w-full h-full flex items-center justify-center bg-gray-900"><User size={32} class="text-white opacity-20" /></div>
			{/if}
		</div>
	{/if}

	<div class="p-10 flex items-center justify-center gap-8 bg-gradient-to-t from-black via-black/80 to-transparent">
		{#if callData.isIncoming && !isConnected}
            <button on:click={handleDecline} class="p-6 rounded-full bg-gray-600 text-white shadow-xl hover:scale-110 active:scale-95 transition-all">
                <PhoneOff size={32} />
            </button>
            <button on:click={handleAccept} class="p-6 rounded-full bg-green-600 text-white shadow-[0_0_30px_rgba(22,163,74,0.6)] hover:scale-110 active:scale-95 transition-all">
                <PhoneCall size={32} />
            </button>
        {:else}
            <button on:click={toggleMic} class="p-5 rounded-full border-2 border-white transition-all {micMuted ? 'bg-white text-black' : 'bg-transparent text-white hover:bg-white/10'}">
                {#if micMuted}<MicOff size={28} />{:else}<Mic size={28} />{/if}
            </button>
            {#if callData.type === 'video'}
                <button on:click={toggleVideo} class="p-5 rounded-full border-2 border-white transition-all {videoOff ? 'bg-white text-black' : 'bg-transparent text-white hover:bg-white/10'}">
                    {#if videoOff}<VideoOff size={28} />{:else}<Video size={28} />{/if}
                </button>
            {/if}
            <button on:click={handleHangup} class="p-6 rounded-full bg-red-600 text-white shadow-[0_0_30px_rgba(220,38,38,0.6)] hover:scale-110 active:scale-95 transition-all">
                <PhoneOff size={32} />
            </button>
        {/if}
	</div>
</div>
{/if}
