<script>
	import '../app.css';
	import { onMount, onDestroy } from 'svelte';
	import { browser } from '$app/environment';
	import { onNavigate } from '$app/navigation';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import Topbar from '$lib/components/Topbar.svelte';
	import InstallBanner from '$lib/components/InstallBanner.svelte';
	import NotificationBanner from '$lib/components/NotificationBanner.svelte';
	import { isInstalled, REQUIRE_PWA, initPwa } from '$lib/pwa';
	import { userStore, db } from '$lib/firebase/auth';
	import { ensureGlobalGang } from '$lib/storage';
	import { unreadCounts, lastSeenTimestamps, notificationsPaused } from '$lib/notifications';
	import { callStore, setCall } from '$lib/stores/call';
	import { requestNotificationPermission, onForegroundMessage } from '$lib/firebase/messaging';
	import { doc, onSnapshot, collectionGroup, query, orderBy, limit, collection, where } from 'firebase/firestore';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
    import CallOverlay from '$lib/components/CallOverlay.svelte';

    export let params = {};

	let onboarded = false;
	let loading = true;
	let unsubscribeFirestore;
    let unsubscribeGlobalMessages;
    let unsubscribeCalls;
    let activeInAppNotification = null;

	onMount(async () => {
		await import('wired-elements');
		initPwa();
		setTimeout(() => { 
			if (loading) {
				console.log("Loading safety timeout triggered");
				loading = false; 
			}
		}, 4000);
	});

	$: if (browser && $userStore) {
        setupSubscriptions();
	} else if (browser && $userStore === null) {
		cleanupSubscriptions();
		loading = false;
		onboarded = false;
	}

    async function setupSubscriptions() {
        cleanupSubscriptions();

        const userRef = doc(db, 'users', $userStore.uid);
		unsubscribeFirestore = onSnapshot(userRef, (snapshot) => {
			const data = snapshot.data();
			onboarded = snapshot.exists() && data?.onboarded;
			loading = false;

            if (onboarded) {
                ensureGlobalGang($userStore.uid).catch(e => console.error("Auto-sync failed:", e));
                if (!$notificationsPaused) {
                    requestNotificationPermission($userStore.uid);
                }
            }
		}, (err) => {
			console.warn("Firestore error (non-fatal):", err);
			loading = false;
		});

        // Global message listener
        try {
            const q = query(collectionGroup(db, 'messages'), orderBy('timestamp', 'desc'), limit(5));
            unsubscribeGlobalMessages = onSnapshot(q, (snapshot) => {
                snapshot.docChanges().forEach((change) => {
                    if (change.type === "added") {
                        const msg = change.doc.data();
                        const chatId = change.doc.ref.parent.parent.id;
                        if (msg.senderUid === $userStore.uid) return;
                        const currentChatId = $page.url.searchParams.get('id') || $page.url.pathname.split('/').pop();
                        if ($page.url.pathname.includes('/chat') && currentChatId === chatId) return;

                        unreadCounts.update(counts => ({
                            ...counts,
                            [chatId]: (counts[chatId] || 0) + 1
                        }));

                        if (!$notificationsPaused) {
                            activeInAppNotification = {
                                sender: msg.sender,
                                text: msg.type === 'text' ? (msg.decryptedText || 'New Message') : 'Sent a file'
                            };
                        }
                    }
                });
            });
        } catch (e) { console.error("Listener failed:", e); }

        // GLOBAL CALL LISTENER
        const callsQ = query(collection(db, 'calls'), where('receiverId', '==', $userStore.uid), where('status', '==', 'ringing'), limit(1));
        unsubscribeCalls = onSnapshot(callsQ, (snapshot) => {
            snapshot.docChanges().forEach(async (change) => {
                if (change.type === 'added') {
                    const data = change.doc.data();
                    setCall({ id: change.doc.id, ...data, isIncoming: true });
                }
            });
        });

        onForegroundMessage((payload) => {
            if (!$notificationsPaused) console.log("FCM Payload:", payload);
        });
    }

    function cleanupSubscriptions() {
        if (unsubscribeFirestore) { unsubscribeFirestore(); unsubscribeFirestore = null; }
        if (unsubscribeGlobalMessages) { unsubscribeGlobalMessages(); unsubscribeGlobalMessages = null; }
        if (unsubscribeCalls) { unsubscribeCalls(); unsubscribeCalls = null; }
    }

    onDestroy(() => {
        cleanupSubscriptions();
    });

	const gateRoutes = ['/login', '/onboarding', '/install-gate'];
	$: isGatePage = $page && gateRoutes.includes($page.url.pathname);

	// Navigation Guard
	$: if (browser && !loading) {
		const path = $page.url.pathname;
		if ($userStore === null) {
			if (path !== '/login') safeGoto('/login');
		} 
		else if ($userStore && !onboarded) {
			if (path !== '/onboarding') safeGoto('/onboarding');
		} 
		else if ($userStore && onboarded && REQUIRE_PWA && !$isInstalled) {
			if (path !== '/install-gate') safeGoto('/install-gate');
		}
	}

    function safeGoto(target) {
        if ($page.url.pathname !== target) {
            goto(target).catch(() => {});
        }
    }

	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<NotificationBanner 
    message={activeInAppNotification} 
    onDismiss={() => activeInAppNotification = null} 
/>

{#if $callStore}
    <CallOverlay />
{/if}

{#if loading && !isGatePage}
	<div class="h-screen w-screen flex flex-col items-center justify-center bg-[#fdf6e3] gap-4">
		<div class="animate-spin text-4xl italic font-black">Σ</div>
		<p class="text-[10px] font-black uppercase opacity-30 animate-pulse">Synchronizing Sigma Node...</p>
	</div>
{:else}
	{#if $userStore && !isGatePage}
		<div class="flex h-screen w-screen overflow-hidden bg-[#fdf6e3] text-[#586e75] font-sketch relative">
			<Sidebar />
			<div class="flex-1 flex flex-col relative overflow-hidden bg-[radial-gradient(#0000001a_1px,transparent_1px)] [background-size:20px_20px]">
				<div class="flex-1 flex flex-col relative overflow-hidden">
					<Topbar />
					<main class="flex-1 overflow-y-auto p-4 relative no-scrollbar">
						<slot />
					</main>
				</div>
			</div>
		</div>
	{:else}
		<div class="h-screen w-screen bg-[#fdf6e3] text-[#586e75] font-sketch overflow-hidden relative">
			<main class="h-full w-full overflow-y-auto no-scrollbar">
				<slot />
			</main>
			<InstallBanner />
		</div>
	{/if}
{/if}

<style>
	:global(wired-card) {
		--wired-card-background-color: white;
	}
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
	.no-scrollbar {
		-ms-overflow-style: none;
		scrollbar-width: none;
	}
</style>
