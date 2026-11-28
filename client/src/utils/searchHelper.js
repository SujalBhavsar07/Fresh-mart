/**
 * Universal Search & Filtering Engine for Fresh Mart
 * Provides precise case-insensitive product matching by name, subcategory, unit,
 * and semantic category matching when search query targets category names.
 */

export const CATEGORY_SYNONYMS = {
  vegetables: ['vegetables', 'vegetable', 'veggies', 'veggie', 'organic veggies', 'greens'],
  fruits: ['fruits', 'fruit', 'fresh fruits'],
  drinks: ['cold drinks', 'drinks', 'drink', 'beverages', 'beverage', 'soft drinks', 'soda'],
  instant: ['instant food', 'instant', 'quick food', 'packaged food'],
  dairy: ['dairy', 'dairy products'],
  bakery: ['bakery', 'bakery & breads', 'baked goods'],
  grains: ['grains', 'grains & cereals', 'cereals', 'cereal', 'pulses']
};

export const normalizeSearchText = (text) => {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();
};

export const stemSearchWord = (word) => {
  if (!word || word.length <= 2) return word;
  if (word.endsWith('ies') && word.length > 4) return word.slice(0, -3) + 'y';
  if (word.endsWith('es') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) return word.slice(0, -1);
  return word;
};

/**
 * Checks whether a product matches a given search query.
 * 1. Checks case-insensitive exact/partial matching on product.name (including unit/subcategory).
 * 2. Checks token matching across product.name with word stemming.
 * 3. Triggers category matching ONLY if the search query specifically matches a category or category alias.
 */
export const matchesProductSearch = (product, query, dbCategories = []) => {
  if (!query) return true;
  const cleanQuery = normalizeSearchText(query);
  if (!cleanQuery) return true;

  const queryTokens = cleanQuery.split(/\s+/).filter(Boolean);
  if (queryTokens.length === 0) return true;

  // Primary: Case-insensitive partial matching on product.name (+ subcategory, unit)
  const cleanName = normalizeSearchText([
    product.name || '',
    product.subcategory || '',
    product.unit || ''
  ].join(' '));

  // 1. Direct phrase match in product name
  if (cleanName.includes(cleanQuery)) {
    return true;
  }

  // 2. Token match in product name (all query tokens must match or stem-match)
  const allTokensInName = queryTokens.every((token) => {
    if (cleanName.includes(token)) return true;
    const stem = stemSearchWord(token);
    if (stem && stem.length >= 3 && cleanName.includes(stem)) return true;
    return false;
  });
  if (allTokensInName) {
    return true;
  }

  // 3. Category matching: ONLY triggers when search query itself matches a category
  const catLower = normalizeSearchText(product.category || '');
  const catSynonyms = new Set();
  if (catLower) catSynonyms.add(catLower);

  for (const [key, list] of Object.entries(CATEGORY_SYNONYMS)) {
    if (catLower === key || list.includes(catLower)) {
      list.forEach((s) => catSynonyms.add(normalizeSearchText(s)));
    }
  }

  if (Array.isArray(dbCategories)) {
    for (const cat of dbCategories) {
      const cName = normalizeSearchText(cat.name || '');
      const cText = normalizeSearchText(cat.text || '');
      const cPath = normalizeSearchText(cat.path || '');
      if (catLower === cName || catLower === cText || catLower === cPath) {
        if (cName) catSynonyms.add(cName);
        if (cText) catSynonyms.add(cText);
        if (cPath) catSynonyms.add(cPath);
      }
    }
  }

  // If the user's query specifically targets this category name or alias
  for (const syn of catSynonyms) {
    if (syn === cleanQuery || syn.split(/\s+/).includes(cleanQuery)) {
      return true;
    }
    const stemQuery = stemSearchWord(cleanQuery);
    if (stemQuery && syn.split(/\s+/).includes(stemQuery)) {
      return true;
    }
  }

  return false;
};
