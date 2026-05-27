import { db } from './firebase/auth';
import { collection, doc, setDoc, onSnapshot, updateDoc, addDoc, serverTimestamp, getDoc } from 'firebase/firestore';

const servers = {
    iceServers: [
        { urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] },
    ],
    iceCandidatePoolSize: 10,
};

export class CallEngine {
    constructor(onDisconnect = () => {}) {
        this.pc = new RTCPeerConnection(servers);
        this.localStream = null;
        this.remoteStream = null;
        this.currentCallId = null;
        this.unsubscribeSignaling = null;
        this.onDisconnect = onDisconnect;
    }

    async initMedia(type = 'video') {
        try {
            this.localStream = await navigator.mediaDevices.getUserMedia({
                video: type === 'video' ? {
                    width: { ideal: 640 },
                    height: { ideal: 360 },
                    frameRate: { ideal: 24 }
                } : false,
                audio: true
            });
            this.remoteStream = new MediaStream();

            this.localStream.getTracks().forEach((track) => {
                this.pc.addTrack(track, this.localStream);
            });

            this.pc.ontrack = (event) => {
                event.streams[0].getTracks().forEach((track) => {
                    this.remoteStream.addTrack(track);
                });
            };

            // WhatsApp Style: Adaptive bitrate/quality
            const senders = this.pc.getSenders();
            senders.forEach(sender => {
                if (sender.track.kind === 'video') {
                    const parameters = sender.getParameters();
                    if (!parameters.encodings) parameters.encodings = [{}];
                    // Prioritize framerate over resolution for stability
                    parameters.degradationPreference = 'maintain-framerate';
                    sender.setParameters(parameters);
                }
            });

            return { local: this.localStream, remote: this.remoteStream };
        } catch (e) {
            console.error("Media init failed:", e);
            throw e;
        }
    }

    async createCall(receiverId, callerId, callerName, type = 'voice') {
        const callDoc = doc(collection(db, 'calls'));
        this.currentCallId = callDoc.id;

        this.pc.onicecandidate = (event) => {
            event.candidate && addDoc(collection(callDoc, 'callerCandidates'), event.candidate.toJSON());
        };

        const offerDescription = await this.pc.createOffer();
        await this.pc.setLocalDescription(offerDescription);

        await setDoc(callDoc, {
            offer: { sdp: offerDescription.sdp, type: offerDescription.type },
            callerId,
            callerName,
            receiverId,
            status: 'ringing',
            type,
            timestamp: serverTimestamp()
        });

        // Listen for Answer
        this.unsubscribeSignaling = onSnapshot(callDoc, (snapshot) => {
            const data = snapshot.data();
            if (!this.pc.currentRemoteDescription && data?.answer) {
                this.pc.setRemoteDescription(new RTCSessionDescription(data.answer));
            }
            if (data?.status === 'declined' || data?.status === 'ended') {
                this.cleanup();
                this.onDisconnect();
            }
        });

        // Listen for Receiver ICE candidates
        onSnapshot(collection(callDoc, 'receiverCandidates'), (snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added') {
                    this.pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
                }
            });
        });

        return this.currentCallId;
    }

    async answerCall(callId) {
        this.currentCallId = callId;
        const callDoc = doc(db, 'calls', callId);
        const callSnap = await getDoc(callDoc);
        const callData = callSnap.data();

        this.pc.onicecandidate = (event) => {
            event.candidate && addDoc(collection(callDoc, 'receiverCandidates'), event.candidate.toJSON());
        };

        await this.pc.setRemoteDescription(new RTCSessionDescription(callData.offer));

        const answerDescription = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answerDescription);

        await updateDoc(callDoc, {
            answer: { type: answerDescription.type, sdp: answerDescription.sdp },
            status: 'active'
        });

        // Listen for status changes
        this.unsubscribeSignaling = onSnapshot(callDoc, (snapshot) => {
            const status = snapshot.data()?.status;
            if (status === 'ended' || status === 'declined') {
                this.cleanup();
                this.onDisconnect();
            }
        });

        // Listen for Caller ICE candidates
        onSnapshot(collection(callDoc, 'callerCandidates'), (snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added') {
                    this.pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
                }
            });
        });
    }

    async declineCall(callId) {
        await updateDoc(doc(db, 'calls', callId), { status: 'declined' });
        this.cleanup();
    }

    async endCall() {
        if (this.currentCallId) {
            await updateDoc(doc(db, 'calls', this.currentCallId), { status: 'ended' }).catch(() => {});
        }
        this.cleanup();
    }

    cleanup() {
        if (this.unsubscribeSignaling) this.unsubscribeSignaling();
        if (this.localStream) this.localStream.getTracks().forEach(t => t.stop());
        this.pc.close();
    }
}
