import 'dotenv/config';

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  discordToken: requireEnv('DISCORD_TOKEN'),
  discordClientId: requireEnv('DISCORD_CLIENT_ID'),
  discordGuildId: requireEnv('DISCORD_GUILD_ID'),
  port: process.env.PORT || 8080,

  // Optional: src/firebase/admin.js falls back to the attached service
  // account on Cloud Run when these are absent.
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  firebaseStorageBucket:
    process.env.FIREBASE_STORAGE_BUCKET || 'unititledrun.firebasestorage.app',

  publicSiteUrl: process.env.PUBLIC_SITE_URL || 'https://untitledrun.web.app/',
  adminDashboardUrl: process.env.ADMIN_DASHBOARD_URL || 'http://localhost:5173',
  staffRoleIds: requireEnv('STAFF_ROLE_IDS'),
};