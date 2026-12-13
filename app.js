const products = [
 {id:1,name:"کیف دستی کلاسیک",price:1250000,category:"دستی"},
 {id:2,name:"کیف دوشی وگاس",price:980000,category:"دوشی"},
 {id:3,name:"کیف مجلسی طلایی",price:1490000,category:"مجلسی"}
];

let cart = [];

const money = n => n.toLocaleString("fa-IR");

function showProducts(){
 const grid = document.getElementById("productGrid");
 if(!grid) return;

 grid.innerHTML = products.map(p => `
 <div class="product">
 <div class="product-img">👜</div>
 <h3>${p.name}</h3>
 <p>${p.category}</p>
 <strong>${money(p.price)} تومان</strong>
 <button onclick="addCart(${p.id})">افزودن به سبد</button>
 </div>
 `).join("");
}

function addCart(id){
 const p = products.find(x=>x.id===id);
 cart.push(p);
 const count = document.getElementById("cartCount");
 if(count) count.innerText = cart.length;
 alert("محصول به سبد خرید اضافه شد");
}

showProducts();
