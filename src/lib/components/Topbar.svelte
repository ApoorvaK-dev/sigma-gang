<script>
	import { userStore, db as firestore } from '$lib/firebase/auth';
	import { doc, onSnapshot } from 'firebase/firestore';
	import { onMount } from 'svelte';
	
	let currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	setInterval(() => {
		currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	}, 60000);

	let rank = 'Member';
	let level = 1;

	$: if (typeof window !== 'undefined' && $userStore) {
		const userRef = doc(firestore, 'users', $userStore.uid);
		const unsubscribe = onSnapshot(userRef, (doc) => {
			if (doc.exists()) {
				const data = doc.data();
				rank = data.rank || 'Member';
				level = data.level || 1;
			}
		});
	}
</script>

<header class="p-2 px-4 flex justify-between items-center bg-white/40 backdrop-blur-md border-b-2 border-dashed border-black/10 mx-2 mt-2 rounded-lg z-20">
	<div class="border-2 border-black px-2 py-0.5 text-[10px] font-bold uppercase rotate-[-1deg] bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
		Rank: {rank}
	</div>
	
	<div class="text-xs font-bold tracking-widest font-mono">
		{currentTime}
	</div>
	
	<div class="border-2 border-black px-2 py-0.5 text-[10px] font-bold uppercase rotate-[1deg] bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
		Lv: {level}
	</div>
</header>
