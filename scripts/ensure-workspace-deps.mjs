/**
 * Ensure monorepo workspace links and @fems/shared build output exist.
 * Fixes broken node_modules/@fems/shared junctions on Windows after moves/clones.
 */
import { accessSync, constants } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sharedPkg = join(root, 'node_modules', '@fems', 'shared', 'package.json');
const sharedTypes = join(root, 'node_modules', '@fems', 'shared', 'dist', 'index.d.ts');

function readable(path) {
  try {
    accessSync(path, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

if (!readable(sharedPkg)) {
  console.log('[ensure-workspace-deps] Repairing workspace links (npm install)...');
  execSync('npm install', { cwd: root, stdio: 'inherit' });
}

if (!readable(sharedTypes)) {
  console.log('[ensure-workspace-deps] Building @fems/shared...');
  execSync('npm run build:shared', { cwd: root, stdio: 'inherit' });
}
