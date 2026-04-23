import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [
		react(),
		VitePWA({
			registerType: "prompt",
			injectRegister: false,

			pwaAssets: {
				disabled: false,
				config: true,
			},

			manifest: {
				name: "TimeTogether",
				short_name: "TimeTogether",
				description:
					"Track time zones for friends, family, and colleagues worldwide",
				theme_color: "#0b1122",
				background_color: "#ffffff",
				display: "standalone",
				orientation: "portrait",
				scope: "/",
				start_url: "/",
				id: "/",
				lang: "en",
				categories: ["productivity", "utilities", "social"],
				icons: [
					{
						src: "/android/android-launchericon-48-48.png",
						sizes: "48x48",
						type: "image/png",
						purpose: "maskable any",
					},
					{
						src: "/android/android-launchericon-72-72.png",
						sizes: "72x72",
						type: "image/png",
						purpose: "maskable any",
					},
					{
						src: "/android/android-launchericon-96-96.png",
						sizes: "96x96",
						type: "image/png",
						purpose: "maskable any",
					},
					{
						src: "/android/android-launchericon-144-144.png",
						sizes: "144x144",
						type: "image/png",
						purpose: "maskable any",
					},
					{
						src: "/android/android-launchericon-192-192.png",
						sizes: "192x192",
						type: "image/png",
						purpose: "maskable any",
					},
					{
						src: "/android/android-launchericon-512-512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "maskable any",
					},
					{ src: "/ios/16.png", sizes: "16x16", type: "image/png" },
					{ src: "/ios/32.png", sizes: "32x32", type: "image/png" },
					{ src: "/ios/64.png", sizes: "64x64", type: "image/png" },
					{ src: "/ios/128.png", sizes: "128x128", type: "image/png" },
					{ src: "/ios/152.png", sizes: "152x152", type: "image/png" },
					{ src: "/ios/167.png", sizes: "167x167", type: "image/png" },
					{ src: "/ios/180.png", sizes: "180x180", type: "image/png" },
					{ src: "/ios/1024.png", sizes: "1024x1024", type: "image/png" },
				],
				shortcuts: [
					{
						name: "Add Friend",
						short_name: "Add",
						description: "Quickly add a new friend's timezone",
						url: "/?action=add",
						icons: [{ src: "/ios/96.png", sizes: "96x96" }],
					},
				],
				screenshots: [
					{ src: "/ios/1024.png", sizes: "1024x1024", type: "image/png" },
				],
			},

			workbox: {
				globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
				cleanupOutdatedCaches: true,
				clientsClaim: true,
			},

			devOptions: {
				enabled: true,
				navigateFallback: "index.html",
				suppressWarnings: true,
				type: "module",
			},
		}),
	],
});
