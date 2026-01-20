-- Création de la base de données
CREATE DATABASE IF NOT EXISTS stock_management;
USE stock_management;

-- Table des commerçants
CREATE TABLE merchants (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des produits
CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    merchant_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    sku VARCHAR(50) UNIQUE,
    category VARCHAR(50),
    price DECIMAL(10, 2) NOT NULL,
    stock_quantity INT NOT NULL DEFAULT 0,
    min_stock_alert INT DEFAULT 5,
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
    INDEX idx_merchant (merchant_id),
    INDEX idx_stock (stock_quantity)
);

-- Table des ventes
CREATE TABLE sales (
    id INT PRIMARY KEY AUTO_INCREMENT,
    merchant_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_merchant_date (merchant_id, sale_date),
    INDEX idx_product (product_id)
);

-- Table des mouvements de stock
CREATE TABLE stock_movements (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    movement_type ENUM('IN', 'OUT', 'ADJUSTMENT') NOT NULL,
    quantity INT NOT NULL,
    reason VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_product_date (product_id, created_at)
);

-- Table des alertes
CREATE TABLE alerts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    merchant_id INT NOT NULL,
    product_id INT NOT NULL,
    alert_type ENUM('LOW_STOCK', 'OUT_OF_STOCK') NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_merchant_read (merchant_id, is_read)
);

-- Insertion de données de test
INSERT INTO merchants (name, email, password, phone) VALUES
('Commerce Test', 'test@example.com', '$2b$10$YourHashedPasswordHere', '+212600000000');

INSERT INTO products (merchant_id, name, description, sku, category, price, stock_quantity, min_stock_alert) VALUES
(1, 'Laptop Dell XPS', 'Ordinateur portable haute performance', 'LAP-001', 'Électronique', 8999.00, 15, 5),
(1, 'Souris Logitech', 'Souris sans fil ergonomique', 'SOU-001', 'Accessoires', 249.00, 3, 10),
(1, 'Clavier Mécanique', 'Clavier gaming RGB', 'CLV-001', 'Accessoires', 599.00, 25, 8);

INSERT INTO sales (merchant_id, product_id, quantity, unit_price, total_price) VALUES
(1, 1, 2, 8999.00, 17998.00),
(1, 2, 5, 249.00, 1245.00),
(1, 3, 3, 599.00, 1797.00);