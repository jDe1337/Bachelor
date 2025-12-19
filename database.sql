-- DATABASE INITIALIZATION SCRIPT
-- Run this script in the 'postgres' database to set up the schema and data.

-- 1. Reset: Drop tables if they exist to start clean
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS products;

-- 2. Create 'products' Table
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    imageurl VARCHAR(255) 
);

-- 3. Populate 'products' with Seed Data
INSERT INTO products (name, price, imageurl) VALUES
    ('Vintage Camera', 120.00, 'camera.jpg'),
    ('Leather Satchel', 85.50, 'bag.jpg'),
    ('Enameled Mug', 15.00, 'mug.jpg');

-- 4. Create 'users' Table 
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255), -- Nullable for Google Users
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    google_id VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);