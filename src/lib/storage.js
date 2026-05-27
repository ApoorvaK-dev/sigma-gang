import { db } from './firebase/auth';
import { storage as appwriteStorage, ensureSession, APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID } from './appwrite';
import { ID } from 'appwrite';
import { collection, addDoc, serverTimestamp, doc, updateDoc, arrayUnion, arrayRemove, deleteDoc, getDocs, query, setDoc, getDoc, where, writeBatch } from 'firebase/firestore';

const APPWRITE_BUCKET_ID = import.meta.env.VITE_APPWRITE_BUCKET_ID; 

/**
 * UPLOAD TO APPWRITE STORAGE
 */
export async function uploadMediaToVault(blob, filename) {
    await ensureSession();
    try {
        const file = new File([blob], filename, { type: blob.type });
        const response = await appwriteStorage.createFile(APPWRITE_BUCKET_ID, ID.unique(), file);
        return {
            fileUrl: `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${response.$id}/view?project=${APPWRITE_PROJECT_ID}`,
            fileId: response.$id
        };
    } catch (err) {
        console.error("Appwrite Upload Error:", err);
        throw err;
    }
}

/**
 * DOWNLOAD FROM URL
 */
export async function downloadFromDrive(url) {
    try {
        const response = await fetch(url, {
            mode: 'cors',
            credentials: 'include',
            headers: { 'X-Appwrite-Project': APPWRITE_PROJECT_ID }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}: Failed to fetch media.`);
        return await response.blob();
    } catch (err) {
        console.error("Download error:", err);
        throw err;
    }
}

/**
 * FAST MESSAGE SYNC
 */
export async function sendSecureMessage(chatId, messageMetadata, cryptoMetadata) {
    const messagesRef = collection(db, 'chats', chatId, 'messages');
    const msgDoc = await addDoc(messagesRef, {
        ...messageMetadata,
        key: cryptoMetadata.key,
        iv: cryptoMetadata.iv,
        timestamp: serverTimestamp(),
        deletedBy: []
    });
    return msgDoc.id;
}

/**
 * DELETE FOR EVERYONE
 */
export async function deleteForEveryone(chatId, msgId) {
    const msgRef = doc(db, 'chats', chatId, 'messages', msgId);
    await updateDoc(msgRef, {
        deletedForEveryone: true,
        encryptedText: null,
        encryptedCaption: null,
        fileUrl: null
    });
}

/**
 * DELETE FOR ME
 */
export async function deleteForMe(chatId, msgId, userId) {
    const msgRef = doc(db, 'chats', chatId, 'messages', msgId);
    await updateDoc(msgRef, { deletedBy: arrayUnion(userId) });
}

/**
 * DELETE PERMANENTLY (Sigma only)
 */
export async function deletePermanently(chatId, msgId, fileId = null) {
    if (fileId) {
        try {
            await ensureSession();
            await appwriteStorage.deleteFile(APPWRITE_BUCKET_ID, fileId);
        } catch (e) { console.warn("File deletion failed:", e); }
    }
    await deleteDoc(doc(db, 'chats', chatId, 'messages', msgId));
}

/**
 * DELETE ALL MESSAGES (Sigma only)
 */
export async function deleteAllMessages(chatId) {
    const messagesRef = collection(db, 'chats', chatId, 'messages');
    const snapshot = await getDocs(messagesRef);
    const batch = writeBatch(db);
    snapshot.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
}

/**
 * ENSURE GLOBAL GANG GROUP
 */
export async function ensureGlobalGang(userId) {
    const gangId = 'gang';
    const chatRef = doc(db, 'chats', gangId);
    const snap = await getDoc(chatRef);
    if (!snap.exists()) {
        await setDoc(chatRef, {
            name: 'GANG',
            type: 'global',
            members: [userId],
            admins: [userId],
            createdAt: serverTimestamp()
        });
    } else {
        await updateDoc(chatRef, { members: arrayUnion(userId) });
    }
    return gangId;
}

/**
 * SYNC ALL USERS TO GANG (Sigma only)
 */
export async function syncAllUsersToGang() {
    const usersSnap = await getDocs(collection(db, 'users'));
    const allUserIds = usersSnap.docs.map(d => d.id);
    const chatRef = doc(db, 'chats', 'gang');
    await updateDoc(chatRef, { members: allUserIds });
}

/**
 * PURGE ALL GROUPS EXCEPT GANG (Sigma only)
 */
export async function purgeLegacyGroups() {
    const chatsSnap = await getDocs(collection(db, 'chats'));
    const batch = writeBatch(db);
    chatsSnap.docs.forEach(doc => {
        if (doc.id !== 'gang' && doc.data().type !== 'dm') {
            batch.delete(doc.ref);
        }
    });
    await batch.commit();
}

/**
 * GENERATE INVITE LINK
 */
export async function generateInvite(chatId) {
    const inviteId = Math.random().toString(36).substring(2, 10);
    await setDoc(doc(db, 'invites', inviteId), {
        chatId,
        createdAt: serverTimestamp()
    });
    return inviteId;
}

/**
 * JOIN GROUP VIA INVITE
 */
export async function joinGroup(inviteId, userId) {
    const inviteDoc = await getDoc(doc(db, 'invites', inviteId));
    if (!inviteDoc.exists()) throw new Error("Invalid or expired invite.");
    const { chatId } = inviteDoc.data();
    const chatRef = doc(db, 'chats', chatId);
    const chatSnap = await getDoc(chatRef);
    if (chatSnap.exists() && chatSnap.data().blocked?.includes(userId)) {
        throw new Error("You are blocked from this group.");
    }
    await updateDoc(chatRef, { members: arrayUnion(userId) });
    return chatId;
}

/**
 * START GROUP MEETING
 */
export async function startMeeting(chatId, creatorUid, type = 'voice') {
    const meetingRef = doc(db, 'meetings', chatId);
    await setDoc(meetingRef, {
        chatId,
        creatorUid,
        type,
        status: 'active',
        startedAt: serverTimestamp(),
        participants: [creatorUid]
    });
    return chatId;
}

/**
 * END GROUP MEETING
 */
export async function endMeeting(chatId) {
    const meetingRef = doc(db, 'meetings', chatId);
    await updateDoc(meetingRef, { status: 'ended' });
}

export async function createGroup(name, creatorUid) {
    const id = name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now().toString(36);
    await setDoc(doc(db, 'chats', id), {
        name: name,
        type: 'group',
        createdAt: serverTimestamp(),
        members: [creatorUid],
        admins: [creatorUid],
        blocked: []
    });
    return id;
}

export async function promoteAdmin(chatId, userId) {
    await updateDoc(doc(db, 'chats', chatId), { admins: arrayUnion(userId) });
}

export async function removeMember(chatId, userId) {
    await updateDoc(doc(db, 'chats', chatId), {
        members: arrayRemove(userId),
        admins: arrayRemove(userId)
    });
}

export async function blockUser(chatId, userId) {
    await updateDoc(doc(db, 'chats', chatId), {
        blocked: arrayUnion(userId),
        members: arrayRemove(userId),
        admins: arrayRemove(userId)
    });
}

export async function leaveGroup(chatId, userId) {
    await updateDoc(doc(db, 'chats', chatId), {
        members: arrayRemove(userId),
        admins: arrayRemove(userId)
    });
}

export async function blockDM(targetUid, userId) {
    await updateDoc(doc(db, 'users', userId), { blockedDMs: arrayUnion(targetUid) });
}
