/**
 * Smart Warehouse - Core Backend API
 * This file is responsible for setting up the Express server, 
 * connecting to the MongoDB database via Docker, and defining 
 * the primary API routes for the warehouse management system. 
 * It serves as the heart of our backend.
 */

const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();
const Product = require('./models/Product');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0'; // Crucial for Docker container networking

// Middleware to understand incoming JSON data
app.use(express.json());
// Middleware to serve static frontend files
app.use(express.static('public'));

// Database Connection
// Connect to MongoDB using the URI from our Docker setup
const mongoURI = process.env.MONGO_URI || 'mongodb://db:27017/warehouse';

mongoose.connect(mongoURI)
    .then(() => console.log('✅ Connected to MongoDB successfully!'))
    .catch((err) => console.error('❌ Database connection error:', err));

// A simple route to test if it's working
app.get('/', (req, res) => {
    res.send('Smart Warehouse Backend is Running!');
});
// Inventory Intake Route: Add a new product
app.post('/api/products', async (req, res) => {
    try {
        // req.body contains the JSON data sent to the server
        const newProduct = new Product(req.body); 
        
        // Await the database save operation
        const savedProduct = await newProduct.save(); 
        
        // 201 is the standard HTTP status code for "Created"
        res.status(201).json(savedProduct); 
    } catch (error) {
        // If Mongoose validation fails, catch it and respond with the error
        res.status(400).json({ message: 'Failed to add product to inventory', error: error.message });
    }
});
// Inventory Display Route: Fetch all products
app.get('/api/products', async (req, res) => {
    try {
        // .find() fetches all documents in the Product collection
        const products = await Product.find();
        
        // 200 is the standard HTTP status code for a successful request ("OK")
        res.status(200).json(products);
    } catch (error) {
        // 500 means Internal Server Error
        res.status(500).json({ message: 'Failed to retrieve inventory', error: error.message });
    }
});
// Inventory Update & Smart Alert Route
app.patch('/api/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Find the product by ID and update it.
        // { new: true } returns the updated document instead of the old one.
        // { runValidators: true } ensures our Mongoose rules (like min: 0) still apply.
        const updatedProduct = await Product.findByIdAndUpdate(id, updateData, { 
            new: true, 
            runValidators: true 
        });

        if (!updatedProduct) {
            return res.status(404).json({ message: 'Product not found in warehouse' });
        }

        // --- SMART ALERT LOGIC ---
        if (updatedProduct.quantity <= updatedProduct.minThreshold) {
            console.log(`\n⚠️ SMART ALERT TRIGGERED!`);
            console.log(`CRITICAL STOCK LEVEL: ${updatedProduct.name}`);
            console.log(`Remaining: ${updatedProduct.quantity} | Threshold: ${updatedProduct.minThreshold}\n`);
            // In a future production build, this is where we would trigger an email or SMS API
        }

        res.status(200).json(updatedProduct);
    } catch (error) {
        res.status(400).json({ message: 'Failed to update inventory', error: error.message });
    }
});
// Inventory Deletion Route: Remove a product completely
app.delete('/api/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        // Find the product by ID and remove it from the database
        const deletedProduct = await Product.findByIdAndDelete(id);

        if (!deletedProduct) {
            return res.status(404).json({ message: 'Product not found in warehouse' });
        }

        // Return a success message
        res.status(200).json({ 
            message: 'Product successfully removed from warehouse',
            deletedItem: deletedProduct.name
        });
    } catch (error) {
        res.status(500).json({ message: 'Failed to delete product', error: error.message });
    }
});
// ==========================================
// CSV Export Route
// ==========================================
app.get('/api/export/csv', async (req, res) => {
    try {
        // Fetch all products from the database. 
        // .lean() strips the heavy Mongoose wrapper for faster processing.
        const products = await Product.find().lean(); 

        if (products.length === 0) {
            return res.status(404).json({ message: 'No inventory data to export.' });
        }

        // 1. Define the CSV Column Headers
        let csvString = 'SKU,Product Name,Category,Location,Quantity,Min Threshold\n';

        // 2. Loop through the database and format each row
        products.forEach(item => {
            // Wrapping text fields in quotes prevents commas inside names from breaking the columns
            csvString += `"${item.sku}","${item.name}","${item.category}","${item.location}",${item.quantity},${item.minThreshold}\n`;
        });

        // 3. Set HTTP Headers to trigger a file download instead of displaying text
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="warehouse_inventory_report.csv"');
        
        // 4. Send the compiled string
        res.status(200).send(csvString);

    } catch (error) {
        console.error('Export Failed:', error);
        res.status(500).json({ message: 'Internal Server Error during export.' });
    }
});

// Server Initialization
// Binding to HOST (0.0.0.0) ensures external traffic can reach the container
app.listen(PORT, HOST, () => {
    console.log(`🚀 Server is flying on http://localhost:${PORT}`);
});

// ==========================================
// Barcode Scanner: Get Product by SKU
// ==========================================
app.get('/api/products/sku/:sku', async (req, res) => {
    try {
        // Convert scanned SKU to uppercase to match our strict Mongoose schema
        const scannedSku = req.params.sku.toUpperCase();
        const product = await Product.findOne({ sku: scannedSku });

        if (!product) {
            return res.status(404).json({ message: 'Scanned barcode not found in system.' });
        }

        res.status(200).json(product);
    } catch (error) {
        console.error('Database query failed:', error);
        res.status(500).json({ message: 'Server error during barcode lookup.' });
    }
});