/**
 * Stop processes listening on FEMS service ports.
 * Usage: node scripts/stop-services.mjs
 */
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const freePorts = path.join(scriptDir, 'free-ports.mjs');

const result = spawnSync(process.execPath, [freePorts], { stdio: 'inherit' });
process.exit(result.status ?? 0);
