import { defineConfig, mergeConfig } from "vite"
import config from "./vite.config.ts"

export default mergeConfig(config, defineConfig({ envDir: false }))
