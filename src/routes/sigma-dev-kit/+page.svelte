<script>
    import { onMount } from 'svelte';
    import { userStore, db } from '$lib/firebase/auth';
    import { storage as appwriteStorage, ensureSession } from '$lib/appwrite';
    import { collection, getDocs, doc, deleteDoc, setDoc, getDoc, query, limit } from 'firebase/firestore';
    import { Database, ShieldAlert, Terminal, Box, Trash2, Save, Eye, Lock, RefreshCw, Smartphone, HardDrive, ExternalLink } from 'lucide-svelte';
    import { fade, slide } from 'svelte/transition';

    export let params = {};

    let isAuthenticated = false;
    let authStep = 'loading';
    let password = "";
    const BUCKET_ID = import.meta.env.VITE_APPWRITE_BUCKET_ID;
    
    // DB State
    let activeTab = 'firestore';
    let collections = ['users', 'chats', 'calls', 'invites', 'config'];
    let selectedCollection = 'users';
    let documents = [];
    let sqlQuery = "";
    let sqlResult = "";
    let isSigma = false;
    let isLoading = false;

    // Storage State
    let files = [];

    // Table view keys
    let tableKeys = [];

    onMount(async () => {
        if (!$userStore) {
            authStep = 'denied';
            return;
        }

        try {
            const userSnap = await getDoc(doc(db, 'users', $userStore.uid));
            if (userSnap.exists() && userSnap.data().username === 'sigma') {
                isSigma = true;
                authStep = 'password';
            } else {
                authStep = 'denied';
            }
        } catch (e) {
            authStep = 'denied';
        }
    });

    async function checkAuth() {
        isLoading = true;
        try {
            const keySnap = await getDoc(doc(db, 'config', 'terminal_access'));
            const masterKey = keySnap.exists() ? keySnap.data().key : "2208320063";

            if (password === masterKey) {
                isAuthenticated = true;
                authStep = 'granted';
                loadCollection(selectedCollection);
            } else {
                alert("ACCESS DENIED: CRYPTOGRAPHIC MISMATCH");
            }
        } catch (e) {
            alert("SECURE CONFIG UNAVAILABLE: " + e.message);
        } finally {
            isLoading = false;
        }
    }

    async function loadCollection(name) {
        isLoading = true;
        activeTab = 'firestore';
        selectedCollection = name;
        const snap = await getDocs(query(collection(db, name), limit(50)));
        documents = snap.docs.map(d => ({ id: d.id, data: d.data(), editing: false }));
        
        const keys = new Set();
        documents.forEach(doc => Object.keys(doc.data).forEach(k => keys.add(k)));
        tableKeys = Array.from(keys);
        isLoading = false;
    }

    async function loadStorageFiles() {
        isLoading = true;
        activeTab = 'storage';
        try {
            await ensureSession();
            const response = await appwriteStorage.listFiles(BUCKET_ID);
            files = response.files;
        } catch (e) {
            alert("Storage Access Failed: " + e.message);
        } finally {
            isLoading = false;
        }
    }

    async function deleteFile(fileId) {
        if (!confirm("🚨 PERMANENTLY WIPE FILE FROM CLOUD?")) return;
        try {
            await appwriteStorage.deleteFile(BUCKET_ID, fileId);
            files = files.filter(f => f.$id !== fileId);
        } catch (e) { alert(e.message); }
    }

    async function handleDelete(id) {
        if (!confirm("🚨 DESTROY RECORD?")) return;
        await deleteDoc(doc(db, selectedCollection, id));
        documents = documents.filter(d => d.id !== id);
    }

    async function handleUpdate(docObj) {
        try {
            await setDoc(doc(db, selectedCollection, docObj.id), docObj.data);
            docObj.editing = false;
            documents = [...documents];
        } catch (e) { alert(e.message); }
    }

    function truncate(str, len = 20) {
        if (!str) return "-";
        const s = typeof str === 'object' ? JSON.stringify(str) : String(str);
        return s.length > len ? s.substring(0, len) + "..." : s;
    }

    function formatSize(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

</script>

<div class="h-full w-full bg-[#0a0b10] text-[#00ff41] font-mono selection:bg-[#00ff41] selection:text-black overflow-hidden flex flex-col">
    
    {#if authStep === 'loading'}
        <div class="flex-1 flex flex-col items-center justify-center gap-4">
            <RefreshCw class="animate-spin" size={48} />
            <p class="animate-pulse uppercase tracking-[0.5em]">Establishing Secure Link...</p>
        </div>
    {:else if authStep === 'denied'}
        <div class="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-6">
            <ShieldAlert size={80} class="text-red-500" />
            <h1 class="text-3xl font-black text-red-500 uppercase italic flex items-center gap-3 justify-center"><Terminal /> Authority Mismatch</h1>
            <p class="text-red-400/60 max-w-md">Your credentials do not match the SIGMA node signature. This incident has been logged.</p>
        </div>
    {:else if authStep === 'password' && !isAuthenticated}
        <div class="flex-1 flex flex-col items-center justify-center p-6" in:fade>
            <div class="w-full max-w-md p-8 border-2 border-[#00ff41] shadow-[0_0_30px_rgba(0,255,65,0.2)] bg-black/80 space-y-8 relative overflow-hidden">
                <div class="absolute top-0 left-0 w-full h-1 bg-[#00ff41] animate-pulse"></div>
                <div class="text-center space-y-2">
                    <Lock size={40} class="mx-auto mb-4" />
                    <h1 class="text-2xl font-black uppercase tracking-[0.2em]">SIGMA DEV KIT</h1>
                    <p class="text-[10px] text-[#00ff41]/50 italic">ENCRYPTED KERNEL ACCESS</p>
                </div>

                <div class="space-y-4">
                    <div class="space-y-1">
                        <label class="text-[9px] uppercase font-bold opacity-50">Master Decryption Key</label>
                        <input 
                            type="password" 
                            bind:value={password} 
                            placeholder="••••••••" 
                            class="w-full bg-black/50 border-b-2 border-[#00ff41]/30 p-4 text-center text-2xl tracking-[0.5em] outline-none focus:border-[#00ff41] transition-all"
                            on:keydown={(e) => e.key === 'Enter' && checkAuth()}
                        />
                    </div>
                    <button 
                        on:click={checkAuth} 
                        disabled={isLoading}
                        class="w-full py-4 bg-[#00ff41] text-black font-black uppercase tracking-widest hover:bg-[#00cc33] active:scale-[0.98] transition-all disabled:opacity-50"
                    >
                        {isLoading ? 'DECRYPTING...' : 'INITIATE ACCESS'}
                    </button>
                </div>
            </div>
        </div>
    {:else if isAuthenticated}
        <!-- MAIN TERMINAL UI -->
        <header class="p-4 border-b border-[#00ff41]/30 flex flex-wrap justify-between items-center gap-4 bg-black/40">
            <div class="flex items-center gap-3">
                <div class="p-2 bg-[#00ff41] text-black rounded"><Terminal size={20} /></div>
                <div>
                    <h1 class="text-lg font-black uppercase italic tracking-tighter">SIGMA AUTHORITY NODE <span class="text-xs font-normal opacity-50 ml-2">v2.1-FULL_STACK</span></h1>
                    <div class="flex items-center gap-2 text-[8px] uppercase">
                        <div class="w-1.5 h-1.5 bg-[#00ff41] rounded-full animate-ping"></div>
                        <span>Status: Uplink Verified</span>
                        <Smartphone size={10} class="ml-2" /> <span>Mobile Optimized</span>
                    </div>
                </div>
            </div>
            <div class="flex gap-1 overflow-x-auto no-scrollbar">
                <button on:click={() => loadCollection(selectedCollection)} class="px-3 py-1.5 text-[10px] border {activeTab === 'firestore' ? 'bg-[#00ff41] text-black' : 'border-[#00ff41]/40 text-[#00ff41]'} font-bold">FIRESTORE</button>
                <button on:click={loadStorageFiles} class="px-3 py-1.5 text-[10px] border {activeTab === 'storage' ? 'bg-[#00ff41] text-black' : 'border-[#00ff41]/40 text-[#00ff41]'} font-bold">STORAGE</button>
                <button on:click={() => activeTab = 'sql'} class="px-3 py-1.5 text-[10px] border {activeTab === 'sql' ? 'bg-[#00ff41] text-black' : 'border-[#00ff41]/40 text-[#00ff41]'} font-bold">SQL_INJECT</button>
            </div>
        </header>

        <main class="flex-1 flex flex-col md:flex-row overflow-hidden">
            {#if activeTab === 'firestore'}
                <!-- Sidebar / Collections -->
                <aside class="w-full md:w-48 border-b md:border-b-0 md:border-r border-[#00ff41]/20 p-2 overflow-x-auto md:overflow-y-auto no-scrollbar flex md:flex-col gap-1 shrink-0">
                    <h2 class="hidden md:block text-[9px] font-bold uppercase opacity-30 px-2 py-3">Collections</h2>
                    {#each (collections || []) as col}
                        <button 
                            on:click={() => loadCollection(col)}
                            class="px-4 py-2 md:w-full text-left text-[10px] border {selectedCollection === col && activeTab === 'firestore' ? 'bg-[#00ff41]/10 border-[#00ff41]' : 'border-transparent opacity-60'} hover:bg-[#00ff41]/5 whitespace-nowrap transition-all flex items-center gap-2"
                        >
                            <Box size={12} /> {col.toUpperCase()}
                        </button>
                    {/each}
                </aside>

                <div class="flex-1 overflow-hidden flex flex-col">
                    <div class="flex-1 overflow-auto p-4 no-scrollbar">
                        <div class="min-w-full inline-block align-middle">
                            <table class="min-w-full border-collapse">
                                <thead>
                                    <tr class="border-b border-[#00ff41]/30">
                                        <th class="p-3 text-left text-[10px] font-black uppercase tracking-widest sticky left-0 bg-[#0a0b10] z-10 border-r border-[#00ff41]/10">ID_NODE</th>
                                        {#each (tableKeys || []) as key}
                                            <th class="p-3 text-left text-[10px] font-black uppercase tracking-widest opacity-60 min-w-[120px]">{key}</th>
                                        {/each}
                                        <th class="p-3 text-right text-[10px] font-black uppercase sticky right-0 bg-[#0a0b10] z-10">CMD</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-[#00ff41]/10">
                                    {#each (documents || []) as docObj}
                                        <tr class="hover:bg-[#00ff41]/5 transition-colors group">
                                            <td class="p-3 text-[10px] font-bold whitespace-nowrap sticky left-0 bg-[#0a0b10] group-hover:bg-[#0f1215] z-10 border-r border-[#00ff41]/10">{docObj.id}</td>
                                            {#each (tableKeys || []) as key}
                                                <td class="p-3 text-[10px] opacity-80 whitespace-nowrap max-w-[200px] truncate">
                                                    {truncate(docObj.data[key])}
                                                </td>
                                            {/each}
                                            <td class="p-3 text-right sticky right-0 bg-[#0a0b10] group-hover:bg-[#0f1215] z-10">
                                                <div class="flex justify-end gap-2">
                                                    <button on:click={() => docObj.editing = !docObj.editing} class="p-1 hover:text-white transition-colors" title="Edit Raw"><Eye size={14} /></button>
                                                    <button on:click={() => handleDelete(docObj.id)} class="p-1 text-red-500 hover:text-red-300 transition-colors"><Trash2 size={14} /></button>
                                                </div>
                                            </td>
                                        </tr>

                                        {#if docObj.editing}
                                            <tr>
                                                <td colspan={tableKeys.length + 2} class="p-0">
                                                    <div class="bg-black/60 p-4 space-y-4 border-l-4 border-[#00ff41]" transition:slide>
                                                        <div class="flex justify-between items-center">
                                                            <span class="text-[10px] font-bold">RAW EDITOR: {docObj.id}</span>
                                                            <button on:click={() => docObj.editing = false} class="text-[10px] opacity-50 hover:opacity-100">CLOSE</button>
                                                        </div>
                                                        <textarea 
                                                            class="w-full h-48 bg-black border border-[#00ff41]/30 p-4 text-xs outline-none focus:border-[#00ff41] leading-relaxed"
                                                            value={JSON.stringify(docObj.data, null, 2)}
                                                            on:input={(e) => {
                                                                try { docObj.data = JSON.parse(e.target.value); } catch(err) {}
                                                            }}
                                                        ></textarea>
                                                        <button on:click={() => handleUpdate(docObj)} class="px-6 py-2 bg-[#00ff41] text-black font-black uppercase text-[10px] hover:bg-white transition-all flex items-center gap-2">
                                                            <Save size={14} /> COMMIT DATA TO CLOUD
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        {/if}
                                    {/each}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            {:else if activeTab === 'storage'}
                <div class="flex-1 overflow-hidden flex flex-col p-4 space-y-4">
                    <div class="flex justify-between items-center">
                        <h2 class="text-xl font-bold uppercase italic flex items-center gap-2"><HardDrive /> Appwrite Vault Files</h2>
                        <span class="text-[10px] opacity-50 uppercase">Bucket ID: {BUCKET_ID}</span>
                    </div>

                    <div class="flex-1 overflow-auto no-scrollbar border border-[#00ff41]/20">
                        <table class="w-full border-collapse">
                            <thead class="sticky top-0 bg-[#0a0b10] z-10 border-b border-[#00ff41]/30">
                                <tr>
                                    <th class="p-4 text-left text-[10px] uppercase tracking-widest font-black">File_Name</th>
                                    <th class="p-4 text-left text-[10px] uppercase tracking-widest font-black opacity-60">Mime_Type</th>
                                    <th class="p-4 text-left text-[10px] uppercase tracking-widest font-black opacity-60">Size</th>
                                    <th class="p-4 text-right text-[10px] uppercase tracking-widest font-black">Actions</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-[#00ff41]/10">
                                {#each (files || []) as file}
                                    <tr class="hover:bg-[#00ff41]/5 transition-colors">
                                        <td class="p-4 text-[11px] font-bold">{file.name}</td>
                                        <td class="p-4 text-[10px] opacity-60">{file.mimeType}</td>
                                        <td class="p-4 text-[10px] opacity-60">{formatSize(file.sizeOriginal)}</td>
                                        <td class="p-4 text-right">
                                            <div class="flex justify-end gap-3">
                                                <!-- Generate a generic view link -->
                                                <a href="{import.meta.env.VITE_APPWRITE_ENDPOINT}/storage/buckets/{BUCKET_ID}/files/{file.$id}/view?project={import.meta.env.VITE_APPWRITE_PROJECT_ID}" target="_blank" class="p-1 hover:text-white transition-colors" title="View File"><ExternalLink size={16} /></a>
                                                <button on:click={() => deleteFile(file.$id)} class="p-1 text-red-500 hover:text-red-300 transition-colors" title="Delete File"><Trash2 size={16} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                {/each}
                            </tbody>
                        </table>
                    </div>
                </div>
            {:else}
                <!-- SQL Tab -->
                <div class="flex-1 p-6 space-y-6 overflow-y-auto no-scrollbar" in:fade>
                    <div class="p-4 border-2 border-red-500/30 bg-red-500/5 text-red-500 flex items-center gap-4">
                        <ShieldAlert size={32} />
                        <div>
                            <p class="text-xs font-black uppercase">Direct Injection Terminal</p>
                            <p class="text-[9px] opacity-70">Warning: SQL emulation bypasses Firestore safety rules. Logic errors will result in node failure.</p>
                        </div>
                    </div>

                    <div class="space-y-4">
                        <div class="relative">
                            <Terminal size={14} class="absolute top-4 left-4 opacity-30" />
                            <textarea 
                                bind:value={sqlQuery}
                                placeholder="SELECT * FROM users WHERE access_level = 'SIGMA'..."
                                class="w-full h-32 bg-black border border-[#00ff41]/30 p-4 pl-12 outline-none focus:border-[#00ff41] text-lg text-[#00ff41] placeholder:opacity-20"
                            ></textarea>
                        </div>
                        <button class="px-10 py-3 bg-[#00ff41] text-black font-black uppercase tracking-widest hover:bg-white transition-all">EXECUTE_NODE_COMMAND</button>
                    </div>

                    <div class="bg-black/80 border border-[#00ff41]/20 p-4 min-h-[300px] overflow-auto">
                        <pre class="text-[10px] leading-relaxed opacity-70 italic">// Output Stream Pending Execution...</pre>
                    </div>
                </div>
            {/if}
        </main>
    {/if}

    <footer class="p-2 border-t border-[#00ff41]/10 bg-black flex justify-between items-center text-[8px] uppercase tracking-widest opacity-40">
        <span>© 2026 SIGMA_OS KERNEL</span>
        <span>LATENCY: 24ms // UPLINK: STABLE</span>
    </footer>
</div>

<style>
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    
    :global(body) {
        background-color: #0a0b10 !important;
    }

    table tr td, table tr th {
        transition: background-color 0.2s;
    }

    .sticky {
        position: sticky;
        z-index: 5;
    }
</style>
