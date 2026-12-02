const API = '/api/v1/products';
let productsCache = [];
let inventoryHasQueried = false;
let lastInventoryAction = null; // 'search' | 'top' | null
let activeFilterKey = null;

const modal = new bootstrap.Modal(document.getElementById('productModal'));
const toast = new bootstrap.Toast(document.getElementById('appToast'), { delay: 3000 });
const $ = id => document.getElementById(id);

const money = n => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
}).format(Number(n || 0));

function notify(msg) {
    $('toastMessage').textContent = msg;
    toast.show();
}

function escapeHtml(val) {
    const div = document.createElement('div');
    div.textContent = String(val ?? '');
    return div.innerHTML
        .split('"').join(String.fromCharCode(38, 35, 51, 52, 59))
        .split("'").join(String.fromCharCode(38, 35, 51, 57, 59));
}

async function request(url, options = {}) {
    const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
    return data;
}

/* ================= NAVIGATION VIEW SWITCHER ================= */

function switchView(viewName) {
    document.querySelectorAll('.side-link').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.page-view').forEach(sec => {
        sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
}

document.querySelectorAll('.side-link').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
});

/* ================= HELPER UI GENERATORS ================= */

const AVATAR_COLORS = ['av-blue', 'av-teal', 'av-purple', 'av-red', 'av-amber'];
const BAR_COLORS = ['#2563eb', '#0d9488', '#8b5cf6', '#ef4444', '#f59e0b', '#06b6d4'];

function getAvatarHtml(name, idx) {
    const letter = (name || '?').trim().charAt(0).toUpperCase();
    const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
    return `<div class="letter-avatar ${color}">${escapeHtml(letter)}</div>`;
}

function getStockVisuals(qty) {
    const q = Number(qty);
    const pct = Math.min(100, Math.round((q / 150) * 100));

    if (q === 0) {
        return {
            barColor: '#ef4444',
            pct: 0,
            pill: `<span class="status-pill st-out">Out of stock</span>`
        };
    }
    if (q <= 10) {
        return {
            barColor: '#f59e0b',
            pct: Math.max(10, pct),
            pill: `<span class="status-pill st-low">Low stock</span>`
        };
    }
    return {
        barColor: '#0d9488',
        pct: Math.max(20, pct),
        pill: `<span class="status-pill st-in">In stock</span>`
    };
}

function buildProductRow(p, idx, mode) {
    const st = getStockVisuals(p.quantity);
    const idLabel = `ID: #${p.productId}`;

    let extraCol = '';
    if (mode === 'edit') {
        extraCol = `<td class="text-end"><button class="btn-row-edit" onclick="editProduct(${p.productId})">Edit</button></td>`;
    } else if (mode === 'delete') {
        extraCol = `<td class="text-end"><button class="btn-row-delete" onclick="deleteProduct(${p.productId})">Delete</button></td>`;
    } else if (mode === 'inventory') {
        const val = Number(p.price) * Number(p.quantity);
        extraCol = `<td class="fw-bold">${money(val)}</td>`;
    }

    return `
        <tr>
            <td>
                <div class="prod-cell">
                    ${getAvatarHtml(p.productName, idx)}
                    <div>
                        <div class="prod-title">${escapeHtml(p.productName)}</div>
                        <div class="prod-sku">${idLabel}</div>
                    </div>
                </div>
            </td>
            <td><span class="cat-pill">${escapeHtml(p.category)}</span></td>
            <td class="fw-semibold">${money(p.price)}</td>
            <td>
                <div class="stock-cell">
                    <span style="min-width: 32px;">${Number(p.quantity)}</span>
                    <div class="stock-bar-bg">
                        <div class="stock-bar-fill" style="width:${st.pct}%; background:${st.barColor};"></div>
                    </div>
                </div>
            </td>
            ${mode === 'inventory' ? extraCol : ''}
            <td>${st.pill}</td>
            ${mode === 'edit' || mode === 'delete' ? extraCol : ''}
        </tr>`;
}

/* ================= VIEW 1: RENDER DASHBOARD ANALYTICS ================= */

function renderDashboard(list) {
    const total = list.length;
    const outCount = list.filter(p => Number(p.quantity) === 0).length;
    const lowCount = list.filter(p => Number(p.quantity) > 0 && Number(p.quantity) <= 10).length;
    const inCount = total - outCount - lowCount;

    const totalValue = list.reduce((sum, p) => sum + Number(p.price) * Number(p.quantity), 0);

    const catMap = {};
    list.forEach(p => {
        const c = p.category || 'Other';
        catMap[c] = (catMap[c] || 0) + Number(p.quantity);
    });
    const categories = Object.keys(catMap);

    $('kpiTotalProducts').textContent = total;
    $('kpiCategorySub').textContent = `across ${categories.length} categories`;
    $('kpiInventoryValue').textContent = money(totalValue);
    $('kpiLowStock').textContent = lowCount;
    $('kpiOutOfStock').textContent = outCount;

    const maxUnits = Math.max(1, ...Object.values(catMap));
    $('categoryBarChart').innerHTML = categories.length
        ? categories.slice(0, 6).map((cat, i) => {
            const units = catMap[cat];
            const barHeight = Math.max(14, Math.round((units / maxUnits) * 145));
            const color = BAR_COLORS[i % BAR_COLORS.length];
            return `
                <div class="bar-col">
                    <div class="bar-val">${units}</div>
                    <div class="bar-fill" style="height:${barHeight}px; background:${color};"></div>
                    <div class="bar-cat" title="${escapeHtml(cat)}">${escapeHtml(cat)}</div>
                </div>`;
        }).join('')
        : `<div class="text-muted py-5 text-center w-100">No inventory data yet</div>`;

    $('donutTotalCount').textContent = total;
    $('legendInStock').textContent = inCount;
    $('legendLowStock').textContent = lowCount;
    $('legendOutStock').textContent = outCount;

    if (total > 0) {
        const pIn = (inCount / total) * 100;
        const pLow = pIn + (lowCount / total) * 100;
        $('stockDonutRing').style.background =
            `conic-gradient(#0d9488 0% ${pIn}%, #f59e0b ${pIn}% ${pLow}%, #ef4444 ${pLow}% 100%)`;
    } else {
        $('stockDonutRing').style.background = '#e2e8f0';
    }

    const restockItems = [...list]
        .filter(p => Number(p.quantity) <= 10)
        .sort((a, b) => Number(a.quantity) - Number(b.quantity))
        .slice(0, 4);

    $('restockList').innerHTML = restockItems.length
        ? restockItems.map((p, i) => {
            const st = getStockVisuals(p.quantity);
            return `
                <div class="mini-item">
                    <div class="mini-left">
                        ${getAvatarHtml(p.productName, i + 1)}
                        <div>
                            <div class="mini-name">${escapeHtml(p.productName)}</div>
                            <div class="mini-sub">${escapeHtml(p.category)}</div>
                        </div>
                    </div>
                    ${st.pill}
                </div>`;
        }).join('')
        : `<div class="text-muted py-3">All products are well stocked.</div>`;

    const highValueItems = [...list]
        .sort((a, b) => (Number(b.price) * Number(b.quantity)) - (Number(a.price) * Number(a.quantity)))
        .slice(0, 4);

    $('topValueList').innerHTML = highValueItems.length
        ? highValueItems.map((p, i) => {
            const val = Number(p.price) * Number(p.quantity);
            return `
                <div class="mini-item">
                    <div class="mini-left">
                        ${getAvatarHtml(p.productName, i + 3)}
                        <div>
                            <div class="mini-name">${escapeHtml(p.productName)}</div>
                            <div class="mini-sub">${p.quantity} units × ${money(p.price)}</div>
                        </div>
                    </div>
                    <div class="mini-val">${money(val)}</div>
                </div>`;
        }).join('')
        : `<div class="text-muted py-3">No products available.</div>`;
}

/* ================= RENDER SUB-PAGE TABLES ================= */

function syncCategoryDropdowns(list) {
    const cats = [...new Set(list.map(p => p.category).filter(Boolean))].sort();
    const options = `<option value="">All Categories</option>` +
        cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

    ['catReadonly', 'catEdit', 'catDelete'].forEach(id => {
        const current = $(id).value;
        $(id).innerHTML = options;
        $(id).value = current;
    });
}

function renderFilteredTable(searchId, catId, tbodyId, mode, statusId = null) {
    const kw = $(searchId).value.trim().toLowerCase();
    const cat = $(catId).value;
    const statusFilter = statusId ? $(statusId).value : '';

    const filtered = productsCache.filter(p => {
        const qty = Number(p.quantity);
        const idStr = String(p.productId);
        const matchText = !kw || p.productName.toLowerCase().includes(kw) || idStr.includes(kw) || `#${idStr}`.includes(kw);
        const matchCat = !cat || p.category === cat;

        let matchStatus = true;
        if (statusFilter === 'out') matchStatus = qty === 0;
        else if (statusFilter === 'low') matchStatus = qty > 0 && qty <= 10;
        else if (statusFilter === 'in') matchStatus = qty > 10;

        return matchText && matchCat && matchStatus;
    });

    const cols = mode === 'readonly' ? 5 : 6;
    $(tbodyId).innerHTML = filtered.length
        ? filtered.map((p, idx) => buildProductRow(p, idx, mode)).join('')
        : `<tr><td colspan="${cols}" class="text-center py-4 text-muted">No matching products found.</td></tr>`;
}

function hideInventoryResults() {
    inventoryHasQueried = false;
    lastInventoryAction = null;
    $('inventoryResultsWrap').hidden = true;
    $('tbodyInventory').innerHTML = '';
    $('advResultLabel').textContent = '';
}

function renderInventoryTable(list) {
    inventoryHasQueried = true;
    $('inventoryResultsWrap').hidden = false;
    $('advResultLabel').textContent = `Showing ${list.length} product${list.length === 1 ? '' : 's'}`;
    $('tbodyInventory').innerHTML = list.length
        ? list.map((p, idx) => buildProductRow(p, idx, 'inventory')).join('')
        : `<tr><td colspan="6" class="text-center py-4 text-muted">No products match these criteria.</td></tr>`;
}

function refreshAllViews() {
    renderDashboard(productsCache);
    syncCategoryDropdowns(productsCache);
    renderFilteredTable('searchReadonly', 'catReadonly', 'tbodyReadonly', 'readonly', 'statusReadonly');
    renderFilteredTable('searchEdit', 'catEdit', 'tbodyEdit', 'edit');
    renderFilteredTable('searchDelete', 'catDelete', 'tbodyDelete', 'delete');
}

/* ================= INPUT VALIDATION (LETTERS & SPACES ONLY) ================= */

$('productName').addEventListener('input', e => {
    e.target.value = e.target.value.replace(/[^A-Za-z\s]/g, '');
});

$('addProductName').addEventListener('input', e => {
    e.target.value = e.target.value.replace(/[^A-Za-z\s]/g, '');
    updateAddPreview();
});

$('advKeyword').addEventListener('input', e => {
    e.target.value = e.target.value.replace(/[^A-Za-z\s]/g, '');
});

/* ================= ADD PRODUCT PAGE PREVIEW & SUBMIT ================= */

function updateAddPreview() {
    const rawName = $('addProductName').value.trim();
    const cat = $('addProductCategory').value || 'Uncategorized';
    const price = Number($('addProductPrice').value) || 0;
    const qty = Number($('addProductQuantity').value) || 0;

    $('addPreviewName').textContent = rawName || 'Product Name';
    $('addPreviewAvatar').textContent = (rawName || 'P').charAt(0).toUpperCase();
    $('addPreviewCatPill').textContent = cat;
    $('addPreviewMeta').textContent = `${money(price)} • ${qty} unit${qty === 1 ? '' : 's'}`;
    $('addTotalPreview').textContent = money(price * qty);

    let pillClass = 'status-pill st-out';
    let pillText = 'Out of stock';
    if (qty > 0 && qty <= 10) {
        pillClass = 'status-pill st-low';
        pillText = 'Low stock';
    } else if (qty > 10) {
        pillClass = 'status-pill st-in';
        pillText = 'In stock';
    }

    $('addStatusPreview').className = pillClass;
    $('addStatusPreview').textContent = pillText;
    $('addCardStatusPreview').className = pillClass;
    $('addCardStatusPreview').textContent = pillText;
}

$('addProductCategory').addEventListener('change', updateAddPreview);
$('addProductPrice').addEventListener('input', updateAddPreview);
$('addProductQuantity').addEventListener('input', updateAddPreview);
$('btnResetAddForm').addEventListener('click', () => {
    setTimeout(updateAddPreview, 0);
});
$('btnGoToViewProducts')?.addEventListener('click', () => switchView('view-products'));

$('addProductForm').addEventListener('submit', async e => {
    e.preventDefault();
    const productNameVal = $('addProductName').value.trim();

    if (!/^[A-Za-z\s]+$/.test(productNameVal)) {
        notify('Product name must contain only letters (no numbers).');
        return;
    }

    const body = {
        productName: productNameVal,
        category: $('addProductCategory').value,
        price: Number($('addProductPrice').value),
        quantity: Number($('addProductQuantity').value)
    };

    try {
        await request(API, {
            method: 'POST',
            body: JSON.stringify(body)
        });
        $('addProductForm').reset();
        updateAddPreview();
        notify('Product added.');
        await loadAll();
    } catch (err) {
        notify(err.message);
    }
});

/* ================= UPDATE PRODUCT MODAL PREVIEW & SUBMIT ================= */

function updateModalPreview() {
    const price = Number($('productPrice').value) || 0;
    const qty = Number($('productQuantity').value) || 0;
    $('modalTotalPreview').textContent = money(price * qty);

    const badge = $('modalStatusPreview');
    if (qty === 0) {
        badge.className = 'status-pill st-out';
        badge.textContent = 'Out of stock';
    } else if (qty <= 10) {
        badge.className = 'status-pill st-low';
        badge.textContent = 'Low stock';
    } else {
        badge.className = 'status-pill st-in';
        badge.textContent = 'In stock';
    }
}

$('productPrice').addEventListener('input', updateModalPreview);
$('productQuantity').addEventListener('input', updateModalPreview);

async function loadAll() {
    try {
        productsCache = await request(API);
        refreshAllViews();
    } catch (e) {
        notify(e.message);
    }
}

async function editProduct(id) {
    try {
        const p = await request(`${API}/${id}`);
        $('productId').value = p.productId;
        $('productName').value = p.productName;
        $('productCategory').value = p.category;
        $('productPrice').value = p.price;
        $('productQuantity').value = p.quantity;

        $('modalTitle').textContent = 'Update product';
        $('modalSubtitle').textContent = `Editing ID: #${p.productId} • ${p.productName}`;
        $('saveBtn').innerHTML = '<i class="bi bi-check2-circle me-1"></i> Update product';
        updateModalPreview();
        modal.show();
    } catch (e) {
        notify(e.message);
    }
}

async function deleteProduct(id) {
    const p = productsCache.find(x => x.productId === id);
    if (!confirm(`Delete "${p?.productName || 'this product'}" permanently?`)) return;

    try {
        await request(`${API}/${id}`, { method: 'DELETE' });
        notify('Product deleted.');
        await loadAll();
    } catch (e) {
        notify(e.message);
    }
}

window.editProduct = editProduct;
window.deleteProduct = deleteProduct;

$('productForm').addEventListener('submit', async e => {
    e.preventDefault();
    const id = $('productId').value;
    const productNameVal = $('productName').value.trim();

    if (!/^[A-Za-z\s]+$/.test(productNameVal)) {
        notify('Product name must contain only letters (no numbers).');
        return;
    }

    const body = {
        productName: productNameVal,
        category: $('productCategory').value,
        price: Number($('productPrice').value),
        quantity: Number($('productQuantity').value)
    };

    try {
        await request(`${API}/${id}`, {
            method: 'PUT',
            body: JSON.stringify(body)
        });
        modal.hide();
        notify('Product updated.');
        await loadAll();
    } catch (err) {
        notify(err.message);
    }
});

/* ================= CLICKABLE DASHBOARD KPI SHORTCUTS ================= */

$('cardTotalProducts').classList.add('clickable');
$('cardTotalProducts').addEventListener('click', () => {
    switchView('view-products');
    $('statusReadonly').value = '';
    renderFilteredTable('searchReadonly', 'catReadonly', 'tbodyReadonly', 'readonly', 'statusReadonly');
});

$('cardLowStock').classList.add('clickable');
$('cardLowStock').addEventListener('click', () => {
    switchView('view-products');
    $('statusReadonly').value = 'low';
    renderFilteredTable('searchReadonly', 'catReadonly', 'tbodyReadonly', 'readonly', 'statusReadonly');
});

$('cardOutOfStock').classList.add('clickable');
$('cardOutOfStock').addEventListener('click', () => {
    switchView('view-products');
    $('statusReadonly').value = 'out';
    renderFilteredTable('searchReadonly', 'catReadonly', 'tbodyReadonly', 'readonly', 'statusReadonly');
});

/* ================= SEARCH & FILTER LISTENERS ================= */

$('searchReadonly').addEventListener('input', () => renderFilteredTable('searchReadonly', 'catReadonly', 'tbodyReadonly', 'readonly', 'statusReadonly'));
$('catReadonly').addEventListener('change', () => renderFilteredTable('searchReadonly', 'catReadonly', 'tbodyReadonly', 'readonly', 'statusReadonly'));
$('statusReadonly').addEventListener('change', () => renderFilteredTable('searchReadonly', 'catReadonly', 'tbodyReadonly', 'readonly', 'statusReadonly'));

$('searchEdit').addEventListener('input', () => renderFilteredTable('searchEdit', 'catEdit', 'tbodyEdit', 'edit'));
$('catEdit').addEventListener('change', () => renderFilteredTable('searchEdit', 'catEdit', 'tbodyEdit', 'edit'));

$('searchDelete').addEventListener('input', () => renderFilteredTable('searchDelete', 'catDelete', 'tbodyDelete', 'delete'));
$('catDelete').addEventListener('change', () => renderFilteredTable('searchDelete', 'catDelete', 'tbodyDelete', 'delete'));

/* ================= DEDICATED FILTER SUB-PANELS ================= */

const FILTER_PANELS = {
    name: {
        btnId: 'btnOpenNamePanel',
        panelId: 'panel-name',
        label: 'Product Name Interface',
        focusId: 'advKeyword'
    },
    category: {
        btnId: 'btnOpenCategoryPanel',
        panelId: 'panel-category',
        label: 'Categories Interface',
        focusId: 'advCategory'
    },
    price: {
        btnId: 'btnOpenPricePanel',
        panelId: 'panel-price',
        label: 'Price Condition Interface',
        focusId: 'advPriceType'
    },
    stock: {
        btnId: 'btnOpenStockPanel',
        panelId: 'panel-stock',
        label: 'Minimum Stock Interface',
        focusId: 'advMinQty'
    }
};

function openFilterPanel(key) {
    const cfg = FILTER_PANELS[key];
    if (!cfg) return;

    activeFilterKey = key;
    $('filterLauncher').hidden = true;
    $('filterWorkspace').hidden = false;
    $('workspaceActiveLabel').innerHTML = `<i class="bi bi-funnel-fill me-1"></i> ${cfg.label}`;

    Object.keys(FILTER_PANELS).forEach(k => {
        $(FILTER_PANELS[k].panelId).hidden = k !== key;
    });

    hideInventoryResults();
    $(cfg.focusId)?.focus();
}

function showFilterLauncher() {
    activeFilterKey = null;
    $('filterWorkspace').hidden = true;
    $('filterLauncher').hidden = false;
    Object.keys(FILTER_PANELS).forEach(k => {
        $(FILTER_PANELS[k].panelId).hidden = true;
    });
    hideInventoryResults();
}

function clearPanelInput(key) {
    if (key === 'name') {
        $('advKeyword').value = '';
    } else if (key === 'category') {
        $('advCategory').value = '';
    } else if (key === 'price') {
        $('advPriceType').value = '';
        $('advPriceValue').value = '';
        $('advPriceValue').disabled = true;
        $('advPriceValue').placeholder = 'Select filter first';
    } else if (key === 'stock') {
        $('advMinQty').value = '';
    }
    hideInventoryResults();
}

Object.keys(FILTER_PANELS).forEach(key => {
    $(FILTER_PANELS[key].btnId).addEventListener('click', () => openFilterPanel(key));
});

document.querySelectorAll('[data-clear-panel]').forEach(btn => {
    btn.addEventListener('click', () => clearPanelInput(btn.dataset.clearPanel));
});

document.querySelectorAll('[data-search-panel]').forEach(btn => {
    btn.addEventListener('click', () => runInventorySearch(false));
});

$('btnBackToFilters').addEventListener('click', showFilterLauncher);

$('advPriceType').addEventListener('change', () => {
    const type = $('advPriceType').value;
    const valInput = $('advPriceValue');

    if (!type) {
        valInput.value = '';
        valInput.disabled = true;
        valInput.placeholder = 'Select filter first';
    } else {
        valInput.disabled = false;
        valInput.placeholder = 'Enter amount (₹)';
        valInput.focus();
    }
});

async function runInventorySearch(showToast = false) {
    const params = new URLSearchParams();

    const kw = $('advKeyword').value.replace(/[^A-Za-z\s]/g, '').trim();
    const cat = $('advCategory').value.trim();
    const priceType = $('advPriceType').value;
    const priceVal = $('advPriceValue').value.trim();
    const minQty = $('advMinQty').value.trim();

    if (!kw && !cat && !(priceType && priceVal !== '') && minQty === '') {
        notify('Enter a value first and click Search.');
        return;
    }

    if (kw !== '') params.set('keyword', kw);
    if (cat !== '') params.set('category', cat);
    if (priceType && priceVal !== '') params.set(priceType, priceVal);
    if (minQty !== '') params.set('minQuantity', minQty);

    try {
        const list = await request(`${API}/search?${params.toString()}`);
        lastInventoryAction = 'search';
        renderInventoryTable(list);
        if (showToast) notify('Inventory refreshed.');
    } catch (e) {
        notify(e.message);
    }
}

async function runTopStock(showToast = true) {
    try {
        const list = await request(`${API}/reports/top-stock?limit=${$('topLimit').value}`);
        lastInventoryAction = 'top';
        renderInventoryTable(list);
        if (showToast) notify(`Loaded top ${list.length} products by stock.`);
    } catch (e) {
        notify(e.message);
    }
}

$('btnAdvClear').addEventListener('click', () => {
    if (activeFilterKey) clearPanelInput(activeFilterKey);
    else hideInventoryResults();
});

$('btnTopStock').addEventListener('click', () => runTopStock(true));

$('btnRefreshInventory').addEventListener('click', async () => {
    await loadAll();
    if (inventoryHasQueried && lastInventoryAction === 'top') {
        await runTopStock(true);
    } else if (inventoryHasQueried && lastInventoryAction === 'search') {
        await runInventorySearch(true);
    } else {
        notify('Inventory refreshed.');
    }
});

/* INITIAL LOAD */
updateAddPreview();
loadAll();