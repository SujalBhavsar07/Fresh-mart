import mongoose from 'mongoose';
import Category from '../models/categoryModel.js';
import Product from '../models/productModel.js';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5005';

export async function runDynamicCategoryTests() {
  console.log('=== STARTING ADMIN-CONTROLLED DYNAMIC CATEGORY MANAGEMENT VERIFICATION ===\n');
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
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/GroceryDeliveryDB');
    }

    // Clean up any stale test records from previous test runs
    await Product.deleteMany({ name: { $regex: /^Test Product for Dynamic_Cat_/ } });
    await Category.deleteMany({ name: { $regex: /^Dynamic_Cat_/ } });

    // 1. Verify GET /api/category/list is accessible publicly and returns MongoDB data
    const listRes = await fetch(`${BASE_URL}/api/category/list`);
    const listData = await listRes.json();
    assert(
      listRes.status === 200 && listData.success === true && Array.isArray(listData.categories),
      '1. Public GET /api/category/list returns active categories array from MongoDB'
    );

    // 2. Verify security: Non-admin cannot add, update or delete categories without admin token
    const unauthAdd = await fetch(`${BASE_URL}/api/category/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Unauthorized Category' }),
    });
    const unauthUpdate = await fetch(`${BASE_URL}/api/category/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'dummy_id', name: 'Unauthorized Update' }),
    });
    const unauthDelete = await fetch(`${BASE_URL}/api/category/remove`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'dummy_id' }),
    });
    assert(
      unauthAdd.status === 401 && unauthUpdate.status === 401 && unauthDelete.status === 401,
      '2. Security check: Category modifications (add, update, delete) are strictly rejected without Admin auth (401)'
    );

    // 3. Admin Login
    const adminLoginRes = await fetch(`${BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin123@gmail.com', password: 'admin123' }),
    });
    const adminData = await adminLoginRes.json();
    assert(adminData.success === true && !!adminData.token, '3. Admin logs in successfully to obtain memory token');
    const adminToken = adminData.token;

    // 4. Admin creates a new dynamic category
    const testCatName = `Dynamic_Cat_${Date.now()}`;
    const addRes = await fetch(`${BASE_URL}/api/category/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({
        name: testCatName,
        text: testCatName,
        path: testCatName,
        image: 'https://example.com/test-cat.png',
        bgColor: '#E1F5EC',
        description: 'Dynamically added test category',
      }),
    });
    const addData = await addRes.json();
    assert(
      addRes.status === 200 && addData.success === true && addData.category?.name === testCatName,
      `4. Admin successfully adds new category "${testCatName}" to MongoDB`
    );
    const createdCatId = addData.category?._id;

    // 5. Verify duplicate prevention (case-insensitive)
    const dupRes = await fetch(`${BASE_URL}/api/category/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({
        name: testCatName.toLowerCase(),
      }),
    });
    const dupData = await dupRes.json();
    assert(
      dupRes.status === 400 && dupData.success === false && dupData.message?.includes('already exists'),
      `5. Duplicate category creation is blocked with clear message (${dupData.message})`
    );

    // 6. Add a product under this category to test product association and count
    const testProdRes = await fetch(`${BASE_URL}/api/product/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({
        name: `Test Product for ${testCatName}`,
        description: 'Product created for category assignment verification',
        price: 99,
        offerPrice: 89,
        category: testCatName,
        image: ['https://example.com/test-prod.png'],
      }),
    });
    const testProdData = await testProdRes.json();
    const createdProdId = testProdData.product?._id;
    assert(testProdData.success === true, `6. Added test product assigned to "${testCatName}"`);

    // 7. Check category list reflects productCount = 1
    const verifyListRes = await fetch(`${BASE_URL}/api/category/list`);
    const verifyListData = await verifyListRes.json();
    const foundCat = verifyListData.categories?.find((c) => c._id === createdCatId);
    assert(
      foundCat && foundCat.productCount === 1,
      `7. Category list dynamically aggregates assigned product count (${foundCat?.productCount} product)`
    );

    // 8. Test Safety Check: Attempting to delete category with assigned products must be rejected
    const blockedDeleteRes = await fetch(`${BASE_URL}/api/category/remove`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({ id: createdCatId }),
    });
    const blockedDeleteData = await blockedDeleteRes.json();
    assert(
      blockedDeleteRes.status === 400 &&
      blockedDeleteData.success === false &&
      blockedDeleteData.message?.includes('product(s) are currently assigned'),
      `8. Safety check: Deletion blocked when products are assigned (${blockedDeleteData.message})`
    );

    // 9. Update category name and verify propagation to products
    const updatedCatName = `${testCatName}_Renamed`;
    const updateRes = await fetch(`${BASE_URL}/api/category/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({
        id: createdCatId,
        name: updatedCatName,
        bgColor: '#FEE0E0',
      }),
    });
    const updateData = await updateRes.json();
    assert(
      updateRes.status === 200 && updateData.success === true && updateData.category?.name === updatedCatName,
      `9. Admin updates category name to "${updatedCatName}"`
    );

    // Verify assigned product category was synchronized in MongoDB
    const prodListRes = await fetch(`${BASE_URL}/api/product/list`);
    const prodListData = await prodListRes.json();
    const updatedProd = prodListData.products?.find((p) => p._id === createdProdId);
    assert(
      updatedProd?.category === updatedCatName,
      `10. Renaming category automatically synchronized assigned product's category to "${updatedCatName}" in MongoDB`
    );

    // 11. Clean up: Delete test product first, then delete category
    if (createdProdId) {
      const delProdRes = await fetch(`${BASE_URL}/api/product/remove`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', token: adminToken },
        body: JSON.stringify({ id: createdProdId }),
      });
      const delProdData = await delProdRes.json();
      assert(delProdData.success === true, `Test product ${createdProdId} removed before category deletion`);
    }

    // 12. Delete category now that no products are assigned
    const deleteRes = await fetch(`${BASE_URL}/api/category/remove`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({ id: createdCatId }),
    });
    const deleteData = await deleteRes.json();
    assert(
      deleteRes.status === 200 && deleteData.success === true,
      `11. Category successfully deleted after removing assigned products (${deleteData.message})`
    );

    // 13. Verify category is gone from GET /api/category/list
    const finalListRes = await fetch(`${BASE_URL}/api/category/list`);
    const finalListData = await finalListRes.json();
    const isGone = !finalListData.categories?.some((c) => c._id === createdCatId);
    assert(isGone, '12. Confirmed category is completely removed from MongoDB and public API');

  } catch (err) {
    console.error('Category Verification encountered error:', err.message);
    failed++;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }

  console.log(`\nCategory Verification Results: ${passed} Passed, ${failed} Failed\n`);
  return { passed, failed };
}
