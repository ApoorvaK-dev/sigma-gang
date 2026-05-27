import Gun from 'gun';
import 'gun/sea';

// In a real app, you would provide peer URLs
const gun = Gun({
    peers: [
        // 'https://your-gun-peer.com/gun' 
    ]
});

export const db = gun;

// Derives a Gun user graph based on Firebase UID
export const getGunUser = (uid) => {
    return db.get('users').get(uid);
};

export const generateCode = () => {
    return Math.floor(1000 + Math.random() * 9000).toString();
};
