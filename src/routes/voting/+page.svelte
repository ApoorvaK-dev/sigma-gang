<script>
	export let params = {};
	import { onMount } from 'svelte';
	import { db } from '$lib/gun/store';
	import { userStore } from '$lib/firebase/auth';

	let candidates = [];
	let hasVoted = false;
	let daysLeft = 12; // In real app, calculate from fixed monthly date

	onMount(() => {
		db.get('elections').get('current').get('candidates').map().on((data, id) => {
			if (data) {
				const existingIndex = candidates.findIndex(c => c.id === id);
				if (existingIndex > -1) {
					candidates[existingIndex] = { ...data, id };
					candidates = [...candidates];
				} else {
					candidates = [...candidates, { ...data, id }];
				}
			}
		});

		if ($userStore) {
			db.get('elections').get('current').get('votes').get($userStore.uid).once((voted) => {
				if (voted) hasVoted = true;
			});
		}
	});

	function vote(id) {
		if (hasVoted || !$userStore) return;
		
		db.get('elections').get('current').get('candidates').get(id).get('votes').once((v) => {
			db.get('elections').get('current').get('candidates').get(id).get('votes').put((v || 0) + 1);
			db.get('elections').get('current').get('votes').get($userStore.uid).put(true);
			hasVoted = true;
		});
	}
</script>

<div class="space-y-6">
	<div class="flex justify-between items-center">
		<h2 class="text-3xl font-bold underline decoration-wavy decoration-[#268bd2]">Governance</h2>
		<wired-card elevation="2" class="px-4 py-2 bg-blue-100">
			<span class="text-sm font-bold uppercase">{daysLeft} Days Until Election</span>
		</wired-card>
	</div>

	<div class="grid grid-cols-1 md:grid-cols-2 gap-8">
		<!-- Active Election -->
		<div class="space-y-4">
			<h3 class="text-xl font-bold">Monthly Leader Election</h3>
			<p class="text-sm opacity-70">Vote for the next term's Executive. Winner gets "One Bar" access.</p>
			
			<div class="space-y-3">
				{#each (candidates || []) as c}
					<wired-card elevation="1" class="p-4 bg-white flex justify-between items-center">
						<div>
							<div class="font-bold text-lg">{c.name}</div>
							<div class="text-xs italic">{c.platform}</div>
						</div>
						<div class="flex items-center gap-4">
							<span class="text-lg font-mono">{c.votes}</span>
							<wired-button on:click={() => vote(c.id)} disabled={hasVoted}>
								{hasVoted ? 'Voted' : 'Vote'}
							</wired-button>
						</div>
					</wired-card>
				{/each}
			</div>
		</div>

		<!-- Open Cases -->
		<div class="space-y-4">
			<h3 class="text-xl font-bold">Judiciary Cases</h3>
			<p class="text-sm opacity-70">Disputes awaiting the Judge's verdict.</p>
			
			<wired-card elevation="1" class="p-6 bg-red-50/50 border-red-200">
				<div class="flex justify-between items-start mb-4">
					<span class="bg-red-600 text-white text-[10px] px-2 py-0.5 rounded font-bold">URGENT</span>
					<span class="text-[10px] opacity-50">Case #882</span>
				</div>
				<h4 class="font-bold mb-2">Double-Spend Allegation</h4>
				<p class="text-sm mb-4">User "Phantom Fox" accused of using a burned Moval code twice.</p>
				<wired-button class="w-full">View Evidence</wired-button>
			</wired-card>

			<wired-card elevation="1" class="p-6 bg-white border-gray-200 opacity-60">
				<div class="flex justify-between items-start mb-4">
					<span class="bg-green-600 text-white text-[10px] px-2 py-0.5 rounded font-bold">RESOLVED</span>
					<span class="text-[10px] opacity-50">Case #879</span>
				</div>
				<h4 class="font-bold mb-2">Gossip Spam</h4>
				<p class="text-sm">Verdict: Temporary phantom alias ban for 48h.</p>
			</wired-card>
		</div>
	</div>
</div>
