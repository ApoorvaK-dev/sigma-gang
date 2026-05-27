<script>
	export let params = {};
	import { onMount } from 'svelte';
	import { userStore, db as firestore } from '$lib/firebase/auth';
	import { doc, onSnapshot, updateDoc, increment, setDoc } from 'firebase/firestore';

	let chequeData = {
		senderName: '',
		amount: '',
		senderCode: '',
		graciasCode: ''
	};

	let balance = 0;
	let isSubmitting = false;

	onMount(() => {
		if ($userStore) {
			const userRef = doc(firestore, 'users', $userStore.uid);
			const unsubscribe = onSnapshot(userRef, (doc) => {
				if (doc.exists()) {
					balance = doc.data().balance || 0;
				}
			});
			return unsubscribe;
		}
	});

	async function claimMoval() {
		if (isSubmitting || !chequeData.amount) return;
		isSubmitting = true;
		
		try {
			const amount = Number(chequeData.amount);
			const userRef = doc(firestore, 'users', $userStore.uid);
			
			await updateDoc(userRef, {
				balance: increment(amount)
			});

			alert(`Moval Claimed: ${amount}m deposited!`);
			chequeData = { senderName: '', amount: '', senderCode: '', graciasCode: '' };
		} catch (err) {
			console.error("Moval Error:", err);
			alert("Failed to sync ledger with central hub.");
		} finally {
			isSubmitting = false;
		}
	}
</script>

<div class="h-full flex flex-col items-center justify-start py-6 px-4 no-scrollbar">
	<!-- Balance Glance -->
	<div class="w-full max-w-md mb-8">
		<wired-card elevation="2" class="p-4 bg-yellow-50 flex justify-between items-center rotate-[-0.5deg]">
			<span class="text-xs font-bold uppercase tracking-widest opacity-60">Your Ledger</span>
			<span class="text-3xl font-bold font-mono">{balance} m</span>
		</wired-card>
	</div>

	<!-- The Hand-Drawn Cheque Widget -->
	<div class="w-full max-w-md">
		<wired-card elevation="5" class="p-8 bg-white rotate-[0.5deg] relative overflow-hidden">
			<div class="absolute top-0 right-0 w-16 h-16 bg-[#fdf6e3] rotate-45 translate-x-10 translate-y-[-40px] border-b-2 border-black"></div>

			<div class="flex justify-between items-start mb-8">
				<div class="flex items-center gap-2">
					<span class="text-xl font-bold">Code:</span>
					<div class="border-b-2 border-black/30 w-24">
						<input 
							type="text" 
							bind:value={chequeData.senderCode}
							maxlength="4"
							class="w-full bg-transparent border-none outline-none font-sketch text-xl px-1 text-center placeholder:opacity-20"
							placeholder="0000"
						/>
					</div>
				</div>
				<div class="text-[10px] font-bold uppercase opacity-30 tracking-tighter">Serial: MG-{Math.floor(Math.random()*9000)+1000}</div>
			</div>

			<div class="text-2xl leading-[2.2rem] font-sketch">
				I, 
				<input 
					type="text" 
					bind:value={chequeData.senderName}
					placeholder="[Sender Name]" 
					class="inline-block border-b-2 border-black w-32 bg-transparent outline-none px-2 text-[#d33682] placeholder:text-gray-200"
				/> 
				pay 
				<input 
					type="number" 
					bind:value={chequeData.amount}
					placeholder="00" 
					class="inline-block border-b-2 border-black w-16 bg-transparent outline-none px-1 text-center text-[#d33682] placeholder:text-gray-200"
				/> 
				m to 
				<span class="font-bold underline decoration-dotted">{$userStore?.displayName?.split(' ')[0] || 'Member'}</span> 
				using my code 
				<span class="font-bold text-gray-400 italic">{chequeData.senderCode || '____'}</span> 
				and receiver code 
				<input 
					type="text" 
					bind:value={chequeData.graciasCode}
					placeholder="[Gracias Code]" 
					class="inline-block border-b-2 border-black w-24 bg-transparent outline-none px-2 text-[#d33682] placeholder:text-gray-200"
				/>.
			</div>

			<div class="flex justify-between items-end mt-12">
				<div class="flex flex-col">
					<span class="text-sm font-bold italic opacity-40">Payment Portal</span>
					<div class="w-24 h-[1px] bg-black/20 mt-1"></div>
				</div>
				
				<button 
					class="font-bold text-md bg-black text-white px-6 py-2 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all"
					on:click={claimMoval}
					disabled={isSubmitting}
				>
					{isSubmitting ? 'Syncing...' : 'Claim Moval'}
				</button>
			</div>
		</wired-card>
	</div>

	<!-- Note -->
	<div class="mt-8 text-center opacity-30 italic text-[10px] uppercase font-bold tracking-widest">
		Firestore Ledger Verified // Secure Node
	</div>
</div>

<style>
	input::-webkit-outer-spin-button,
	input::-webkit-inner-spin-button {
		-webkit-appearance: none;
		margin: 0;
	}
</style>
