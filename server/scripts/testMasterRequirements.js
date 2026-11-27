import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import User from '../models/userModel.js';
import Order from '../models/orderModel.js';
import Admin from '../models/adminModel.js';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5005';

export async function runTests() {
  console.log('=== STARTING FRESH MART MASTER REQUIREMENTS VERIFICATION ===\n');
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
    const testUserId = 'USR_TEST_' + Math.floor(1000 + Math.random() * 9000);
    const testEmail = `testuser_${Date.now()}@example.com`;
    const testPassword = 'Password@123';
    const testName = 'Test Customer';

    // 1. Register a new user with unique User ID
    const regRes = await fetch(`${BASE_URL}/api/user/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: testUserId,
        name: testName,
        email: testEmail,
        password: testPassword,
      }),
    });
    const regData = await regRes.json();
    assert(regData.success === true && regData.user?.userId === testUserId, `1. Register new user with unique User ID (${testUserId})`);

    // 2. Try registering again with the same User ID (different email)
    const dupUserRes = await fetch(`${BASE_URL}/api/user/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: testUserId,
        name: 'Another User',
        email: `another_${Date.now()}@example.com`,
        password: 'Password@123',
      }),
    });
    const dupUserData = await dupUserRes.json();
    assert(
      dupUserRes.status === 400 &&
      dupUserData.message === 'This User ID is already registered. Please use another User ID.',
      '2. Duplicate User ID rejected with "This User ID is already registered. Please use another User ID."'
    );

    // 3. Try registering again with the same email (different User ID)
    const dupEmailRes = await fetch(`${BASE_URL}/api/user/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'USR_DIFF_' + Date.now(),
        name: 'Another User',
        email: testEmail,
        password: 'Password@123',
      }),
    });
    const dupEmailData = await dupEmailRes.json();
    assert(
      dupEmailRes.status === 400 &&
      dupEmailData.message === 'User already registered. Please log in.',
      '3. Duplicate Email rejected with "User already registered. Please log in."'
    );

    // 4. User login with valid credentials
    const loginRes = await fetch(`${BASE_URL}/api/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    const loginData = await loginRes.json();
    assert(loginData.success === true && !!loginData.token, '4. Customer logs in successfully and receives JWT token');
    const userToken = loginData.token;
    const createdMongoId = loginData.user._id;

    // 5. Admin Login with dedicated admin credentials
    const adminLoginRes = await fetch(`${BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin123@gmail.com', password: 'admin123' }),
    });
    const adminData = await adminLoginRes.json();
    assert(adminData.success === true && !!adminData.token, '5. Admin logs in with admin123@gmail.com / admin123');
    const adminToken = adminData.token;

    // 6. Admin views user list
    const usersListRes = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { token: adminToken },
    });
    const usersListData = await usersListRes.json();
    const foundUser = usersListData.users?.find((u) => u.email === testEmail);
    assert(
      usersListData.success === true && !!foundUser && foundUser.status === 'Active',
      `6. Admin views user list and confirms customer is listed as Active with User ID (${foundUser?.userId})`
    );

    // 7. Admin blocks the user
    const blockRes = await fetch(`${BASE_URL}/api/admin/users/block`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({ userId: createdMongoId }),
    });
    const blockData = await blockRes.json();
    assert(blockData.success === true && blockData.user?.status === 'Blocked', '7. Admin blocks active user; status updated to Blocked in MongoDB');

    // 8. Blocked user attempts to log in
    const blockedLoginRes = await fetch(`${BASE_URL}/api/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    const blockedLoginData = await blockedLoginRes.json();
    assert(
      blockedLoginRes.status === 403 &&
      blockedLoginData.isBlocked === true &&
      blockedLoginData.message?.includes('blocked by the administrator'),
      '8. Blocked user login rejected with HTTP 403 and "Your account has been blocked by the administrator..."'
    );

    // 9. Blocked user attempts to access protected endpoint using previous token (Session Invalidation)
    const protectedProfileRes = await fetch(`${BASE_URL}/api/user/profile`, {
      headers: { token: userToken },
    });
    const protectedProfileData = await protectedProfileRes.json();
    assert(
      protectedProfileRes.status === 403 &&
      protectedProfileData.isBlocked === true,
      '9. Blocked user existing session invalidated on protected API request (HTTP 403 isBlocked: true)'
    );

    // 10. Admin unblocks the user
    const unblockRes = await fetch(`${BASE_URL}/api/admin/users/unblock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({ userId: createdMongoId }),
    });
    const unblockData = await unblockRes.json();
    assert(unblockData.success === true && unblockData.user?.status === 'Active', '10. Admin unblocks user; status restored to Active in MongoDB');

    // 11. Unblocked user logs in successfully
    const unblockedLoginRes = await fetch(`${BASE_URL}/api/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    const unblockedLoginData = await unblockedLoginRes.json();
    assert(unblockedLoginData.success === true && !!unblockedLoginData.token, '11. Unblocked user logs in successfully with existing credentials');

    // 12. Admin deletes the user
    const deleteRes = await fetch(`${BASE_URL}/api/admin/users/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({ userId: createdMongoId }),
    });
    const deleteData = await deleteRes.json();
    assert(deleteData.success === true, '12. Admin deletes user account; confirmation message returned');

    // 13. Verify user is no longer in users list
    const verifyDeleteRes = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { token: adminToken },
    });
    const verifyDeleteData = await verifyDeleteRes.json();
    const stillExists = verifyDeleteData.users?.some((u) => u._id === createdMongoId);
    assert(!stillExists, '13. Verified user is deleted from MongoDB users collection');

    // 14. Normal users cannot access admin endpoints
    const forbiddenRes = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { token: unblockedLoginData.token },
    });
    assert(forbiddenRes.status === 403, '14. Normal user token accessing /api/admin/* rejected with HTTP 403 Forbidden');

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  }

  console.log(`\n=== VERIFICATION RESULTS: ${passed} PASSED, ${failed} FAILED ===\n`);
  return { passed, failed };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  runTests().then(({ failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
