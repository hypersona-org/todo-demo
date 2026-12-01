import { defineConfig } from 'vite'

// BASE_PATH is set by the Pages workflow, so the app works at https://hypersona-org.github.io/todo-demo/.
export default defineConfig({ base: process.env.BASE_PATH ?? '/', build: { target: 'es2022' } })
