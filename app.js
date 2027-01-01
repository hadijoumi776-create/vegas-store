
const supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_KEY
);

let products = [];
let cart = [];
let isAdmin = false;
let selectedProductCategory = "all";
const money = n => Number(n).toLocaleString("fa-IR");

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);
}

function safeImage(url) {
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol)
      ? parsed.href : "";
  } catch {
    return "";
  }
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
    grid.innerHTML = "خطا در دریافت محصولات";
    console.error(error);
    return;
  }

  products = data || [];

  let filter = document.getElementById("productCategoryFilter");

  if (!filter) {
    filter = document.createElement("select");
    filter.id = "productCategoryFilter";
    filter.style.cssText =
      "display:block;width:90%;max-width:350px;margin:20px auto;padding:12px;border:1px solid #c8a76a;border-radius:10px;background:#fff;font-size:15px;";

    grid.parentNode.insertBefore(filter, grid);

    filter.addEventListener("change", () => {
      selectedProductCategory = filter.value;
      renderProducts();
    });
  }

  const categories = [
    ...new Set(
      products
        .map(p => String(p.category || "").trim())
        .filter(Boolean)
    )
  ].sort();

  filter.innerHTML =
    '<option value="all">همه محصولات</option>' +
    categories.map(category =>
      `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
    ).join("");

  if (!categories.includes(selectedProductCategory)) {
    selectedProductCategory = "all";
  }

  filter.value = selectedProductCategory;

  function renderProducts() {
    const visibleProducts =
      selectedProductCategory === "all"
        ? products
        : products.filter(
            p => String(p.category || "").trim() === selectedProductCategory
          );

    if (!visibleProducts.length) {
      grid.innerHTML = "محصولی در این دسته‌بندی وجود ندارد.";
      return;
    }

    grid.innerHTML = visibleProducts.map(p => {
      const img = safeImage(p.image_url);

      return `
        <div class="product">
          <div class="product-img">
            ${img
              ? `<img src="${escapeHTML(img)}" alt="${escapeHTML(p.name)}">`
              : "👜"}
          </div>

          <h3>${escapeHTML(p.name)}</h3>

          <p class="product-category">
            ${escapeHTML(p.category || "")}
          </p>

          <strong class="product-price">
            ${money(p.price)} تومان
          </strong>

          <div class="product-actions">
            <button class="add-cart-btn" onclick="addCart('${escapeHTML(p.id)}')">
              افزودن به سبد خرید
            </button>
          </div>

          ${isAdmin ? `
            <div class="product-admin-actions">
              <button onclick="editProduct('${escapeHTML(p.id)}')">ویرایش</button>
              <button onclick="deleteProduct('${escapeHTML(p.id)}')">حذف</button>
            </div>
          ` : ""}
        </div>
      `;
    }).join("");
  }

  renderProducts();
}
function saveCart() {
  localStorage.setItem("vegasCart", JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const count = document.getElementById("cartCount");
  if (!count) return;

  count.innerText = cart.reduce(
    (sum, item) => sum + item.quantity, 0
  );
}

function addCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;

  const existing = cart.find(item => item.id === id);

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ id, quantity: 1 });
  }

  saveCart();
  alert("محصول به سبد خرید اضافه شد");
}

function openCart() {
  document.getElementById("cartModal").style.display = "block";
  renderCart();
}

function closeCart() {
  document.getElementById("cartModal").style.display = "none";
}

function changeCart(id, amount) {
  const item = cart.find(x => x.id === id);
  if (!item) return;

  item.quantity += amount;

  if (item.quantity <= 0) {
    cart = cart.filter(x => x.id !== id);
  }

  saveCart();
  renderCart();
}

function removeCart(id) {
  cart = cart.filter(x => x.id !== id);
  saveCart();
  renderCart();
}

function renderCart() {
  const container = document.getElementById("cartItems");
  const totalElement = document.getElementById("cartTotal");
  const orderForm = document.getElementById("orderForm");
  if (!container || !totalElement) return;

if (cart.length === 0) {
  container.innerHTML = "سبد خرید شما خالی است.";
  totalElement.innerText = "۰ تومان";

  if (orderForm) orderForm.style.display = "none";
  return;
}

if (orderForm) {
  orderForm.style.setProperty("display", "block", "important");
}  

  let total = 0;

  container.innerHTML = cart.map(item => {
    const product = products.find(p => p.id === item.id);
    if (!product) return "";

    const subtotal = Number(product.price) * item.quantity;
    total += subtotal;

    return `
      <div style="border-bottom:1px solid #ddd;padding:12px 0">
        <strong>${escapeHTML(product.name)}</strong>
        <p>${money(product.price)} تومان</p>
        <button onclick="changeCart('${item.id}', -1)">−</button>
        <span>${item.quantity}</span>
        <button onclick="changeCart('${item.id}', 1)">+</button>
        <button onclick="removeCart('${item.id}')">حذف</button>
        <p>جمع: ${money(subtotal)} تومان</p>
      </div>
    `;
  }).join("");

  totalElement.innerText = money(total) + " تومان";
}

try {
  const savedCart = JSON.parse(
    localStorage.getItem("vegasCart") || "[]"
  );

  if (Array.isArray(savedCart)) {
    cart = savedCart.filter(item =>
      item &&
      typeof item.id === "string" &&
      Number.isInteger(item.quantity) &&
      item.quantity > 0
    );
  }
} catch {
  cart = [];
}

updateCartCount();



function createAdminPanel() {
  if (document.getElementById("vegasAdmin")) return;

  document.body.insertAdjacentHTML("beforeend", `
    <style>
      #vegasAdmin {
        position:fixed;bottom:18px;left:18px;z-index:9999;
        font-family:inherit;
      }
      #vegasAdmin button {
        cursor:pointer;padding:10px 15px;margin:4px;
        border:0;border-radius:8px;background:#222;color:white;
      }
      #vegasAdmin .admin-box {
        display:none;position:fixed;inset:5%;
        max-width:500px;margin:auto;overflow:auto;
        background:white;color:#222;padding:20px;
        border-radius:14px;box-shadow:0 0 0 100vmax #0009;
        height:max-content;max-height:90vh;
      }
      #vegasAdmin input {
        display:block;width:100%;box-sizing:border-box;
        padding:12px;margin:9px 0;border:1px solid #ccc;
        border-radius:7px;
      }
      #vegasAdmin .admin-box button { background:#222;color:white; }
      #vegasAdmin .admin-box .close { background:#777; }
      #vegasAdmin .admin-tab { background:#777 !important; }
      #vegasAdmin .admin-tab.active { background:#b18b48 !important; }
      #vegasAdmin .order-card {
        border:1px solid #ddd;border-radius:10px;
        padding:12px;margin:12px 0;overflow-wrap:anywhere;
      }
      #vegasAdmin .order-card select {
        width:100%;padding:10px;margin-top:8px;
      }
    </style>

    <div id="vegasAdmin">
      <button id="adminOpen">ورود مدیر</button>

      <div class="admin-box" id="adminBox">
        <button class="close" id="adminClose">بستن</button>
        <h2>مدیریت فروشگاه VEGAS</h2>

        <div id="loginArea">
          <h3>ورود مدیر</h3>
          <input id="adminEmail" type="email" placeholder="ایمیل مدیر">
          <input id="adminPassword" type="password" placeholder="رمز عبور">
          <button id="loginButton">ورود</button>
          <p id="adminMessage"></p>
        </div>

        <div id="manageArea" style="display:none">

          <button class="admin-tab active" id="productsTab">
            مدیریت محصولات
          </button>

          <button class="admin-tab" id="ordersTab">
            مدیریت سفارش‌ها
          </button>

          <div id="productsArea">
            <h3>مدیریت محصولات</h3>
            <input id="productName" placeholder="نام محصول">
            <input id="productPrice" type="number" min="0" placeholder="قیمت به تومان">
            <input id="productCategory" placeholder="دسته‌بندی">
            <input id="productDescription" placeholder="توضیحات">

            <label for="productImage">انتخاب عکس از گالری گوشی:</label>
            <input id="productImage" type="file" accept="image/*">

            <button id="saveProduct">ذخیره محصول</button>
            <button id="cancelEdit" style="display:none">لغو ویرایش</button>
            <p id="saveMessage"></p>
          </div>

<div id="ordersArea" style="display:none">
  <h3>مدیریت سفارش‌ها</h3>

  <button id="refreshOrders">به‌روزرسانی سفارش‌ها</button>

  <select id="orderStatusFilter">
    <option value="all">همه سفارش‌ها</option>
    <option value="pending">در انتظار تأیید</option>
    <option value="confirmed">تأیید شده</option>
    <option value="preparing">در حال آماده‌سازی</option>
    <option value="shipped">ارسال شده</option>
    <option value="delivered">تحویل داده شده</option>
    <option value="cancelled">لغو شده</option>
  </select>

  <div id="ordersList">برای مشاهده سفارش‌ها وارد این بخش شوید.</div>
</div>

          <button id="logoutButton">خروج مدیر</button>
        </div>
      </div>
    </div>
  `);

  const box = document.getElementById("adminBox");

  document.getElementById("adminOpen").onclick = () => {
    box.style.display = "block";
  };

  document.getElementById("adminClose").onclick = () => {
    box.style.display = "none";
  };

  document.getElementById("loginButton").onclick = loginAdmin;
  document.getElementById("saveProduct").onclick = saveProduct;
  document.getElementById("logoutButton").onclick = logoutAdmin;
  document.getElementById("cancelEdit").onclick = clearForm;

  document.getElementById("productsTab").onclick = () => {
    document.getElementById("productsArea").style.display = "block";
    document.getElementById("ordersArea").style.display = "none";
    document.getElementById("productsTab").classList.add("active");
    document.getElementById("ordersTab").classList.remove("active");
  };

  document.getElementById("ordersTab").onclick = () => {
    document.getElementById("productsArea").style.display = "none";
    document.getElementById("ordersArea").style.display = "block";
    document.getElementById("ordersTab").classList.add("active");
    document.getElementById("productsTab").classList.remove("active");
    showOrders();
  };

  document.getElementById("refreshOrders").onclick = showOrders;
document.getElementById("orderStatusFilter").onchange = showOrders;
}
async function showOrders() {
  const list = document.getElementById("ordersList");
  if (!list) return;

  list.innerHTML = "در حال دریافت سفارش‌ها...";

  const { data, error } = await supabaseClient
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    list.innerHTML = "خطا در دریافت سفارش‌ها: " + error.message;
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = "هنوز سفارشی ثبت نشده است.";
    return;
  }

  const filter = document.getElementById("orderStatusFilter");
  const selectedStatus = filter ? filter.value : "all";

  const filteredData = selectedStatus === "all"
    ? data
    : data.filter(order => order.status === selectedStatus);

  if (filteredData.length === 0) {
    list.innerHTML = "سفارشی با این وضعیت پیدا نشد.";
    return;
  }

  const safe = value => String(value ?? "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]
  );

  const statuses = {
    pending: "در انتظار تأیید",
    confirmed: "تأیید شده",
    preparing: "در حال آماده‌سازی",
    shipped: "ارسال شده",
    delivered: "تحویل داده شده",
    cancelled: "لغو شده"
  };

  list.innerHTML = filteredData.map(order => {
    const items = Array.isArray(order.items)
      ? order.items.map(item =>
          `<p>${safe(item.name)} - تعداد: ${safe(item.quantity)} - قیمت: ${Number(item.price || 0).toLocaleString("fa-IR")} تومان</p>`
        ).join("")
      : "اطلاعات محصولات موجود نیست.";

    const options = Object.entries(statuses).map(([value, label]) =>
      `<option value="${value}" ${order.status === value ? "selected" : ""}>${label}</option>`
    ).join("");

    return `
      <div class="order-card">
        <h3>سفارش شماره: ${safe(order.id)}</h3>
        <p>نام مشتری: ${safe(order.customer_name)}</p>
        <p>موبایل: ${safe(order.phone)}</p>
        <p>آدرس: ${safe(order.address)}</p>
        <p>کد پستی: ${safe(order.postal_code)}</p>
        <p>توضیحات: ${safe(order.description)}</p>
        <hr>
        <strong>محصولات سفارش:</strong>
        ${items}
        <h3>مبلغ کل: ${Number(order.total || 0).toLocaleString("fa-IR")} تومان</h3>

        <p>وضعیت سفارش: ${safe(statuses[order.status] || order.status)}</p>

        <select onchange="updateOrderStatus('${safe(order.id)}', this.value)">
          ${options}
        </select>

        <p>تاریخ: ${safe(order.created_at)}</p>
      </div>
    `;
  }).join("");
}

async function checkAdmin() {
  const { data: { user } } = await supabaseClient.auth.getUser();

  isAdmin = false;

  if (user) {
    const { data, error } = await supabaseClient
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    isAdmin = !error && !!data;
  }

  document.getElementById("loginArea").style.display =
    isAdmin ? "none" : "block";

  document.getElementById("manageArea").style.display =
    isAdmin ? "block" : "none";

  document.getElementById("adminOpen").innerText =
    isAdmin ? "مدیریت محصولات" : "ورود مدیر";

  await showProducts();
}

async function loginAdmin() {
  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;
  const message = document.getElementById("adminMessage");

  if (!email || !password) {
    message.innerText = "ایمیل و رمز عبور را وارد کنید.";
    return;
  }

  message.innerText = "در حال ورود...";

  const { error } = await supabaseClient.auth.signInWithPassword({
    email, password
  });

  if (error) {
    message.innerText = "ورود ناموفق بود: " + error.message;
    return;
  }

  await checkAdmin();

  if (!isAdmin) {
    message.innerText = "این حساب دسترسی مدیریت ندارد.";
    await supabaseClient.auth.signOut();
    return;
  }

  message.innerText = "با موفقیت وارد شدید.";
}


async function saveProduct() {
  if (!isAdmin) return;

  const name = document.getElementById("productName").value.trim();
  const price = Number(document.getElementById("productPrice").value);
  const category = document.getElementById("productCategory").value.trim();
  const description = document.getElementById("productDescription").value.trim();
  const imageFile = document.getElementById("productImage").files[0];
  const message = document.getElementById("saveMessage");

  if (!name || !Number.isSafeInteger(price) || price < 0) {
    message.innerText = "نام و قیمت معتبر وارد کنید.";
    return;
  }

  if (imageFile) {
    if (!imageFile.type.startsWith("image/")) {
      message.innerText = "لطفاً فقط عکس انتخاب کنید.";
      return;
    }

    if (imageFile.size > 5 * 1024 * 1024) {
      message.innerText = "حجم عکس نباید بیشتر از ۵ مگابایت باشد.";
      return;
    }
  }

  const button = document.getElementById("saveProduct");
  const editingId = button.dataset.editing;

  const existingProduct = products.find(p => p.id === editingId);
  let image_url = existingProduct?.image_url || null;

  button.disabled = true;
  message.innerText = "در حال ذخیره محصول...";

  try {
    if (imageFile) {
      const extension = ({
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif"
      })[imageFile.type];

      if (!extension) {
        message.innerText = "فرمت عکس باید JPG، PNG، WEBP یا GIF باشد.";
        return;
      }

      const filePath =
        Date.now() + "-" +
        Math.random().toString(36).slice(2) +
        "." + extension;

      const { error: uploadError } = await supabaseClient
        .storage
        .from("product-images")
        .upload(filePath, imageFile, {
          cacheControl: "3600",
          contentType: imageFile.type,
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data } = supabaseClient
        .storage
        .from("product-images")
        .getPublicUrl(filePath);

      image_url = data.publicUrl;
    }

    const values = {
      name,
      price,
      category,
      description,
      image_url
    };

    let result;

    if (editingId) {
      result = await supabaseClient
        .from("products")
        .update(values)
        .eq("id", editingId);
    } else {
      result = await supabaseClient
        .from("products")
        .insert(values);
    }

    if (result.error) throw result.error;

    message.innerText = "محصول با موفقیت ذخیره شد.";
    clearForm();
    await showProducts();

  } catch (error) {
    message.innerText = "خطا: " + error.message;
  } finally {
    button.disabled = false;
  }
}



function editProduct(id) {
  if (!isAdmin) return;

  const p = products.find(x => x.id === id);
  if (!p) return;

  document.getElementById("productName").value = p.name;
  document.getElementById("productPrice").value = p.price;
  document.getElementById("productCategory").value = p.category || "";
  document.getElementById("productDescription").value = p.description || "";

  document.getElementById("saveProduct").dataset.editing = id;
  document.getElementById("saveProduct").innerText = "ذخیره ویرایش";
  document.getElementById("cancelEdit").style.display = "inline-block";
  document.getElementById("adminBox").style.display = "block";
}

async function deleteProduct(id) {
  if (!isAdmin) return;
  if (!confirm("این محصول حذف شود؟")) return;

  const { error } = await supabaseClient
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    alert("خطا در حذف: " + error.message);
    return;
  }

  alert("محصول حذف شد.");
  await showProducts();
}

function clearForm() {
  ["productName", "productPrice", "productCategory",
   "productDescription", "productImage"].forEach(id => {
    document.getElementById(id).value = "";
  });

  const button = document.getElementById("saveProduct");
  delete button.dataset.editing;
  button.innerText = "ذخیره محصول";

  document.getElementById("cancelEdit").style.display = "none";
}

async function logoutAdmin() {
  await supabaseClient.auth.signOut();
  isAdmin = false;
  clearForm();
  await checkAdmin();
}

createAdminPanel();
checkAdmin();

supabaseClient.auth.onAuthStateChange(() => {
  setTimeout(checkAdmin, 0);
});

async function submitOrder() {
  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  const address = document.getElementById("customerAddress").value.trim();
  const postalCode = document.getElementById("customerPostalCode").value.trim();
  const description = document.getElementById("orderDescription").value.trim();
  const message = document.getElementById("orderMessage");

  if (!name || !phone || !address) {
    message.innerText = "لطفاً نام، شماره موبایل و آدرس را وارد کنید.";
    return;
  }

  if (cart.length === 0) {
    message.innerText = "سبد خرید شما خالی است.";
    return;
  }

  const items = cart.map(item => {
    const product = products.find(p => p.id === item.id);
    return {
      id: item.id,
      name: product?.name || "محصول",
      price: Number(product?.price || 0),
      quantity: item.quantity
    };
  });

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  const trackingCode = "VG-" +
    crypto.randomUUID().replace(/-/g, "").substring(0, 10).toUpperCase();

  message.innerText = "در حال ثبت سفارش...";

  const { error } = await supabaseClient
    .from("orders")
    .insert([{
      customer_name: name,
      phone: phone,
      address: address,
      postal_code: postalCode,
      description: description,
      items: items,
      total: total,
      status: "pending",
      tracking_code: trackingCode
    }]);

  if (error) {
    console.error(error);
    message.innerText = "خطا: " + error.message;
    return;
  }

  cart = [];
  saveCart();
  updateCartCount();

  document.getElementById("customerName").value = "";
  document.getElementById("customerPhone").value = "";
  document.getElementById("customerAddress").value = "";
  document.getElementById("customerPostalCode").value = "";
  document.getElementById("orderDescription").value = "";

  message.innerHTML =
    "سفارش شما با موفقیت ثبت شد.<br>" +
    "کد پیگیری شما: <strong>" + trackingCode + "</strong><br>" +
    "این کد را برای پیگیری سفارش نگه دارید.";

  message.style.color = "green";

  const container = document.getElementById("cartItems");
  const totalElement = document.getElementById("cartTotal");

  if (container) container.innerHTML = "سفارش شما ثبت شد.";
  if (totalElement) totalElement.innerText = "۰ تومان";

  const orderForm = document.getElementById("orderForm");
  if (orderForm) orderForm.style.display = "block";
}
async function trackOrder() {
  const input = document.getElementById("trackingCodeInput");
  const result = document.getElementById("trackingResult");

  const code = input.value.trim().toUpperCase();

  if (!code) {
    result.innerText = "لطفاً کد پیگیری را وارد کنید.";
    return;
  }

  result.innerText = "در حال بررسی سفارش...";

  const { data, error } = await supabaseClient.rpc(
    "track_order",
    { p_tracking_code: code }
  );

  if (error) {
    console.error(error);
    result.innerText = "خطا در بررسی سفارش. دوباره تلاش کنید.";
    return;
  }

  if (!data || data.length === 0) {
    result.innerText = "سفارشی با این کد پیگیری پیدا نشد.";
    return;
  }

  const order = data[0];

  const statuses = {
    pending: "در انتظار تأیید",
    confirmed: "تأیید شده",
    preparing: "در حال آماده‌سازی",
    shipped: "ارسال شده",
    delivered: "تحویل داده شده",
    cancelled: "لغو شده"
  };

  result.innerText =
    "وضعیت سفارش: " +
    (statuses[order.status] || order.status) +
    "\nتاریخ ثبت: " +
    new Date(order.created_at).toLocaleDateString("fa-IR");
}
async function updateOrderStatus(orderId, newStatus) {
  if (!isAdmin) {
    alert("فقط مدیر می‌تواند وضعیت سفارش را تغییر دهد.");
    return;
  }

  const allowedStatuses = [
    "pending",
    "confirmed",
    "preparing",
    "shipped",
    "delivered",
    "cancelled"
  ];

  if (!allowedStatuses.includes(newStatus)) {
    alert("وضعیت انتخاب‌شده معتبر نیست.");
    return;
  }

  const { error } = await supabaseClient
    .from("orders")
    .update({ status: newStatus })
    .eq("id", orderId);

  if (error) {
    console.error(error);
    alert("خطا در تغییر وضعیت: " + error.message);
    return;
  }

  alert("وضعیت سفارش با موفقیت تغییر کرد.");
  await showOrders();
}