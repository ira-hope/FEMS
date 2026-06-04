/**
 * Verify Gmail/SMTP settings in services/auth-service/.env by sending a test message.
 *
 * Usage:
 *   node scripts/test-smtp.mjs your.email@gmail.com
 */
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, '../services/auth-service/.env');

function loadEnv(filePath) {
  if (!existsSync(filePath)) {
    console.error(`Missing ${filePath}`);
    process.exit(1);
  }
  const env = {};
  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

const to = process.argv[2]?.trim();
if (!to) {
  console.error('Usage: node scripts/test-smtp.mjs <recipient-email>');
  process.exit(1);
}

const env = loadEnv(envPath);
const host = env.SMTP_HOST?.trim();
const user = env.SMTP_USER?.trim();
const pass = env.SMTP_PASS?.trim().replace(/\s/g, '');
const port = Number(env.SMTP_PORT || 587);
const from = env.SMTP_FROM?.trim() || `"FEMS" <${user}>`;

if (!host || !user || !pass) {
  console.error(
    'Fill in SMTP_HOST, SMTP_USER, and SMTP_PASS in services/auth-service/.env first.',
  );
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  host,
  port,
  secure: port === 465,
  requireTLS: port === 587,
  auth: { user, pass },
});

console.log(`Checking SMTP ${user} @ ${host}:${port}…`);

try {
  await transporter.verify();
  console.log('SMTP login OK.');
} catch (err) {
  console.error('SMTP login failed:', err.message);
  console.error('For Gmail: use smtp.gmail.com, port 587, and a 16-character App Password.');
  process.exit(1);
}

const info = await transporter.sendMail({
  from,
  to,
  subject: 'FEMS — SMTP test',
  text: 'If you received this, SMTP is configured correctly. Registration verification emails will work.',
  html: '<p>If you received this, <strong>SMTP is configured correctly</strong>. Registration verification emails will work.</p>',
});

console.log(`Test email sent to ${to} (message id: ${info.messageId}).`);
console.log('Check your inbox (and spam folder), then restart auth-service and register.');
