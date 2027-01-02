
/* =========================================
   OMG LAXMI FOODS - PRODUCTS PAGE
   Supabase product catalogue
========================================= */

"use strict";

const SUPABASE_URL =
  "https://yfmumyaffuieqrxgwzai.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_AZMoz9qRxTFvxK8i0rIeFQ_oQHaNwZy";

/*
  Existing product photographs are used as fallback
  until the Supabase product records are populated.
*/

const LOCAL_PRODUCTS = [
  {
    id: "local-egg-noodles",
    name: "Egg Noodles",
    category: "Noodles",
    description: "Product information will be updated soon.",
    image: "images/egg noodles.jpeg",
    price: null,
    is_featured: true
  },
  {
    id: "local-atta-noodles",
    name: "Atta Noodles",
    category: "Noodles",
    description: "Product information will be updated soon.",
    image: "images/atta noodle.jpeg",
    price: null,
    is_featured: true
  },
  {
    id: "local-barnyard-millet",
    name: "Barnyard Millet",
    category: "Millets",
    description: "Product information will be updated soon.",
    image: "images/barnyard noodles.jpeg",
    price: null,
    is_featured: false
  },
  {
    id: "local-instant-noodles",
    name: "Instant Noodles",
    category: "Noodles",
    description: "Product information will be updated soon.",
    image: "images/instant noodle.jpeg",
    price: null,
    is_featured: true
  },
  {
    id: "local-ragi-noodles",
    name: "Ragi Noodles",
    category: "Millets",
    description: "Product information will be updated soon.",
    image: "images/ragi noodle.jpeg",
    price: null,
    is_featured: true
  },
  {
    id: "local-jowar-noodles",
    name: "Jowar Noodles",
    category: "Millets",
    description: "Product information will be updated soon.",
    image: "images/jowar noodle.jpeg",
    price: null,
    is_featured: false
  },
  {
    id: "local-multi-millet-noodles",
    name: "Multi Millet Noodles",
    category: "Millets",
    description: "Product information will be updated soon.",
    image: "images/multi millet noodle.jpeg",
    price: null,
    is_featured: true
  }
];

/* Connect to Supabase */

const supabaseClient = window.supabase?.createClient
  ? window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    )
  : null;

/* Page elements */

const grid = document.getElementById("product-grid");
const searchInput = document.getElementById("product-search");
const sortSelect = document.getElementById("product-sort");
const filters = document.getElementById("category-filters");
const total = document.getElementById("product-total");
const empty = document.getElementById("empty-products");
const status = document.getElementById("products-status");

let products = [];
let activeCategory = "All";
let searchTerm = "";

/* Prevent HTML injection in product text */

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

/* Format prices */

function formatPrice(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    return "";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);
}

/* Convert Supabase records into displayable products */

function normalizeSupabaseProduct(row) {
  const images = Array.isArray(row.product_images)
    ? row.product_images
    : [];

  const variants = Array.isArray(row.product_variants)
    ? row.product_variants.filter(variant => variant.is_active)
    : [];

  const primaryImage = images.slice().sort((a, b) =>
    Number(b.is_primary) - Number(a.is_primary) ||
    Number(a.sort_order) - Number(b.sort_order)
  )[0];

  const localMatch = LOCAL_PRODUCTS.find(product =>
    product.name.toLowerCase() ===
    String(row.name || "").toLowerCase()
  );

  const variantPrices = variants
    .map(variant => Number(variant.price))
    .filter(Number.isFinite);

  return {
    id: row.id,
    name: row.name || "Product",
    category: row.categories?.name || "Products",
    description:
      row.tagline ||
      row.description ||
      "Discover this product from OMG Laxmi Foods.",
    image:
      primaryImage?.image_url ||
      localMatch?.image ||
      "",
    price:
      variantPrices.length
        ? Math.min(...variantPrices)
        : Number(row.price),
    is_featured: Boolean(row.is_featured),
    variants
  };
}

/* Fetch products from Supabase */

async function fetchProducts() {
  if (!supabaseClient) {
    throw new Error("Supabase client could not be loaded.");
  }

  const { data, error } = await supabaseClient
    .from("products")
    .select(`
      id,
      name,
      slug,
      tagline,
      description,
      price,
      is_active,
      is_featured,
      sort_order,
      categories ( name ),
      product_images (
        image_url,
        alt_text,
        is_primary,
        sort_order
      ),
      product_variants (
        variant_name,
        price,
        is_active,
        sort_order
      )
    `)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    throw error;
  }

  return (data || []).map(normalizeSupabaseProduct);
}

/* Search, category filtering and sorting */

function getVisibleProducts() {
  let result = products.filter(product => {
    const categoryMatch =
      activeCategory === "All" ||
      product.category === activeCategory;

    const searchableText = `
      ${product.name}
      ${product.category}
      ${product.description}
    `.toLowerCase();

    return categoryMatch &&
      searchableText.includes(searchTerm);
  });

  if (sortSelect.value === "name") {
    result.sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  if (sortSelect.value === "price-low") {
    result.sort((a, b) =>
      (a.price || Infinity) - (b.price || Infinity)
    );
  }

  if (sortSelect.value === "price-high") {
    result.sort((a, b) =>
      (b.price || 0) - (a.price || 0)
    );
  }

  if (sortSelect.value === "featured") {
    result.sort((a, b) =>
      Number(b.is_featured) - Number(a.is_featured)
    );
  }

  return result;
}

/* Category buttons */

function renderFilters() {
  const categories = [
    "All",
    ...new Set(products.map(product => product.category).filter(Boolean))
  ];

  filters.innerHTML = categories.map(category => `
    <button
      type="button"
      class="products-filter ${category === activeCategory ? "active" : ""}"
      data-category="${safeText(category)}"
      aria-pressed="${category === activeCategory}">
      ${safeText(category)}
    </button>
  `).join("");
}

/* Product cards */

function renderProducts() {
  const visible = getVisibleProducts();

  total.textContent =
    `${visible.length} product${visible.length === 1 ? "" : "s"}`;

  empty.hidden = visible.length > 0;
  grid.hidden = visible.length === 0;

  grid.innerHTML = visible.map(product => {
    const priceText = formatPrice(product.price);

    const image = product.image
      ? `<img
           src="${safeText(product.image)}"
           alt="${safeText(product.name)}"
           loading="lazy"
           onerror="this.style.visibility='hidden'">`
      : "";

    return `
      <article class="products-card">

        <div class="products-card-image">
          ${image}
          <span class="products-card-tag">
            ${safeText(product.category)}
          </span>
        </div>

        <div class="products-card-body">

          <h3>${safeText(product.name)}</h3>

          <p>${safeText(product.description)}</p>

          <div class="products-card-bottom">

            ${
              priceText
                ? `<span class="products-price">${priceText}</span>`
                : `<span class="products-price pending">Price to be announced</span>`
            }

            <a class="products-card-link" href="contact.html">
              Enquire <i class="fa-solid fa-arrow-right"></i>
            </a>

          </div>
        </div>
      </article>
    `;
  }).join("");
}

/* Initialise product page */

async function initProducts() {
  document.getElementById("current-year").textContent =
    new Date().getFullYear();

  try {
    const liveProducts = await fetchProducts();

    if (liveProducts.length) {
      products = liveProducts;

      status.textContent =
        "Showing the live product catalogue from Supabase.";
    } else {
      products = LOCAL_PRODUCTS;

      status.textContent =
        "Supabase is connected, but the product table is empty. Showing your existing product images.";
    }

  } catch (error) {
    console.error("Supabase product catalogue:", error);

    products = LOCAL_PRODUCTS;

    status.textContent =
      "Showing existing product images. Supabase could not be reached or the product query needs checking.";
  }

  renderFilters();
  renderProducts();
}

/* Search event */

searchInput.addEventListener("input", () => {
  searchTerm = searchInput.value.trim().toLowerCase();
  renderProducts();
});

/* Sort event */

sortSelect.addEventListener("change", renderProducts);

/* Category event */

filters.addEventListener("click", event => {
  const button = event.target.closest("[data-category]");

  if (!button) return;

  activeCategory = button.dataset.category;

  renderFilters();
  renderProducts();
});

/* Mobile sidebar */

const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");
const mobileOverlay = document.getElementById("mobileOverlay");

function closeMobileMenu() {
  sidebar?.classList.remove("active");
  mobileOverlay?.classList.remove("active");
  document.body.classList.remove("menu-open");
}

menuToggle?.addEventListener("click", () => {
  sidebar?.classList.toggle("active");
  mobileOverlay?.classList.toggle("active");
  document.body.classList.toggle("menu-open");
});

mobileOverlay?.addEventListener("click", closeMobileMenu);

sidebar?.querySelectorAll(".sidebar-nav a").forEach(link => {
  link.addEventListener("click", closeMobileMenu);
});

/* Start */

initProducts();
