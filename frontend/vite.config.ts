import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// IMPORTANT: DO NOT proxy frontend routes (e.g. /users, /alerts, /dashboard, /simulation).
// Those must be handled by React Router on the client side.
// Only proxy /api/* (all backend API calls) and /ws (WebSocket).
// The frontend API client uses /api/v1/... prefixed URLs exclusively.

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // All backend API calls go through /api/v1/*
      '/api': 'http://localhost:8000',
      // Authentication endpoint
      '/auth': 'http://localhost:8000',
      // Health check
      '/health': 'http://localhost:8000',
      // WebSocket for real-time telemetry
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true,
      },
    },
  },
})
