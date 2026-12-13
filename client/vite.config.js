import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// index.html ke andar __SITE_URL__ ko VITE_SITE_URL se badalta hai (SEO tags ke liye)
const siteUrl = (mode) =>
  (loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL || 'http://localhost:5173').replace(/\/+$/, '')

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: 'site-url-in-html',
      transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl(mode)),
    },
  ],
}))
