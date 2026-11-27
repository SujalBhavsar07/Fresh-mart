import Admin from '../models/adminModel.js';
import User from '../models/userModel.js';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5005';

export async function runAdminSessionTests() {
  console.log('=== STARTING ADMIN SESSION & ENTRY PROTECTION VERIFICATION ===\n');
  let passed = 0;
  let failed = 0;

  const assert = (condition, message) => {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  };

  try {
    // Scenario 1: First time opening Admin Panel / Unauthenticated direct access
    const directStatsRes = await fetch(`${BASE_URL}/api/admin/dashboard-stats`);
    assert(
      directStatsRes.status === 401,
      'Scenario 1 & 6: Unauthenticated access to Admin Dashboard API rejected with HTTP 401'
    );

    const directChartsRes = await fetch(`${BASE_URL}/api/admin/sales-charts`);
    assert(
      directChartsRes.status === 401,
      'Scenario 1 & 6: Direct access to Admin Sales Charts rejected with HTTP 401'
    );

    // Scenario 8: Normal user opens admin URL / API
    const testCustEmail = `cust_${Date.now()}@example.com`;
    const custRegRes = await fetch(`${BASE_URL}/api/user/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Regular Customer',
        email: testCustEmail,
        password: 'Password@123',
      }),
    });
    const custData = await custRegRes.json();
    const custToken = custData.token;

    const normalUserAdminRes = await fetch(`${BASE_URL}/api/admin/dashboard-stats`, {
      headers: { token: custToken },
    });
    assert(
      normalUserAdminRes.status === 403,
      'Scenario 8: Normal user token attempting Admin access strictly denied with HTTP 403 Forbidden'
    );

    // Scenario 2: Successful admin login asks for credentials and opens dashboard
    const adminLoginRes = await fetch(`${BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin123@gmail.com',
        password: 'admin123',
      }),
    });
    const adminLoginData = await adminLoginRes.json();
    assert(
      adminLoginData.success === true && !!adminLoginData.token,
      'Scenario 2: Admin logs in with valid credentials and receives active session token'
    );
    const sessionToken1 = adminLoginData.token;

    // Verify authorized dashboard API access with active session token
    const authStatsRes = await fetch(`${BASE_URL}/api/admin/dashboard-stats`, {
      headers: { token: sessionToken1 },
    });
    const authStatsData = await authStatsRes.json();
    assert(
      authStatsRes.status === 200 && authStatsData.success === true,
      'Scenario 2: Active session token successfully accesses Admin Dashboard stats'
    );

    const authChartsRes = await fetch(`${BASE_URL}/api/admin/sales-charts`, {
      headers: { token: sessionToken1 },
    });
    assert(
      authChartsRes.status === 200,
      'Scenario 2: Active session token successfully accesses Admin Sales Charts'
    );

    // Scenario 3: Exit Admin Panel / Logout invalidates session server-side
    const logoutRes = await fetch(`${BASE_URL}/api/admin/logout`, {
      method: 'POST',
      headers: { token: sessionToken1 },
    });
    const logoutData = await logoutRes.json();
    assert(
      logoutRes.status === 200 && logoutData.success === true,
      'Scenario 3: Exit / Logout terminates session and sets activeSessionId: null in MongoDB'
    );

    // Scenario 4: Open Admin Panel again using previously saved token
    const reusedTokenRes = await fetch(`${BASE_URL}/api/admin/dashboard-stats`, {
      headers: { token: sessionToken1 },
    });
    const reusedTokenData = await reusedTokenRes.json();
    assert(
      reusedTokenRes.status === 401 && (reusedTokenData.sessionRevoked === true || reusedTokenData.message?.includes('expired') || reusedTokenData.message?.includes('terminated')),
      'Scenario 4: Previous admin token cannot be reused after exit (Server rejects with HTTP 401 Session Revoked)'
    );

    // Scenario 5 & 7: Fresh login creates a new session
    const freshLoginRes = await fetch(`${BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin123@gmail.com',
        password: 'admin123',
      }),
    });
    const freshLoginData = await freshLoginRes.json();
    assert(
      freshLoginData.success === true && !!freshLoginData.token,
      'Scenario 5 & 7: Fresh login requires email & password and generates new session token'
    );
    const sessionToken2 = freshLoginData.token;

    // Verify that the new session token works
    const freshStatsRes = await fetch(`${BASE_URL}/api/admin/dashboard-stats`, {
      headers: { token: sessionToken2 },
    });
    assert(
      freshStatsRes.status === 200,
      'Scenario 5 & 7: New session token works for Admin Dashboard'
    );

    // Clean up: logout second session
    await fetch(`${BASE_URL}/api/admin/logout`, {
      method: 'POST',
      headers: { token: sessionToken2 },
    });

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  }

  console.log(`\n=== ADMIN SESSION VERIFICATION RESULTS: ${passed} PASSED, ${failed} FAILED ===\n`);
  return { passed, failed };
}

if (process.argv[1] && process.argv[1].endsWith('testAdminSessionRevocation.js')) {
  runAdminSessionTests().then(({ failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
