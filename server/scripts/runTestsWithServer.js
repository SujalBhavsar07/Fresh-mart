import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverPath = path.resolve(__dirname, '../server.js');

const TEST_PORT = process.env.TEST_PORT || '5005';

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // Server not ready yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

async function main() {
  console.log(`Starting Fresh Mart server on port ${TEST_PORT} for automated testing...`);
  const serverProcess = spawn('node', [serverPath], {
    stdio: 'inherit',
    env: { ...process.env, PORT: TEST_PORT, TEST_BASE_URL: `http://localhost:${TEST_PORT}` },
  });

  try {
    const isReady = await waitForServer(`http://localhost:${TEST_PORT}/`);
    if (!isReady) {
      throw new Error('Server failed to start within timeout');
    }
    console.log('Server is healthy and ready. Running test suite...\n');

    // Set environment variable for test
    process.env.TEST_BASE_URL = `http://localhost:${TEST_PORT}`;

    // Dynamically import test suite and await runTests
    const { runTests } = await import('./testMasterRequirements.js');
    const res1 = await runTests();

    // Dynamically import and run admin session revocation tests
    const { runAdminSessionTests } = await import('./testAdminSessionRevocation.js');
    const res2 = await runAdminSessionTests();

    // Dynamically import and run dynamic category management tests
    const { runDynamicCategoryTests } = await import('./testDynamicCategoryManagement.js');
    const res3 = await runDynamicCategoryTests();

    if (res1.failed > 0 || res2.failed > 0 || res3.failed > 0) {
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('Test Runner encountered error:', err.message);
    process.exitCode = 1;
  } finally {
    console.log('Shutting down test server...');
    serverProcess.kill('SIGTERM');
    process.exit(process.exitCode || 0);
  }
}

main();
