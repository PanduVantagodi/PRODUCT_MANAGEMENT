const API = '/api/v1/products';

const form = document.getElementById('addProductForm');

const nameInput = document.getElementById('productName');
const categoryInput = document.getElementById('productCategory');
const priceInput = document.getElementById('productPrice');
const quantityInput = document.getElementById('productQuantity');

const saveBtn = document.getElementById('saveBtn');

const toast = new bootstrap.Toast(
    document.getElementById('appToast')
);


/* NOTIFICATION */

function notify(message) {

    document.getElementById('toastMessage').textContent = message;

    toast.show();

}


/* CURRENCY FORMAT */

function money(value) {

    return '₹' + Number(value || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


/* STOCK STATUS */

function getStockStatus(quantity) {

    if (quantity === 0) {

        return {
            text: 'Out of stock',
            className: 'out'
        };

    }

    if (quantity <= 10) {

        return {
            text: 'Low stock',
            className: 'low'
        };

    }

    return {
        text: 'In stock',
        className: 'in'
    };

}


/* LIVE PREVIEW */

function updatePreview() {

    const name = nameInput.value.trim();

    const category = categoryInput.value;

    const price = Number(priceInput.value || 0);

    const quantity = Number(quantityInput.value || 0);


    document.getElementById('previewName').textContent =
        name || 'Product Name';


    document.getElementById('previewAvatar').textContent =
        name ? name.charAt(0).toUpperCase() : 'P';


    document.getElementById('previewCategory').textContent =
        category || 'Uncategorized';


    document.getElementById('previewPrice').textContent =
        money(price);


    document.getElementById('previewQuantity').textContent =
        quantity + ' units';


    document.getElementById('previewValue').textContent =
        money(price * quantity);


    const status = getStockStatus(quantity);


    const previewStatus = document.getElementById('previewStatus');

    previewStatus.textContent = status.text;

    previewStatus.className = 'stock-label ' + status.className;


    const stockStatus = document.getElementById('previewStockStatus');

    stockStatus.textContent = status.text;

    stockStatus.className = status.className;

}


/* UPDATE PREVIEW WHEN TYPING */

nameInput.addEventListener('input', updatePreview);

categoryInput.addEventListener('change', updatePreview);

priceInput.addEventListener('input', updatePreview);

quantityInput.addEventListener('input', updatePreview);


/* CLEAR FORM */

document.getElementById('clearBtn').addEventListener('click', function() {

    setTimeout(updatePreview, 0);

});


/* SAVE PRODUCT */

form.addEventListener('submit', async function(event) {

    event.preventDefault();


    const productName = nameInput.value.trim();

    const category = categoryInput.value;

    const price = Number(priceInput.value);

    const quantity = Number(quantityInput.value);


    if (!productName || !category) {

        notify('Please fill in all required fields.');

        return;

    }


    if (
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isInteger(quantity) ||
        quantity < 0
    ) {

        notify('Please enter a valid price and quantity.');

        return;

    }


    const product = {

        productName: productName,

        category: category,

        price: price,

        quantity: quantity

    };


    try {

        saveBtn.disabled = true;

        saveBtn.innerHTML = `
            <span class="spinner-border spinner-border-sm"></span>
            Saving...
        `;


        const response = await fetch(API, {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(product)

        });


        if (!response.ok) {

            const error = await response.text();

            throw new Error(error || 'Unable to save product.');

        }


        notify('Product added successfully!');


        form.reset();

        updatePreview();


        setTimeout(() => {

            window.location.href = '/index.html';

        }, 1200);


    } catch (error) {

        notify(error.message);

    } finally {

        saveBtn.disabled = false;

        saveBtn.innerHTML = `
            <i class="bi bi-check-circle"></i>
            Save product
        `;

    }

});


/* INITIAL PREVIEW */

updatePreview();