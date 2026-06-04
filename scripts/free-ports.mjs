/**
 * Free TCP ports used by FEMS services (cross-platform).
 * Usage: node scripts/free-ports.mjs [port ...]
 * Default: 3000 3001 3003 3007
 */
import { execSync } from 'child_process';

const DEFAULT_PORTS = [3000, 3001, 3003, 3007];
const ports = process.argv.slice(2).map(Number).filter((p) => p > 0);
const targetPorts = ports.length > 0 ? ports : DEFAULT_PORTS;

function freePortWindows(port) {
  try {
    const out = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8' });
    const pids = new Set();
    for (const line of out.split('\n')) {
      if (!line.includes('LISTENING')) continue;
      const parts = line.trim().split(/\s+/);
      const pid = Number(parts[parts.length - 1]);
      if (pid > 0) pids.add(pid);
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
        console.log(`Stopped PID ${pid} (port ${port})`);
      } catch {
        // already gone
      }
    }
    return pids.size > 0;
  } catch {
    return false;
  }
}

function freePortUnix(port) {
  try {
    execSync(`fuser -k ${port}/tcp 2>/dev/null`, { stdio: 'inherit', shell: true });
    return true;
  } catch {
    try {
      const pids = execSync(`lsof -ti :${port}`, { encoding: 'utf8' }).trim();
      if (!pids) return false;
      for (const pid of pids.split('\n').filter(Boolean)) {
        execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
        console.log(`Stopped PID ${pid} (port ${port})`);
      }
      return true;
    } catch {
      return false;
    }
  }
}

let any = false;
for (const port of targetPorts) {
  const freed = process.platform === 'win32' ? freePortWindows(port) : freePortUnix(port);
  if (freed) any = true;
}

if (!any) {
  console.log(`Ports ${targetPorts.join(', ')} are free.`);
}
