<script>
	import { onMount, onDestroy } from 'svelte';
	import { fade, fly, scale, slide } from 'svelte/transition';
	import { Trophy, Gamepad2, RotateCcw, Brain, CheckCircle2, XCircle, Zap, Target } from 'lucide-svelte';

	export let params = {};

	let activeGame = null; // 'wordle', 'aim'
	
	// WORDLE STATE
	const TARGET_WORD = "SIGMA";
	let guesses = Array(6).fill("");
	let currentGuess = 0;
	let wordleStatus = 'playing';

	// AIM TRAINER STATE
	let aimScore = 0;
	let timeLeft = 30;
	let targetPos = { x: 50, y: 50 };
	let isAiming = false;
	let aimInterval;

	function handleWordleKey(key) {
		if (wordleStatus !== 'playing') return;
		
		if (key === 'Enter') {
			if (guesses[currentGuess].length === 5) {
				if (guesses[currentGuess].toUpperCase() === TARGET_WORD) {
					wordleStatus = 'won';
				} else if (currentGuess === 5) {
					wordleStatus = 'lost';
				} else {
					currentGuess++;
				}
			}
		} else if (key === 'Backspace') {
			guesses[currentGuess] = guesses[currentGuess].slice(0, -1);
		} else if (guesses[currentGuess].length < 5 && /^[a-zA-Z]$/.test(key)) {
			guesses[currentGuess] += key.toUpperCase();
		}
	}

	function resetWordle() {
		guesses = Array(6).fill("");
		currentGuess = 0;
		wordleStatus = 'playing';
	}

	function getLetterClass(guess, index) {
		if (!guess || (guesses.indexOf(guess) === currentGuess && wordleStatus === 'playing')) return 'border-black opacity-20';
        if (guesses.indexOf(guess) > currentGuess) return 'border-black opacity-20';
		
		const char = guess[index];
		if (char === TARGET_WORD[index]) return 'bg-green-500 text-white border-green-700';
		if (TARGET_WORD.includes(char)) return 'bg-yellow-500 text-white border-yellow-700';
		return 'bg-gray-400 text-white border-gray-600 opacity-50';
	}

	function startAim() {
		aimScore = 0;
		timeLeft = 30;
		isAiming = true;
		moveTarget();
		if (aimInterval) clearInterval(aimInterval);
		aimInterval = setInterval(() => {
			timeLeft--;
			if (timeLeft <= 0) {
				clearInterval(aimInterval);
				isAiming = false;
			}
		}, 1000);
	}

	function moveTarget() {
		targetPos = {
			x: Math.random() * 80 + 10,
			y: Math.random() * 80 + 10
		};
	}

	function hitTarget() {
		if (!isAiming) return;
		aimScore++;
		moveTarget();
	}

	onDestroy(() => {
		if (aimInterval) clearInterval(aimInterval);
	});
</script>

<svelte:window on:keydown={(e) => activeGame === 'wordle' && handleWordleKey(e.key)} />

<div class="h-full flex flex-col space-y-6">
	<!-- HEADER -->
	<header class="flex justify-between items-center p-4 bg-white border-b-4 border-black">
		<div class="flex items-center gap-3">
			<Trophy class="text-[#d33682]" />
			<h1 class="text-2xl font-black uppercase italic tracking-tighter">Mini Games</h1>
		</div>
        <div class="px-3 py-1 bg-black text-white text-[10px] font-black uppercase tracking-widest">Protocol: Local-Only</div>
	</header>

	{#if !activeGame}
		<!-- SELECTOR -->
		<div class="grid grid-cols-1 md:grid-cols-2 gap-6" in:fade>
			<button on:click={() => activeGame = 'wordle'} class="group relative bg-white border-4 border-black p-8 text-center hover:-rotate-1 transition-all active:scale-95 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
				<Brain size={48} class="mx-auto mb-4 text-green-600" />
				<h2 class="text-2xl font-black uppercase italic">Sigma Wordle</h2>
				<p class="text-xs opacity-50 mt-2">Decode the 5-letter sequence.</p>
                <div class="mt-4 flex justify-center gap-2">
                    <span class="px-2 py-0.5 bg-green-100 text-green-700 text-[8px] font-black border border-green-300 uppercase">Mental</span>
                </div>
			</button>

			<button on:click={() => { activeGame = 'aim'; startAim(); }} class="group relative bg-white border-4 border-black p-8 text-center hover:rotate-1 transition-all active:scale-95 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
				<Target size={48} class="mx-auto mb-4 text-red-600" />
				<h2 class="text-2xl font-black uppercase italic">Aim Trainer</h2>
				<p class="text-xs opacity-50 mt-2">Test your neural response time.</p>
                <div class="mt-4 flex justify-center gap-2">
                    <span class="px-2 py-0.5 bg-red-100 text-red-700 text-[8px] font-black border border-red-300 uppercase">Reflex</span>
                </div>
			</button>
		</div>
	{:else if activeGame === 'wordle'}
		<div class="flex-1 flex flex-col items-center justify-center space-y-8" in:fly={{ y: 20 }}>
			<div class="w-full max-w-sm flex justify-between items-center">
				<button on:click={() => activeGame = null} class="text-[10px] font-black uppercase underline tracking-widest">← EXIT_GAME</button>
				<button on:click={resetWordle} class="p-2 border-2 border-black hover:bg-black hover:text-white transition-all"><RotateCcw size={16} /></button>
			</div>

			<div class="grid gap-2">
				{#each (guesses || []) as guess, r}
					<div class="grid grid-cols-5 gap-2">
						{#each Array(5) as _, c}
							<div class="w-12 h-12 md:w-14 md:h-14 border-2 border-black flex items-center justify-center text-2xl font-black transition-all {getLetterClass(guess, c)}">
								{guess[c] || ""}
							</div>
						{/each}
					</div>
				{/each}
			</div>

			{#if wordleStatus !== 'playing'}
				<div class="text-center space-y-4" in:scale>
					<h3 class="text-3xl font-black uppercase italic {wordleStatus === 'won' ? 'text-green-600' : 'text-red-600'}">
						{wordleStatus === 'won' ? 'DECODED' : 'FAILURE'}
					</h3>
					{#if wordleStatus === 'lost'}<p class="font-bold">WORD: {TARGET_WORD}</p>{/if}
					<button on:click={resetWordle} class="px-8 py-3 bg-black text-white font-black uppercase italic shadow-[4px_4px_0px_0px_rgba(211,54,130,1)]">Retry Protocol</button>
				</div>
			{/if}
		</div>
	{:else if activeGame === 'aim'}
		<div class="flex-1 flex flex-col items-center justify-center space-y-6" in:fade>
			<div class="w-full max-w-md flex justify-between items-center font-black text-xs tracking-widest px-2">
				<div>HITS: {aimScore}</div>
				<div class={timeLeft < 10 ? 'text-red-600 animate-pulse' : ''}>TIME: {timeLeft}S</div>
			</div>

			<div class="w-full max-w-md aspect-square bg-white border-4 border-black relative overflow-hidden cursor-crosshair">
				<div class="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#000_2px,transparent_2px)] [background-size:24px_24px]"></div>
				
				{#if isAiming}
					<button 
						on:mousedown={hitTarget}
						class="absolute w-10 h-10 bg-red-600 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all active:scale-75"
						style="left: {targetPos.x}%; top: {targetPos.y}%; transform: translate(-50%, -50%);"
					></button>
				{:else}
					<div class="absolute inset-0 flex flex-col items-center justify-center bg-white/90 z-10 text-center space-y-4" in:fade>
						<h3 class="text-4xl font-black text-red-600 uppercase italic">Session End</h3>
						<p class="text-xl font-bold">TOTAL_HITS: {aimScore}</p>
						<button on:click={startAim} class="px-8 py-3 bg-black text-white font-black uppercase italic shadow-[4px_4px_0px_0px_rgba(211,54,130,1)]">Re-Initiate</button>
					</div>
				{/if}
			</div>

            <button on:click={() => { activeGame = null; clearInterval(aimInterval); }} class="text-[10px] font-black uppercase underline tracking-widest">← EXIT_GAME</button>
		</div>
	{/if}
</div>

<style>
	.no-scrollbar::-webkit-scrollbar { display: none; }
	.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
