/**
 * FEMS API smoke test — gateway at localhost:3000/api
 * Usage: npm run test:apis
 */
import net from 'net';

const BASE = process.env.API_BASE || 'http://localhost:3000/api';

const REQUIRED_PORTS = [
  { port: 3000, name: 'api-gateway' },
  { port: 3001, name: 'auth-service' },
  { port: 3003, name: 'extinguisher-service' },
  { port: 3007, name: 'report-service' },
];

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
    socket.setTimeout(1500, () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function assertServicesRunning() {
  const checks = await Promise.all(
    REQUIRED_PORTS.map(async ({ port, name }) => ({
      port,
      name,
      up: await isPortOpen(port),
    })),
  );
  const down = checks.filter((c) => !c.up);
  if (down.length) {
    console.error('Missing backend services (start with: npm run dev:services):\n');
    down.forEach((s) => console.error(`  ✗ port ${s.port} — ${s.name}`));
    console.error('');
    process.exit(1);
  }
}

const results = [];
let adminToken = '';
let adminRefresh = '';

async function request(method, path, { body, token, expectStatus, label, raw } = {}) {
  const url = `${BASE}${path}`;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  let data;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (raw) {
      data = await res.arrayBuffer();
    } else {
      const text = await res.text();
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = text;
      }
    }
  } catch (err) {
    results.push({ label, method, path, status: 'ERR', ok: false, detail: err.message });
    return null;
  }

  const ok = expectStatus ? res.status === expectStatus : res.ok;
  results.push({
    label,
    method,
    path,
    status: res.status,
    ok,
    detail: ok ? 'OK' : JSON.stringify(data)?.slice(0, 160),
  });
  return { res, data };
}

function printSummary() {
  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  console.log('\n' + '='.repeat(60));
  console.log(`API TEST SUMMARY: ${passed}/${results.length} passed`);
  console.log('='.repeat(60));
  for (const r of results) {
    console.log(
      `${r.ok ? '✓' : '✗'} [${r.status}] ${r.method} ${r.path} — ${r.label}${!r.ok ? ` (${r.detail})` : ''}`,
    );
  }
  if (failed.length) {
    console.log('\nFailed tests:');
    failed.forEach((r) => console.log(`  - ${r.label}: ${r.detail}`));
    process.exit(1);
  }
  console.log('\nAll API tests passed.');
}

async function main() {
  await assertServicesRunning();
  console.log(`Testing FEMS APIs at ${BASE}\n`);

  await request('GET', '/health', { label: 'Gateway health', expectStatus: 200 });
  await request('GET', '', { label: 'Gateway root info', expectStatus: 200 });

  const login = await request('POST', '/auth/login', {
    label: 'Admin login',
    expectStatus: 201,
    body: { email: 'admin@fems.local', password: 'Admin@123', role: 'admin' },
  });
  if (login?.data) {
    adminToken = login.data.accessToken;
    adminRefresh = login.data.refreshToken;
  }

  await request('GET', '/users/me', { label: 'GET users/me', token: adminToken, expectStatus: 200 });
  await request('GET', '/users?page=1&limit=10', {
    label: 'GET users list',
    token: adminToken,
    expectStatus: 200,
  });

  if (adminRefresh) {
    const refreshed = await request('POST', '/auth/refresh', {
      label: 'Refresh token',
      expectStatus: 201,
      body: { refreshToken: adminRefresh },
    });
    if (refreshed?.data?.accessToken) {
      adminToken = refreshed.data.accessToken;
      adminRefresh = refreshed.data.refreshToken;
    }
  }

  const exts = await request('GET', '/extinguishers?page=1&limit=10', {
    label: 'GET extinguishers',
    token: adminToken,
    expectStatus: 200,
  });

  const extId = exts?.data?.data?.[0]?.id;
  if (extId) {
    await request('GET', `/extinguishers/${extId}`, {
      label: 'GET extinguisher by id',
      token: adminToken,
      expectStatus: 200,
    });
  }

  await request('GET', '/inspections?page=1&limit=10', {
    label: 'GET inspections',
    token: adminToken,
    expectStatus: 200,
  });

  await request('GET', '/maintenance?page=1&limit=10', {
    label: 'GET maintenance logs',
    token: adminToken,
    expectStatus: 200,
  });

  await request('GET', '/reports/dashboard-summary', {
    label: 'GET dashboard-summary',
    token: adminToken,
    expectStatus: 200,
  });

  await request('GET', '/reports/extinguisher-stock?period=day', {
    label: 'GET extinguisher-stock',
    token: adminToken,
    expectStatus: 200,
  });

  await request('GET', '/reports/inspection-status', {
    label: 'GET inspection-status',
    token: adminToken,
    expectStatus: 200,
  });

  for (const report of ['expired-extinguishers', 'expiring-soon', 'maintenance-history']) {
    await request('GET', `/reports/${report}?format=csv`, {
      label: `GET report ${report} (csv)`,
      token: adminToken,
      expectStatus: 200,
      raw: true,
    });
  }

  if (adminRefresh) {
    await request('POST', '/auth/logout', {
      label: 'POST auth/logout',
      token: adminToken,
      expectStatus: 201,
      body: { refreshToken: adminRefresh },
    });
  }

  printSummary();
}

main().catch((err) => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
