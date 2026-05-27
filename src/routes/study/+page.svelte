<script>
	export let params = {};
	let notes = "";
	let quiz = null;
	let score = 0;
	let submitted = false;

	function generateQuiz() {
		// Mock AI processing
		quiz = [
			{ q: "What is the main topic of your notes?", a: ["Tech", "History", "Math"], correct: 0 },
			{ q: "What is 1 Moval equal to?", a: ["₹10", "₹1", "₹5"], correct: 1 }
		];
	}

	function submitQuiz() {
		score = 2; // Perfect score mock
		submitted = true;
		// In production: trigger Moval deposit logic here
	}
</script>

<div class="space-y-6 max-w-4xl mx-auto">
	<h2 class="text-3xl font-bold underline decoration-wavy decoration-[#cb4b16]">Study Tools</h2>
	
	{#if !quiz}
		<div class="space-y-4">
			<p class="text-lg">Paste your notes here to generate a revision quiz. Get 100% to earn <span class="font-bold text-[#cb4b16]">5 m</span>.</p>
			<wired-textarea value={notes} on:input={(e) => notes = e.target.value} rows="10" placeholder="Paste your study notes or textbook text..."></wired-textarea>
			<wired-button on:click={generateQuiz} class="w-full h-12">Generate Quiz</wired-button>
		</div>
	{:else if !submitted}
		<div class="space-y-8">
			{#each (quiz || []) as item, i}
				<div class="space-y-3">
					<p class="text-xl font-bold">{i+1}. {item.q}</p>
					<div class="grid grid-cols-1 gap-2">
						{#each (item.a || []) as choice}
							<wired-button class="text-left justify-start">{choice}</wired-button>
						{/each}
					</div>
				</div>
			{/each}
			<wired-button on:click={submitQuiz} class="w-full bg-[#cb4b16] text-white">Submit Answers</wired-button>
		</div>
	{:else}
		<wired-card elevation="3" class="p-12 text-center space-y-4 bg-green-50">
			<h3 class="text-5xl font-bold text-green-700">PERFECT!</h3>
			<p class="text-2xl">You scored {score}/{quiz.length}</p>
			<div class="p-4 bg-white border-2 border-dashed border-green-700 inline-block rotate-2">
				<span class="text-xl font-bold text-[#cb4b16]">+5 Moval Deposited</span>
			</div>
			<div class="pt-8">
				<wired-button on:click={() => { quiz = null; submitted = false; notes = ""; }}>Study More</wired-button>
			</div>
		</wired-card>
	{/if}
</div>

<style>
	:global(wired-textarea) {
		width: 100%;
		--wired-textarea-background-color: white;
	}
</style>
