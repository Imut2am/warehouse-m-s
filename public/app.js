/**
 * Frontend Application Logic
 * Communicates with the backend REST API to fetch and render data.
 */

// Wait for the HTML to fully load before trying to manipulate it
document.addEventListener('DOMContentLoaded', loadInventory);

async function loadInventory() {
    try {
        const response = await fetch('/api/products');
        const products = await response.json();

        const tbody = document.getElementById('inventory-body');
        tbody.innerHTML = ''; 

        // 1. Initialize Dashboard Counters
        let totalItemsInStock = 0;
        let criticalLowStockCount = 0;

        if (products.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-gray-500">Warehouse is currently empty.</td></tr>';
            
            // Reset widgets if empty
            document.getElementById('widget-skus').textContent = '0';
            document.getElementById('widget-items').textContent = '0';
            document.getElementById('widget-alerts').textContent = '0';
            return;
        }

        products.forEach(product => {
            // 2. Calculate Dashboard Math
            totalItemsInStock += product.quantity;
            const isLowStock = product.quantity <= product.minThreshold;
            if (isLowStock) {
                criticalLowStockCount++;
            }

            // Existing Table Rendering Logic
            const tr = document.createElement('tr');
            
            const stockWarning = isLowStock 
                ? `<span class="text-xs bg-red-100 text-red-600 font-bold px-2 py-1 rounded">LOW STOCK ⚠️</span>` 
                : '';

            tr.className = isLowStock 
                ? "border-b bg-red-50 hover:bg-red-100 transition duration-150" 
                : "border-b hover:bg-gray-50 transition duration-150";

            tr.innerHTML = `
                <td class="py-3 px-4 font-mono text-sm text-gray-600">${product.sku}</td>
                <td class="py-3 px-4 font-medium text-gray-800">${product.name}</td>
                <td class="py-3 px-4">
                    <div class="flex items-center space-x-2">
                        <input type="number" id="qty-${product._id}" value="${product.quantity}" min="0" 
                               class="w-20 border-gray-300 rounded px-2 py-1 text-sm border focus:ring-blue-500 focus:border-blue-500">
                        <button onclick="updateQuantity('${product._id}')" 
                                class="text-sm bg-blue-100 text-blue-700 font-bold py-1 px-3 rounded hover:bg-blue-200 transition">
                            Update
                        </button>
                        ${stockWarning}
                    </div>
                </td>
                <td class="py-3 px-4 text-gray-600">${product.location}</td>
                <td class="py-3 px-4 text-right">
                    <button onclick="deleteProduct('${product._id}')" class="text-sm bg-red-100 text-red-600 font-bold py-1 px-3 rounded hover:bg-red-200 transition">Remove</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // 3. Push calculated values to the Dashboard Widgets
        document.getElementById('widget-skus').textContent = products.length; // Array length is total unique SKUs
        document.getElementById('widget-items').textContent = totalItemsInStock;
        document.getElementById('widget-alerts').textContent = criticalLowStockCount;

    } catch (error) {
        console.error('Error loading inventory:', error);
        document.getElementById('inventory-body').innerHTML = 
            '<tr><td colspan="5" class="text-center py-4 text-red-500 font-bold">Failed to connect to backend engine.</td></tr>';
    }
}
// Handle Form Submission for New Intake
document.getElementById('intake-form').addEventListener('submit', async (e) => {
    e.preventDefault(); // Stop the page from reloading

    // Gather data from the form fields
    const newProduct = {
        name: document.getElementById('name').value,
        sku: document.getElementById('sku').value,
        category: document.getElementById('category').value,
        location: document.getElementById('location').value,
        quantity: parseInt(document.getElementById('quantity').value),
        minThreshold: parseInt(document.getElementById('minThreshold').value)
    };

    try {
        // Send the POST request to our API
        const response = await fetch('/api/products', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(newProduct)
        });

        if (response.ok) {
            // Clear the form and instantly reload the table to show the new item
            document.getElementById('intake-form').reset();
            loadInventory(); 
        } else {
            // If Mongoose rejects it (e.g., duplicate SKU), show an alert
            const errorData = await response.json();
            alert(`Intake Error: ${errorData.message}`);
        }
    } catch (error) {
        console.error('Failed to submit product:', error);
        alert('Critical Error: Could not reach the warehouse server.');
    }
});

// Function to delete a product
async function deleteProduct(id) {
    // Add a safety check so workers don't accidentally delete things
    if (!confirm('Are you sure you want to remove this item from the warehouse?')) {
        return;
    }

    try {
        const response = await fetch(`/api/products/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            // Instantly reload the table to show the item is gone
            loadInventory();
        } else {
            alert('Failed to delete product.');
        }
    } catch (error) {
        console.error('Error deleting product:', error);
    }
}

// Function to update a product's quantity inline
async function updateQuantity(id) {
    // Grab the new value directly from the dynamically created input field
    const inputElement = document.getElementById(`qty-${id}`);
    const newQuantity = parseInt(inputElement.value, 10);

    // Basic frontend validation
    if (isNaN(newQuantity) || newQuantity < 0) {
        alert('Please enter a valid quantity of 0 or higher.');
        return;
    }

    try {
        // Fire the PATCH request to the Express backend
        const response = await fetch(`/api/products/${id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ quantity: newQuantity })
        });

        if (response.ok) {
            // Successfully updated. Refresh the table to trigger Smart Alerts re-evaluation
            loadInventory(); 
        } else {
            const errorData = await response.json();
            alert(`Update Error: ${errorData.message}`);
        }
    } catch (error) {
        console.error('Error updating quantity:', error);
        alert('Critical Error: Could not reach the warehouse server to update.');
    }
}
// ==========================================
// Frontend Search & Filtering Engine
// ==========================================

// Listen for typing in the search bar
document.getElementById('search-input').addEventListener('input', function(e) {
    // 1. Grab the search term and convert to lowercase for case-insensitive matching
    const searchTerm = e.target.value.toLowerCase();
    
    // 2. Select all currently rendered rows in the table body
    const tableRows = document.querySelectorAll('#inventory-body tr');

    // 3. Loop through each row to check for matches
    tableRows.forEach(row => {
        // Safety check: skip the "Warehouse is empty" or "Failed to connect" message rows
        if (row.cells.length < 5) return; 

        // Extract the text from the SKU (Column 0) and Name (Column 1)
        const sku = row.cells[0].textContent.toLowerCase();
        const name = row.cells[1].textContent.toLowerCase();

        // 4. Toggle row visibility based on match
        if (sku.includes(searchTerm) || name.includes(searchTerm)) {
            row.style.display = ''; // Reset to default display (visible)
        } else {
            row.style.display = 'none'; // Hide the row entirely
        }
    });
});

// ==========================================
// Mobile Barcode Scanner & Quick Adjust Logic
// ==========================================

let html5QrcodeScanner;

function openScanner() {
    document.getElementById('scanner-modal').classList.remove('hidden');
    document.getElementById('scan-result-ui').classList.add('hidden');
    
    // Initialize the scanner
    html5QrcodeScanner = new Html5QrcodeScanner(
        "reader", 
        { fps: 10, qrbox: {width: 250, height: 150} }, // Optimal shape for barcodes
        false
    );
    
    html5QrcodeScanner.render(onScanSuccess, onScanFailure);
}

function closeScanner() {
    document.getElementById('scanner-modal').classList.add('hidden');
    if (html5QrcodeScanner) {
        html5QrcodeScanner.clear(); // Shuts down the camera
    }
}

// What happens when the camera reads a barcode
async function onScanSuccess(decodedText) {
    // 1. Stop scanning so it doesn't fire 100 times a second
    html5QrcodeScanner.clear();
    document.getElementById('reader').innerHTML = '<p class="text-center text-green-600 font-bold my-4">Barcode Detected: Searching...</p>';

    try {
        // 2. Fetch the product from our new backend route
        const response = await fetch(`/api/products/sku/${decodedText}`);
        
        if (!response.ok) {
            alert(`Barcode ${decodedText} not found in system.`);
            closeScanner();
            return;
        }

        const product = await response.json();

        // 3. Populate the Quick Adjust UI with the database info
        document.getElementById('scan-name').textContent = product.name;
        document.getElementById('scan-sku').textContent = product.sku;
        document.getElementById('scan-qty').textContent = product.quantity;
        document.getElementById('scan-id').value = product._id; // Store ID for updating
        
        // 4. Reveal the Quick Adjust UI
        document.getElementById('scan-result-ui').classList.remove('hidden');

    } catch (error) {
        console.error('Scan lookup failed:', error);
        alert('Server error connecting to database.');
        closeScanner();
    }
}

// Ignore background errors while it searches for a code
function onScanFailure(error) {
    // Do nothing, it's just looking for a barcode
}

// Logic for the Giant + and - Buttons
async function quickAdjust(changeAmount) {
    const productId = document.getElementById('scan-id').value;
    const currentQtyText = document.getElementById('scan-qty').textContent;
    const newQuantity = parseInt(currentQtyText) + changeAmount;

    // Stop negative inventory
    if (newQuantity < 0) {
        alert("Cannot reduce stock below zero.");
        return;
    }

    try {
        // Hit our existing PATCH route
        const response = await fetch(`/api/products/${productId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quantity: newQuantity })
        });

        if (response.ok) {
            // Update the giant number instantly for rapid tapping
            document.getElementById('scan-qty').textContent = newQuantity;
            // Update the main dashboard in the background
            loadInventory(); 
        } else {
            alert('Failed to update database.');
        }
    } catch (error) {
        console.error('Quick update failed:', error);
    }
}