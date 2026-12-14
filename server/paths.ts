import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'

const defaultDataDir = fileURLToPath(
    new URL('../data/runtime/', import.meta.url),
)

export const dataDir = resolve(
    process.env.DATA_DIR || defaultDataDir,
)

export const seedFile = fileURLToPath(
    new URL('../data/seed.json', import.meta.url),
)

export const dataFile = join(dataDir, 'store.json')
export const failFile = join(dataDir, '.fail-next-write')