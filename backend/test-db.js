import { checkDatabaseConnection } from './config/db.js';
import { config } from './config/env.js';

console.log('----------------------------------------------------');
console.log(' CloudLens - Neon PostgreSQL Connection Diagnostic ');
console.log('----------------------------------------------------');
console.log(`DATABASE_URL configured: ${config.databaseUrl ? 'Yes' : 'No'}`);

if (config.databaseUrl) {
  // Mask password for safe display
  const masked = config.databaseUrl.replace(/:([^@:]+)@/, ':****@');
  console.log(`Target: ${masked}`);
}

console.log('\nConnecting to Neon PostgreSQL...');

const result = await checkDatabaseConnection();

if (result.connected) {
  console.log('\n✓ SUCCESS: Connected to Neon PostgreSQL!');
  console.log(`  Database:    ${result.database}`);
  console.log(`  Server Time: ${result.serverTime}`);
  console.log(`  Version:     ${result.version}`);
  console.log('----------------------------------------------------\n');
  process.exit(0);
} else {
  console.error('\n✗ CONNECTION FAILED:');
  console.error(`  Message: ${result.message}`);
  if (result.error) console.error(`  Error:   ${result.error}`);
  if (result.hint)  console.info(`  Hint:    ${result.hint}`);
  console.log('----------------------------------------------------\n');
  process.exit(1);
}

