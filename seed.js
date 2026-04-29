// ==========================================
// Smart Warehouse - Database Seeding Engine
// ==========================================
const mongoose = require('mongoose');
const Product = require('./models/Product'); // Assumes your model is in the /models folder

// Hardcoded connection string to your Dockerized database
const MONGO_URI = 'mongodb://mongo:27017/smartwarehouse';

// Arrays to generate realistic combinations (10 Brands x 10 Items = 100 Unique Products)
const brands = ['Logitech', 'Corsair', 'Intel', 'AMD', 'Asus', 'Samsung', 'Dell', 'HP', 'Sony', 'Apple'];
const items = ['Wireless Mouse', 'Mechanical Keyboard', '27-inch Monitor', '1TB NVMe SSD', '16GB RAM Kit', 'Motherboard', 'Power Supply 750W', 'Webcam 1080p', 'Noise Cancelling Headphones', 'Processor'];
const categories = ['Peripherals', 'Components', 'Displays', 'Storage', 'Memory', 'Components', 'Power', 'Accessories', 'Audio', 'Components'];
const aisles = ['Aisle 1', 'Aisle 2', 'Aisle 3', 'Aisle 4', 'Bin A', 'Bin B', 'Secure Lockup'];

async function seedDatabase() {
    try {
        console.log('⏳ Connecting to MongoDB...');
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected.');

        console.log('🧹 Clearing old test data...');
        await Product.deleteMany({}); // Wipes the database clean first

        console.log('⚙️ Generating 100 realistic products...');
        const productsToInsert = [];

        // Loop through brands and items to create exactly 100 unique products
        for (let i = 0; i < brands.length; i++) {
            for (let j = 0; j < items.length; j++) {
                
                // Generate a unique, uppercase SKU (e.g., LOG-WIR-842)
                const skuPrefix = brands[i].substring(0, 3).toUpperCase();
                const itemPrefix = items[j].substring(0, 3).toUpperCase();
                const randomNum = Math.floor(Math.random() * 900) + 100; 
                const generatedSku = `${skuPrefix}-${itemPrefix}-${randomNum}`;

                productsToInsert.push({
                    name: `${brands[i]} ${items[j]}`,
                    sku: generatedSku,
                    category: categories[j],
                    location: aisles[Math.floor(Math.random() * aisles.length)],
                    // Random quantity between 2 and 50
                    quantity: Math.floor(Math.random() * 48) + 2,
                    // Random threshold between 5 and 15
                    minThreshold: Math.floor(Math.random() * 10) + 5
                });
            }
        }

        // Inject all 100 items into MongoDB at once
        await Product.insertMany(productsToInsert);
        console.log(`🚀 Success! Injected ${productsToInsert.length} products into the warehouse.`);

        // Disconnect gracefully
        mongoose.connection.close();
        console.log('👋 Database connection closed.');

    } catch (error) {
        console.error('❌ Seeding Failed:', error);
        mongoose.connection.close();
    }
}

// Run the function
seedDatabase();