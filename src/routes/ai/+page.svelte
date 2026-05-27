<script>
	export let params = {};
	let chat = [];
	let input = "";

	function sendMessage() {
		if (!input) return;
		chat = [...chat, { role: 'user', text: input }];
		// Mock Kilocode API response
		setTimeout(() => {
			chat = [...chat, { role: 'assistant', text: "I'm processing your request via Kilocode AI gateway..." }];
		}, 800);
		input = "";
	}
</script>

<div class="flex flex-col h-full space-y-4">
	<div class="flex justify-between items-center">
		<h2 class="text-3xl font-bold underline decoration-wavy decoration-[#6c71c4]">Intelligence AI</h2>
		<div class="flex items-center gap-2">
			<div class="w-2 h-2 bg-green-500 rounded-full"></div>
			<span class="text-[10px] font-bold uppercase opacity-60">Kilocode Provider Active</span>
		</div>
	</div>

	<div class="flex-1 overflow-y-auto space-y-4 pr-2">
		{#each (chat || []) as msg}
			<div class="flex {msg.role === 'user' ? 'justify-end' : 'justify-start'}">
				<wired-card elevation={msg.role === 'user' ? 1 : 2} 
					class="p-4 max-w-[80%] {msg.role === 'user' ? 'bg-blue-50' : 'bg-white'}">
					<p class="text-lg">{msg.text}</p>
				</wired-card>
			</div>
		{/each}
	</div>

	<div class="flex gap-2 items-center pt-4 border-t-2 border-dashed border-gray-200">
		<wired-input value={input} on:input={(e) => input = e.target.value} placeholder="Ask the Intelligence Agent..." class="flex-1"></wired-input>
		<wired-button on:click={sendMessage} class="h-10 px-6">Ask</wired-button>
	</div>
</div>

<style>
	:global(wired-input) {
		width: 100%;
	}
</style>
