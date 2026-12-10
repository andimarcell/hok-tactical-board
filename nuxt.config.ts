import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  app: {
    head: {
      htmlAttrs: {
        lang: 'en',
      },
      title: 'HOK Tactical Board — Gorge Rotation & Draft Planner',
      meta: [
        {
          name: 'description',
          content: 'Interactive Honor of Kings virtual tactical board for 5v5 positioning, rotation drawing, and hero matchup planning.',
        },
      ],
    },
  },
})
