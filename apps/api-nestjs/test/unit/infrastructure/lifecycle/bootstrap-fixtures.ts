import { once } from "node:events"
import { createServer } from "node:net"
import type { Server } from "node:net"

export const environment = {
  APP_ENV: "test",
  NODE_ENV: "production",
  BETTER_AUTH_SECRET: "isolated-bootstrap-fixture-not-for-production",
  BETTER_AUTH_URL: "http://127.0.0.1:3001",
  WEB_URL: "http://127.0.0.1:3000",
  DATABASE_URL: "postgresql://fixture:fixture@127.0.0.1:1/fixture",
}
export const enabledInfrastructure = {
  ...environment,
  VALKEY_ENABLED: "true",
  VALKEY_URL: "redis://127.0.0.1:1",
  METRICS_ENABLED: "true",
}

export async function withOccupiedPort(
  run: (port: number, server: Server) => Promise<void>
) {
  const occupied = createServer()
  try {
    occupied.listen(0, "127.0.0.1")
    await once(occupied, "listening")
    const address = occupied.address()
    if (!address || typeof address === "string")
      throw new Error("Missing fixture port")
    await run(address.port, occupied)
  } finally {
    if (occupied.listening) {
      await new Promise<void>((resolve, reject) => {
        occupied.close((error) => {
          if (error) reject(error)
          else resolve()
        })
      })
    }
  }
}
