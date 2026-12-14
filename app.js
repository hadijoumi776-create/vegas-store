

const supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_KEY
);

let products = [];
let cart = [];

const money = n => Number(n).toLocaleString("fa-IR");

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

async function showProducts() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  grid.innerHTML = "در حال دریافت محصولات...";

  const { data, error } = await supabaseClient
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    grid.innerHTML = "خطا در دریافت محصولات. اتصال دیتابیس را بررسی کنید.";
    console.error(error);
    return;
  }

  products = data || [];

  if (products.length === 0) {
    grid.innerHTML = "هنوز محصولی به فروشگاه اضافه نشده است.";
    return;
  }

  grid.innerHTML = products.map(p => `
    <div class="product">
      <div class="product-img">
        ${p.image_url
          ? `<img src="${escapeHTML(p.image_url)}" alt="${escapeHTML(p.name)}" style="width:100%;height:180px;object-fit:cover;">`
          : "👜"}
      </div>
      <h3>${escapeHTML(p.name)}</h3>
      <p>${escapeHTML(p.category || "")}</p>
      <strong>${money(p.price)} تومان</strong>
      <button onclick="addCart('${escapeHTML(p.id)}')">
        افزودن به سبد
      </button>
    </div>
  `).join("");
}

function addCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;

  cart.push(product);

  const count = document.getElementById("cartCount");
  if (count) count.innerText = cart.length;

  alert("محصول به سبد خرید اضافه شد");
}

showProducts();
