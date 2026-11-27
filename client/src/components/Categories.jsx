import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAssetUrl, assets } from '../assets/assets';
import { useAppContext } from '../context/AppContext';

const DEFAULT_BG_COLORS = [
  '#FEF6DA',
  '#FEE0E0',
  '#F0F5DE',
  '#E1F5EC',
  '#FEE6CD',
  '#E0F6FE',
  '#F1E3F9',
  '#FFF3E0',
  '#E8F5E9',
  '#EDE7F6',
];

const Categories = () => {
  const navigate = useNavigate();
  const { categories: dbCategories } = useAppContext();

  // Dynamically compute categories strictly from MongoDB dbCategories
  const dynamicCategories = useMemo(() => {
    if (!Array.isArray(dbCategories) || dbCategories.length === 0) {
      return [];
    }

    return dbCategories.map((c, index) => {
      const catName = c.name || c.text || c.path || '';
      return {
        _id: c._id,
        text: c.text || c.name || catName,
        path: c.path || c.name || catName,
        image: c.image || '',
        bgColor: c.bgColor || DEFAULT_BG_COLORS[index % DEFAULT_BG_COLORS.length],
      };
    });
  }, [dbCategories]);

  const handleCategoryClick = (path) => {
    navigate(`/products/${encodeURIComponent(path.toLowerCase())}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (dynamicCategories.length === 0) {
    return (
      <section id="categories" className="mt-12 w-full">
        <h2 className="text-2xl md:text-3xl font-medium text-gray-800">
          Categories
        </h2>
        <p className="text-sm text-gray-400 mt-3">No categories available at the moment.</p>
      </section>
    );
  }

  return (
    <section id="categories" className="mt-16 w-full scroll-mt-24">
      <h2 className="text-2xl md:text-3xl font-medium text-gray-800">
        Categories
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 mt-6 gap-4 sm:gap-6">
        {dynamicCategories.map((category, index) => (
          <div
            key={category._id || category.text || index}
            role="button"
            tabIndex={0}
            className="group cursor-pointer py-5 px-3 gap-2 rounded-lg flex flex-col justify-center items-center transition-transform hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs"
            style={{ backgroundColor: category.bgColor }}
            onClick={() => handleCategoryClick(category.path)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCategoryClick(category.path);
              }
            }}
          >
            <img
              src={getAssetUrl(category.image || assets.box_icon)}
              alt={category.text}
              loading="lazy"
              className="group-hover:scale-105 transition-transform duration-300 max-w-28 h-auto object-contain"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = assets.box_icon;
              }}
            />

            <p className="text-sm font-medium text-gray-800 text-center">
              {category.text}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Categories;
