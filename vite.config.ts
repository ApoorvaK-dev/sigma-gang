import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import os from 'os';

// Monkey-patch os.networkInterfaces to prevent crash in restricted environments
const originalNetInterfaces = os.networkInterfaces;
os.networkInterfaces = () => {
    try {
        return originalNetInterfaces();
    } catch (e) {
        return {
            lo: [
                {
                    address: '127.0.0.1',
                    netmask: '255.0.0.0',
                    family: 'IPv4',
                    mac: '00:00:00:00:00:00',
                    internal: true,
                    cidr: '127.0.0.1/8'
                }
            ]
        };
    }
};

export default defineConfig({
	plugins: [sveltekit()],
	server: {
		host: '0.0.0.0',
		port: 5173,
		strictPort: true,
	},
	preview: {
		host: '0.0.0.0',
		port: 4173,
		strictPort: true,
	}
});
