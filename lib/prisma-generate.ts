import { execSync } from 'child_process';
import { join } from 'path';

// Run Prisma generate
try {
  console.log('Regenerating Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });
  console.log('Prisma client regenerated successfully.');
} catch (error) {
  console.error('Error regenerating Prisma client:', error);
  process.exit(1);
}
