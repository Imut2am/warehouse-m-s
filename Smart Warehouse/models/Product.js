const mongoose = require('mongoose');

// Defining the rules for our Warehouse Products
const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true
    },
    sku: {
        type: String,
        required: [true, 'SKU (Stock Keeping Unit) is required'],
        unique: true, // No two products can have the same barcode/SKU
        trim: true,
        uppercase: true // Standardize SKUs to always be uppercase
    },
    category: {
        type: String,
        required: [true, 'Product category is required']
    },
    quantity: {
        type: Number,
        required: [true, 'Initial quantity is required'],
        default: 0,
        min: [0, 'Quantity cannot be negative']
    },
    minThreshold: {
        type: Number,
        required: [true, 'Minimum threshold is required for smart alerts'],
        default: 10
    },
    location: {
        type: String,
        required: [true, 'Warehouse location (e.g., Aisle 4, Shelf B) is required'],
        trim: true
    }
}, {
    timestamps: true // Automatically manages 'createdAt' and 'updatedAt' fields
});

// Compile the schema into a model and export it
const Product = mongoose.model('Product', productSchema);

module.exports = Product;