// vite.config.ts
import { sveltekit } from "file:///root/sigma-gang/node_modules/@sveltejs/kit/src/exports/vite/index.js";
import { defineConfig } from "file:///root/sigma-gang/node_modules/vite/dist/node/index.js";
import os from "os";
var originalNetInterfaces = os.networkInterfaces;
os.networkInterfaces = () => {
  try {
    return originalNetInterfaces();
  } catch (e) {
    return {
      lo: [
        {
          address: "127.0.0.1",
          netmask: "255.0.0.0",
          family: "IPv4",
          mac: "00:00:00:00:00:00",
          internal: true,
          cidr: "127.0.0.1/8"
        }
      ]
    };
  }
};
var vite_config_default = defineConfig({
  plugins: [sveltekit()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvcm9vdC9zaWdtYS1nYW5nXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvcm9vdC9zaWdtYS1nYW5nL3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9yb290L3NpZ21hLWdhbmcvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBzdmVsdGVraXQgfSBmcm9tICdAc3ZlbHRlanMva2l0L3ZpdGUnO1xuaW1wb3J0IHsgZGVmaW5lQ29uZmlnIH0gZnJvbSAndml0ZSc7XG5pbXBvcnQgb3MgZnJvbSAnb3MnO1xuXG4vLyBNb25rZXktcGF0Y2ggb3MubmV0d29ya0ludGVyZmFjZXMgdG8gcHJldmVudCBjcmFzaCBpbiByZXN0cmljdGVkIGVudmlyb25tZW50c1xuY29uc3Qgb3JpZ2luYWxOZXRJbnRlcmZhY2VzID0gb3MubmV0d29ya0ludGVyZmFjZXM7XG5vcy5uZXR3b3JrSW50ZXJmYWNlcyA9ICgpID0+IHtcbiAgICB0cnkge1xuICAgICAgICByZXR1cm4gb3JpZ2luYWxOZXRJbnRlcmZhY2VzKCk7XG4gICAgfSBjYXRjaCAoZSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgbG86IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgIGFkZHJlc3M6ICcxMjcuMC4wLjEnLFxuICAgICAgICAgICAgICAgICAgICBuZXRtYXNrOiAnMjU1LjAuMC4wJyxcbiAgICAgICAgICAgICAgICAgICAgZmFtaWx5OiAnSVB2NCcsXG4gICAgICAgICAgICAgICAgICAgIG1hYzogJzAwOjAwOjAwOjAwOjAwOjAwJyxcbiAgICAgICAgICAgICAgICAgICAgaW50ZXJuYWw6IHRydWUsXG4gICAgICAgICAgICAgICAgICAgIGNpZHI6ICcxMjcuMC4wLjEvOCdcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICBdXG4gICAgICAgIH07XG4gICAgfVxufTtcblxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcblx0cGx1Z2luczogW3N2ZWx0ZWtpdCgpXSxcblx0c2VydmVyOiB7XG5cdFx0aG9zdDogJzEyNy4wLjAuMScsXG5cdFx0cG9ydDogNTE3Myxcblx0XHRzdHJpY3RQb3J0OiB0cnVlLFxuXHR9LFxuXHRwcmV2aWV3OiB7XG5cdFx0aG9zdDogJzEyNy4wLjAuMScsXG5cdFx0cG9ydDogNDE3Myxcblx0XHRzdHJpY3RQb3J0OiB0cnVlLFxuXHR9XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBa08sU0FBUyxpQkFBaUI7QUFDNVAsU0FBUyxvQkFBb0I7QUFDN0IsT0FBTyxRQUFRO0FBR2YsSUFBTSx3QkFBd0IsR0FBRztBQUNqQyxHQUFHLG9CQUFvQixNQUFNO0FBQ3pCLE1BQUk7QUFDQSxXQUFPLHNCQUFzQjtBQUFBLEVBQ2pDLFNBQVMsR0FBRztBQUNSLFdBQU87QUFBQSxNQUNILElBQUk7QUFBQSxRQUNBO0FBQUEsVUFDSSxTQUFTO0FBQUEsVUFDVCxTQUFTO0FBQUEsVUFDVCxRQUFRO0FBQUEsVUFDUixLQUFLO0FBQUEsVUFDTCxVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDVjtBQUFBLE1BQ0o7QUFBQSxJQUNKO0FBQUEsRUFDSjtBQUNKO0FBRUEsSUFBTyxzQkFBUSxhQUFhO0FBQUEsRUFDM0IsU0FBUyxDQUFDLFVBQVUsQ0FBQztBQUFBLEVBQ3JCLFFBQVE7QUFBQSxJQUNQLE1BQU07QUFBQSxJQUNOLE1BQU07QUFBQSxJQUNOLFlBQVk7QUFBQSxFQUNiO0FBQUEsRUFDQSxTQUFTO0FBQUEsSUFDUixNQUFNO0FBQUEsSUFDTixNQUFNO0FBQUEsSUFDTixZQUFZO0FBQUEsRUFDYjtBQUNELENBQUM7IiwKICAibmFtZXMiOiBbXQp9Cg==
