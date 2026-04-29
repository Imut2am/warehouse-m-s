# warehouse-m-s
Smart Warehouse v2
​Project Overview
​Smart Warehouse v2 is a modern, fully containerized Warehouse Management System (WMS). This project represents a complete architectural evolution from a legacy Java/Eclipse environment into a lightweight, highly responsive Node.js and MongoDB stack. The primary objective was to build an industrial-grade application that strictly enforces data validation while providing a frictionless, real-time user experience for warehouse operators.
​Technical Architecture
​Backend Engine: Node.js (v18 Alpine) and Express.js
​Database: MongoDB
​Object Data Modeling: Mongoose (enforcing strict schema rules, unique SKUs, and zero-negative limits)
​Frontend: HTML5, Vanilla JavaScript (Fetch API), and Tailwind CSS (via CDN)
​Infrastructure: Docker and Docker Compose (Orchestrating the Node app, MongoDB database, and Mongo-Express GUI)
​Core Features
​Complete Inventory Lifecycle: Full front-to-back CRUD functionality allowing users to register, read, update, and decommission warehouse stock.
​Smart Alert Engine: Dynamic, client-side logic that continuously evaluates stock levels against user-defined minimum thresholds, visually flagging low-stock items in real-time.
​Executive Dashboard: An automated analytics row that calculates total unique SKUs, overall warehouse volume, and critical alerts on the fly without burdening the database.
​Instant Data Filtering: A client-side search engine that isolates inventory by SKU or Product Name in milliseconds.
​Mobile Barcode Scanning: Integrated optical scanning using the device camera to read physical barcodes, instantly pulling up the database record for rapid "Stock In" and "Stock Out" adjustments.
​CSV Reporting: A dedicated backend pipeline that compiles the live MongoDB state into a formatted spreadsheet for accounting and management downloads.
​Local Deployment Instructions
​Because this entire infrastructure is defined as code, deploying the application requires zero localized installations of Node or MongoDB.
​Prerequisites:
You must have Docker Desktop installed and running on your machine.
​Step 1: Build and Launch the Environment
Open your terminal in the project directory and execute the following command to download the required images, build the containers, and map the internal networks:

Bash------
docker-compose up -d

Step 2: Access the Application
Once the terminal confirms all containers have started, the architecture will be split across two local ports:
​The Warehouse UI: Open your browser and navigate to http://localhost:3000. This is the primary application for warehouse workers.
​The Database GUI (Evaluation/Admin Mode): Open a second tab and navigate to http://localhost:8081. This launches Mongo-Express, allowing developers or evaluators to view the raw JSON documents updating in the database in real-time.
​Step 3: Shutting Down
To safely spin down the architecture while preserving the database information (which is protected via Docker volumes), run:

Bash------
docker-compose down
