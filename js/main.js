// --- Data & DOM Elements ---
let inventory=[], cart={};
const inventoryEl=document.getElementById('inventory');
const cartLinesEl=document.getElementById('cartLines');
const subtotalEl=document.getElementById('subtotal');
const changeOutputEl=document.getElementById('changeOutput');
const searchInput=document.getElementById('search');
const categoryFilter=document.getElementById('categoryFilter');
const menuBtn=document.getElementById('menuBtn');
const cartPanel=document.getElementById('cartPanel');
const historyPanel=document.getElementById('historyPanel');
const cashInput=document.getElementById('cashInput');
const addItemModal=document.getElementById('addItemModal');
const newItemName=document.getElementById('newItemName');
const newItemPrice=document.getElementById('newItemPrice');
const newItemCategory=document.getElementById('newItemCategory');
const newItemImage=document.getElementById('newItemImage');
const removeItemModal = document.getElementById('removeItemModal');
const removeItemList = document.getElementById('removeItemList');
const cancelRemoveItem = document.getElementById('cancelRemoveItem');
const openRemove = document.getElementById('openRemove');
const openAdd = document.getElementById('openAdd');

// --- UID & Storage ---
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function saveInv(){localStorage.setItem('pos_inventory_v1',JSON.stringify(inventory));}
function loadInv(){try{inventory=JSON.parse(localStorage.getItem('pos_inventory_v1'))||[];}catch(e){inventory=[];}}
function loadHistory(){try{return JSON.parse(localStorage.getItem('pos_history_v1'))||[];}catch(e){return[];}}
function saveHistory(h){localStorage.setItem('pos_history_v1',JSON.stringify(h));}

// --- Inventory Rendering ---
function renderInventory(){
    const search=searchInput.value.toLowerCase();
    const category=categoryFilter.value;
    inventoryEl.innerHTML='';
    inventory.filter(it=>(category==='all'||it.category===category)&&(it.name.toLowerCase().includes(search)||it.code?.toLowerCase().includes(search))).forEach(it=>{
        const el=document.createElement('div');
        el.className='item';
        el.innerHTML=`
        ${it.image?`<img src='${it.image}' alt='${it.name}'>`:''}
        <div class="item-content">
            <strong>${it.name}</strong>
            <div>Category: ${it.category}</div>
            <div>₱${it.price.toFixed(2)}</div>
            <button onclick="addToCart('${it.id}')">Add</button>
        </div>`;
        inventoryEl.appendChild(el);
    });
}

// --- Cart Functions ---
function addToCart(id){
    const it=inventory.find(x=>x.id===id); if(!it) return;
    if(!cart[id]) cart[id]={item:it,qty:0};
    cart[id].qty+=1;
    renderCart();
}
function renderCart(){
    cartLinesEl.innerHTML='';
    Object.values(cart).forEach(line=>{
        const l=document.createElement('div');
        l.className='line';
        l.innerHTML=`<div style='flex:1;display:flex;gap:8px;align-items:center'>${line.item.image?`<img src='${line.item.image}' style='width:48px;height:48px;object-fit:cover;border-radius:6px'>`:''}<div style='min-width:0'><div style='font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>${line.item.name}</div><div style='font-size:12px;opacity:0.8'>₱${(line.item.price*line.qty).toFixed(2)} x ${line.qty} = ₱${(line.item.price*line.qty).toFixed(2)}</div></div></div><div style='display:flex;flex-direction:column;gap:6px;align-items:flex-end'><div style='display:flex;gap:6px'><button style='padding:4px 8px' onclick="changeQty('${line.item.id}',-1)">-</button><button style='padding:4px 8px' onclick="changeQty('${line.item.id}',1)">+</button></div></div>`;
        cartLinesEl.appendChild(l);
    });
    subtotalEl.textContent='₱'+Object.values(cart).reduce((s,l)=>s+l.item.price*l.qty,0).toFixed(2);
    updateSales();
}
function changeQty(id,delta){if(!cart[id]) return;cart[id].qty+=delta;if(cart[id].qty<=0) delete cart[id]; renderCart();}
function clearCart(){cart={}; renderCart();}
function parseCurrencyInput(v){const cleaned=String(v).replace(/[^0-9.\-]/g,'');const n=parseFloat(cleaned);return isNaN(n)?0:n;}
function updateSales(){const subtotal=Object.values(cart).reduce((s,l)=>s+l.item.price*l.qty,0);const cash=parseCurrencyInput(cashInput.value);const change=cash-subtotal;changeOutputEl.textContent=(change>=0?change:0).toFixed(2);}

// --- Sales History ---
function renderHistory(){
    const hist=loadHistory();
    const historyListEl=document.getElementById('historyList');
    historyListEl.innerHTML='';
    if(!hist.length){historyListEl.innerHTML='<div style="text-align:center;opacity:0.7">No sales yet</div>'; return;}
    hist.forEach(s=>{
        const el=document.createElement('div');
        el.style.display='flex'; el.style.justifyContent='space-between'; el.style.padding='8px 0'; el.style.borderBottom='1px dashed rgba(255,255,255,0.03)';
        el.innerHTML=`<div style='flex:1'>${new Date(s.time).toLocaleString()}</div><div style='min-width:80px;text-align:right;font-weight:700'>₱${s.subtotal.toFixed(2)}</div>`;
        el.addEventListener('click',()=>{
            const d=document.createElement('div'); d.style.position='fixed'; d.style.inset=0; d.style.display='flex'; d.style.alignItems='center'; d.style.justifyContent='center'; d.style.background='rgba(0,0,0,0.6)';
            d.innerHTML=`<div style='background:#071023;color:#e6eef6;padding:16px;border-radius:8px;min-width:280px;max-width:480px'><h4 style='margin:0 0 8px 0'>Sale details</h4><div style='max-height:300px;overflow:auto'>${s.items.map(it=>`<div style="display:flex;justify-content:space-between;padding:6px 0"><div>${it.name} x ${it.qty}</div><div>₱${(it.price*it.qty).toFixed(2)}</div></div>`).join('')}</div><div style='display:flex;justify-content:flex-end;margin-top:12px'><button id="closeDetail">Close</button></div></div>`;
            document.body.appendChild(d);
            document.getElementById('closeDetail').addEventListener('click',()=>document.body.removeChild(d));
        });
        historyListEl.appendChild(el);
    });
}

// --- Checkout ---
function checkout(){
    const subtotal=Object.values(cart).reduce((s,l)=>s+l.item.price*l.qty,0);
    if(subtotal<=0){alert('Cart is empty'); return;}
    const cash=parseCurrencyInput(cashInput.value);
    if(cash<subtotal){alert('Please input sufficient Cash amount'); return;}
    const itemsArr=Object.values(cart).map(l=>({id:l.item.id,name:l.item.name,price:l.item.price,qty:l.qty}));
    const hist=loadHistory();
    hist.unshift({id:uid(),time:new Date().toISOString(),items:itemsArr,subtotal});
    saveHistory(hist);
    cart={}; renderCart(); renderHistory();
    historyPanel.style.display='flex'; cartPanel.style.display='none';
    alert('Sale recorded');
}

// --- Add Item Modal ---
openAdd.addEventListener('click',()=>{addItemModal.style.display='flex';});
document.getElementById('cancelNewItem').addEventListener('click',()=>{addItemModal.style.display='none';});
document.getElementById('saveNewItem').addEventListener('click',()=>{
    const name=newItemName.value.trim();
    const price=parseFloat(newItemPrice.value);
    const category=newItemCategory.value;
    const file=newItemImage.files[0];
    if(!name||isNaN(price)){alert('Enter valid name and price'); return;}
    if(file){
        const reader=new FileReader();
        reader.onload=function(e){
            inventory.push({id:uid(),name,price,category,image:e.target.result});
            saveInv(); renderInventory(); addItemModal.style.display='none';
            newItemName.value=''; newItemPrice.value=''; newItemCategory.value='Drinks'; newItemImage.value='';
        };
        reader.readAsDataURL(file);
    }else{
        inventory.push({id:uid(),name,price,category,image:''});
        saveInv(); renderInventory(); addItemModal.style.display='none';
        newItemName.value=''; newItemPrice.value=''; newItemCategory.value='Drinks';
    }
});

// --- Remove Item Modal ---
openRemove.addEventListener('click', () => { renderRemoveList(); removeItemModal.style.display='flex'; });
cancelRemoveItem.addEventListener('click', () => { removeItemModal.style.display='none'; });
function renderRemoveList() {
    removeItemList.innerHTML='';
    if(!inventory.length){removeItemList.innerHTML='<div style="opacity:0.7;text-align:center;">No items to remove</div>'; return;}
    inventory.forEach(it=>{
        const div=document.createElement('div');
        div.style.display='flex'; div.style.justifyContent='space-between'; div.style.alignItems='center'; div.style.padding='6px 0';
        div.innerHTML=`<div>${it.name} - ₱${it.price.toFixed(2)}</div><button style="background:#f87171;color:#fff;border:none;padding:4px 8px;border-radius:6px" onclick="removeItem('${it.id}')">Remove</button>`;
        removeItemList.appendChild(div);
    });
}
function removeItem(id){inventory=inventory.filter(x=>x.id!==id); saveInv(); renderInventory(); renderRemoveList();}

// --- Search & Filters ---
searchInput.addEventListener('input',renderInventory);
categoryFilter.addEventListener('change',renderInventory);
// Added new Checkout buttons navigation
document.getElementById('goToCart').addEventListener('click', ()=>{
    cartPanel.style.display = 'flex';
    historyPanel.style.display = 'none';
    window.scrollTo({top: cartPanel.offsetTop, behavior: 'smooth'});
});
document.getElementById('goToCartMobile').addEventListener('click', ()=>{
    cartPanel.style.display = 'flex';
    historyPanel.style.display = 'none';
    burgerDropdown.style.display='none';
});
// --- History Toggle ---
menuBtn.addEventListener('click',()=>{historyPanel.classList.toggle('show'); cartPanel.style.display=historyPanel.classList.contains('show')?'none':'flex';});

// --- Checkout & Clear ---
document.getElementById('checkoutBtn').addEventListener('click',checkout);
document.getElementById('clearCart').addEventListener('click',clearCart);
cashInput.addEventListener('input',updateSales);

// --- Mobile Burger Menu ---
const burgerBtn = document.getElementById('burgerBtn');
const burgerDropdown = document.getElementById('burgerDropdown');
const cartBtnMobile = document.getElementById('cartBtnMobile');

burgerBtn.addEventListener('click', () => {
    burgerDropdown.style.display = burgerDropdown.style.display === 'flex' ? 'none' : 'flex';
});

// Auto-hide dropdown when clicking outside
document.addEventListener('click', (e) => {
    if (!burgerDropdown.contains(e.target) && e.target !== burgerBtn) {
        burgerDropdown.style.display = 'none';
    }
});

// Mobile buttons functionality
document.getElementById('openAddMobile').addEventListener('click', () => { 
    addItemModal.style.display='flex'; 
    burgerDropdown.style.display='none';
});
document.getElementById('openRemoveMobile').addEventListener('click', () => { 
    renderRemoveList(); 
    removeItemModal.style.display='flex'; 
    burgerDropdown.style.display='none';
});
document.getElementById('menuBtnMobile').addEventListener('click', () => { 
    historyPanel.classList.toggle('show'); 
    cartPanel.style.display = historyPanel.classList.contains('show') ? 'none' : 'flex'; 
    burgerDropdown.style.display='none';
});
cartBtnMobile.addEventListener('click', () => { 
    cartPanel.style.display = cartPanel.style.display === 'flex' ? 'none' : 'flex'; 
    historyPanel.style.display = 'none';
    burgerDropdown.style.display='none';
});

// --- Init ---
loadInv(); renderInventory(); renderHistory(); updateSales();
