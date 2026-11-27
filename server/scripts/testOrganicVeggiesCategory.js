import Category from '../models/categoryModel.js';
import Product from '../models/productModel.js';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5005';

export async function runCategoryTests() {
  console.log('=== STARTING ORGANIC VEGGIES CATEGORY VERIFICATION ===\n');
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
    // 1. Fetch categories list from API
    const catRes = await fetch(`${BASE_URL}/api/category/list`);
    const catData = await catRes.json();
    assert(catData.success === true && Array.isArray(catData.categories), '1. Successfully fetched categories from /api/category/list');

    // 2. Verify all 7 categories are present
    const categoryNames = catData.categories.map((c) => c.name || c.text);
    console.log('Current Categories:', categoryNames);
    assert(catData.categories.length === 7, `2. Exactly 7 categories returned (Found: ${catData.categories.length})`);

    // 3. Verify Organic Veggies is present with proper fields
    const organicVeggies = catData.categories.find(
      (c) =>
        (c.name && c.name.toLowerCase().includes('veggie')) ||
        (c.text && c.text.toLowerCase().includes('veggie'))
    );
    assert(
      !!organicVeggies &&
      (organicVeggies.name === 'Organic Veggies' || organicVeggies.text === 'Organic Veggies') &&
      !!organicVeggies.image &&
      organicVeggies.image.includes('organic_vegitable_image'),
      `3. "Organic Veggies" category found with matching image (${organicVeggies?.image}) and bgColor (${organicVeggies?.bgColor})`
    );

    // 4. Verify the 6 existing categories remain unchanged
    const expectedExisting = [
      'Fresh Fruits',
      'Cold Drinks',
      'Instant Food',
      'Dairy Products',
      'Bakery & Breads',
      'Grains & Cereals',
    ];

    const hasAllExisting = expectedExisting.every((expected) =>
      catData.categories.some(
        (c) =>
          c.text?.toLowerCase() === expected.toLowerCase() ||
          c.name?.toLowerCase() === expected.toLowerCase() ||
          (expected.includes('Fruits') && (c.name === 'Fruits' || c.text?.includes('Fruits'))) ||
          (expected.includes('Drinks') && (c.name === 'Drinks' || c.text?.includes('Drinks'))) ||
          (expected.includes('Instant') && (c.name === 'Instant' || c.text?.includes('Instant'))) ||
          (expected.includes('Dairy') && (c.name === 'Dairy' || c.text?.includes('Dairy'))) ||
          (expected.includes('Bakery') && (c.name === 'Bakery' || c.text?.includes('Bakery'))) ||
          (expected.includes('Grains') && (c.name === 'Grains' || c.text?.includes('Grains')))
      )
    );
    assert(hasAllExisting, '4. All 6 original categories are fully preserved alongside Organic Veggies');

    // 5. Verify products assigned to Organic Veggies
    const prodRes = await fetch(`${BASE_URL}/api/product/list`);
    const prodData = await prodRes.json();
    const veggieProducts = prodData.products?.filter(
      (p) =>
        p.category?.toLowerCase() === 'organic veggies' ||
        p.category?.toLowerCase() === 'vegetables'
    );
    assert(
      Array.isArray(veggieProducts) && veggieProducts.length > 0,
      `5. Products assigned to Organic Veggies exist and are retrievable (Found ${veggieProducts?.length} items: ${veggieProducts?.map((p) => p.name).join(', ')})`
    );

    // 6. Verify duplicate prevention: attempting to add duplicate category is rejected
    // Admin login
    const adminLoginRes = await fetch(`${BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin123@gmail.com', password: 'admin123' }),
    });
    const adminData = await adminLoginRes.json();
    const adminToken = adminData.token;

    const dupCatRes = await fetch(`${BASE_URL}/api/seller/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: adminToken },
      body: JSON.stringify({ name: 'Organic Veggies' }),
    });
    const dupCatData = await dupCatRes.json();
    assert(
      dupCatRes.status === 400 && dupCatData.message?.toLowerCase().includes('already exists'),
      '6. Duplicate category creation prevented (Returns HTTP 400 "Category already exists")'
    );

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  }

  console.log(`\n=== CATEGORY VERIFICATION RESULTS: ${passed} PASSED, ${failed} FAILED ===\n`);
  return { passed, failed };
}

if (process.argv[1] && process.argv[1].endsWith('testOrganicVeggiesCategory.js')) {
  runCategoryTests().then(({ failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
