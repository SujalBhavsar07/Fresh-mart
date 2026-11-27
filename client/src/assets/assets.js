import logo from "./logo.svg";
import search_icon from "./search_icon.svg";
import remove_icon from "./remove_icon.svg";
import arrow_right_icon_colored from "./arrow_right_icon_colored.svg";
import star_icon from "./star_icon.svg";
import star_dull_icon from "./star_dull_icon.svg";
import cart_icon from "./cart_icon.svg";
import nav_cart_icon from "./nav_cart_icon.svg";
import add_icon from "./add_icon.svg";
import refresh_icon from "./refresh_icon.svg";
import product_list_icon from "./product_list_icon.svg";
import order_icon from "./order_icon.svg";
import upload_area from "./upload_area.png";
import profile_icon from "./profile_icon.png";
import menu_icon from "./menu_icon.svg";
import delivery_truck_icon from "./delivery_truck_icon.svg";
import leaf_icon from "./leaf_icon.svg";
import coin_icon from "./coin_icon.svg";
import box_icon from "./box_icon.svg";
import trust_icon from "./trust_icon.svg";
import black_arrow_icon from "./black_arrow_icon.svg";
import white_arrow_icon from "./white_arrow_icon.svg";
import main_banner_bg from "./main_banner_bg.png";
import main_banner_bg_sm from "./main_banner_bg_sm.png";
import bottom_banner_image from "./bottom_banner_image.png";
import bottom_banner_image_sm from "./bottom_banner_image_sm.png";
import add_address_image from "./add_address_image.svg";
import logo1 from "./logo1.png";

// Eagerly bundle all assets inside src/assets
export const allAssets = import.meta.glob("./*.{png,svg,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
});

/**
 * Universal asset resolver: maps any database image path, filename, or URL
 * directly to the Vite-bundled asset from src/assets.
 */
export const getAssetUrl = (img) => {
  if (!img) return logo;
  let src = Array.isArray(img) ? img[0] : img;
  if (!src || typeof src !== "string") return logo;
  if (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("data:")
  ) {
    return src;
  }

  // Extract pure filename (e.g. "/assets/potato_image_1.png" -> "potato_image_1.png")
  const filename = src.split("/").pop().split("?")[0];

  // 1. Direct match by filename
  if (allAssets[`./${filename}`]) {
    return allAssets[`./${filename}`];
  }

  // 2. Match without extension
  const baseName = filename.replace(/\.[^/.]+$/, "").toLowerCase();
  const matchedKey = Object.keys(allAssets).find(
    (k) =>
      k.replace("./", "").replace(/\.[^/.]+$/, "").toLowerCase() === baseName
  );
  if (matchedKey) {
    return allAssets[matchedKey];
  }

  return src;
};

export const assets = {
  logo,
  logo1,
  search_icon,
  remove_icon,
  arrow_right_icon_colored,
  star_icon,
  star_dull_icon,
  cart_icon,
  nav_cart_icon,
  add_icon,
  refresh_icon,
  product_list_icon,
  order_icon,
  upload_area,
  profile_icon,
  menu_icon,
  delivery_truck_icon,
  leaf_icon,
  coin_icon,
  trust_icon,
  black_arrow_icon,
  white_arrow_icon,
  main_banner_bg,
  main_banner_bg_sm,
  bottom_banner_image,
  bottom_banner_image_sm,
  add_address_image,
  box_icon,
  getAssetUrl,
};

// Categories are 100% administrator-controlled and dynamically loaded from MongoDB.
// No hardcoded or predefined categories are defined here.
export const categories = [];

export const footerLinks = [
  {
    title: "Quick Links",
    links: [
      { text: "Home", url: "/" },
      { text: "All Products", url: "/products" },
      { text: "My Orders", url: "/my-orders" },
      { text: "Admin Panel", url: "/admin/login" },
    ],
  },
  {
    title: "Need help?",
    links: [
      { text: "Delivery Information", url: "#" },
      { text: "Return & Refund Policy", url: "#" },
      { text: "Payment Methods", url: "#" },
      { text: "Track your Order", url: "#" },
      { text: "Contact Us", url: "#" },
    ],
  },
  {
    title: "Follow Us",
    links: [
      { text: "Instagram", url: "#" },
      { text: "Twitter", url: "#" },
      { text: "Facebook", url: "#" },
      { text: "YouTube", url: "#" },
    ],
  },
];

export const features = [
  {
    icon: delivery_truck_icon,
    title: "Fastest Delivery",
    description: "Groceries delivered in under 30 minutes.",
  },
  {
    icon: leaf_icon,
    title: "Freshness Guaranteed",
    description: "Fresh produce straight from the source.",
  },
  {
    icon: coin_icon,
    title: "Affordable Prices",
    description: "Quality groceries at unbeatable prices.",
  },
  {
    icon: trust_icon,
    title: "Trusted by Thousands",
    description: "Loved by 10,000+ happy customers.",
  },
];

export const dummyProducts = [];

export const dummyAddress = [];

export const dummyOrders = [];
