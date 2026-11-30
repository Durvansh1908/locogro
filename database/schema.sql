-- ============================================================================
-- LocoGro Kirana Platform - Production Relational MySQL Schema (MySQL 8.0+)
-- Capstone Project: Hyperlocal Kirana Platform (Chhoti Dukan & WhatsApp Commerce)
-- Engineered with ACID Compliance, Foreign Key Constraints, and B-Tree Indexes
-- ============================================================================

DROP DATABASE IF EXISTS locogro;
CREATE DATABASE locogro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE locogro;

-- ----------------------------------------------------------------------------
-- 1. SHOPKEEPERS (Store Profile, Credentials & Storefront Shop Codes)
-- ----------------------------------------------------------------------------
CREATE TABLE shopkeepers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shopkeeper_id VARCHAR(64) NOT NULL UNIQUE,
    shop_code VARCHAR(16) NOT NULL UNIQUE,
    store_name VARCHAR(128) NOT NULL,
    owner_name VARCHAR(128) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    vpa VARCHAR(64) DEFAULT 'guptakirana@okaxis',
    address TEXT NOT NULL,
    city VARCHAR(64) DEFAULT 'Gurugram',
    category VARCHAR(64) DEFAULT 'General Kirana & Grocery',
    pin VARCHAR(10) DEFAULT '1234',
    rating DECIMAL(3, 2) DEFAULT 4.80,
    total_reviews INT DEFAULT 340,
    whatsapp_enabled BOOLEAN DEFAULT TRUE,
    role ENUM('shopkeeper', 'admin') DEFAULT 'shopkeeper',
    auth_token VARCHAR(255) DEFAULT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_shop_code (shop_code),
    INDEX idx_phone (phone)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. CUSTOMERS (Verified WhatsApp & Offline Counter Accounts)
-- ----------------------------------------------------------------------------
CREATE TABLE customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id VARCHAR(64) NOT NULL UNIQUE,
    shopkeeper_id VARCHAR(64) DEFAULT NULL,
    name VARCHAR(128) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    current_balance DECIMAL(10, 2) DEFAULT 0.00,
    address TEXT,
    pin VARCHAR(10) DEFAULT '1234',
    is_registered BOOLEAN DEFAULT TRUE,
    auth_token VARCHAR(255) DEFAULT NULL,
    role ENUM('customer') DEFAULT 'customer',
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_customer_phone (phone),
    CONSTRAINT fk_cust_shopkeeper FOREIGN KEY (shopkeeper_id)
        REFERENCES shopkeepers(shopkeeper_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. PRODUCTS (Catalog, Inventory, Pricing & Expiry Tracking)
-- ----------------------------------------------------------------------------
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sku_id VARCHAR(64) NOT NULL,
    shopkeeper_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(64) NOT NULL,
    unit VARCHAR(20) DEFAULT 'pack',
    pack_size VARCHAR(32) NOT NULL,
    cost_price DECIMAL(10, 2) DEFAULT 0.00,
    mrp DECIMAL(10, 2) NOT NULL,
    selling_price DECIMAL(10, 2) NOT NULL,
    stock_qty DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    shelf_life_months INT DEFAULT 6,
    batch_id VARCHAR(64) DEFAULT '',
    purchase_date VARCHAR(32) DEFAULT '',
    expiry_date DATE DEFAULT NULL,
    is_bulk_undated BOOLEAN DEFAULT FALSE,
    image_url TEXT,
    source VARCHAR(32) DEFAULT 'MANUAL',
    stocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    upload_timestamp BIGINT DEFAULT 0,
    predicted_shelf_life_days INT DEFAULT NULL,
    predicted_expiry_date VARCHAR(32) DEFAULT '',
    ml_model_version VARCHAR(64) DEFAULT '',
    ml_model_source VARCHAR(64) DEFAULT '',
    ml_status VARCHAR(32) DEFAULT 'SAFE',
    ml_suggested_discount_pct DECIMAL(5, 2) DEFAULT 0.00,
    ml_matched_product VARCHAR(255) DEFAULT '',
    ml_confidence_note TEXT,
    expiry_status ENUM('EXPIRED', 'CRITICAL', 'EXPIRING_SOON', 'SAFE', '') DEFAULT 'SAFE',
    days_until_expiry INT DEFAULT NULL,
    is_disposed BOOLEAN DEFAULT FALSE,
    disposed_at TIMESTAMP NULL DEFAULT NULL,
    disposed_reason VARCHAR(255) DEFAULT '',
    ml_variance_warning TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_shop_sku (shopkeeper_id, sku_id),
    INDEX idx_prod_shop (shopkeeper_id),
    INDEX idx_prod_category (category),
    INDEX idx_prod_expiry (expiry_date),
    INDEX idx_prod_status (expiry_status),
    CONSTRAINT fk_prod_shopkeeper FOREIGN KEY (shopkeeper_id)
        REFERENCES shopkeepers(shopkeeper_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. PRODUCT BATCHES (FIFO Inwarding & Multiple Lots per SKU)
-- ----------------------------------------------------------------------------
CREATE TABLE product_batches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    sku_id VARCHAR(64) NOT NULL,
    shopkeeper_id VARCHAR(64) NOT NULL,
    batch_id VARCHAR(64) NOT NULL,
    quantity DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    stocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    purchase_date VARCHAR(32) DEFAULT '',
    expiry_date DATE DEFAULT NULL,
    predicted_shelf_life_days INT DEFAULT NULL,
    predicted_expiry_date VARCHAR(32) DEFAULT '',
    expiry_status VARCHAR(32) DEFAULT 'SAFE',
    is_disposed BOOLEAN DEFAULT FALSE,
    disposed_at TIMESTAMP NULL DEFAULT NULL,
    mrp DECIMAL(10, 2) DEFAULT 0.00,
    selling_price DECIMAL(10, 2) DEFAULT 0.00,
    cost_price DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_batch_sku (sku_id),
    CONSTRAINT fk_batch_product FOREIGN KEY (product_id)
        REFERENCES products(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_batch_shopkeeper FOREIGN KEY (shopkeeper_id)
        REFERENCES shopkeepers(shopkeeper_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. ORDERS (Customer Storefront & Counter Orders)
-- ----------------------------------------------------------------------------
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL UNIQUE,
    shopkeeper_id VARCHAR(64) NOT NULL,
    customer_id VARCHAR(64) DEFAULT NULL,
    customer_name VARCHAR(128) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_address TEXT,
    source ENUM('WHATSAPP_STORE', 'COUNTER_POS', 'ONLINE') DEFAULT 'WHATSAPP_STORE',
    status ENUM('RECEIVED', 'PACKED', 'SUBSTITUTED', 'DELIVERED', 'COMPLETED', 'CANCELLED') DEFAULT 'RECEIVED',
    total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    payment_method ENUM('CASH', 'UPI', 'UDHAAR') DEFAULT 'UPI',
    payment_status ENUM('PENDING', 'COMPLETED', 'RECORDED_ON_UDHAAR') DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_ord_shop (shopkeeper_id),
    INDEX idx_ord_customer (customer_phone),
    INDEX idx_ord_status (status),
    CONSTRAINT fk_order_shopkeeper FOREIGN KEY (shopkeeper_id)
        REFERENCES shopkeepers(shopkeeper_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. ORDER ITEMS (Normalized Line Items & 4-Rule AI Substitutions)
-- ----------------------------------------------------------------------------
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL,
    sku_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    qty DECIMAL(10, 2) NOT NULL DEFAULT 1.00,
    unit VARCHAR(20) DEFAULT 'pack',
    price DECIMAL(10, 2) NOT NULL,
    out_of_stock BOOLEAN DEFAULT FALSE,
    is_crossed_out BOOLEAN DEFAULT FALSE,
    status ENUM('ACTIVE', 'CROSSED_OUT', 'SUBSTITUTED', 'PENDING_APPROVAL') DEFAULT 'ACTIVE',
    substituted_from VARCHAR(64) DEFAULT NULL,
    substitution_note TEXT,
    alternative_sku VARCHAR(64) DEFAULT NULL,
    alternative_name VARCHAR(255) DEFAULT NULL,
    alternative_price DECIMAL(10, 2) DEFAULT 0.00,
    alternative_savings DECIMAL(10, 2) DEFAULT 0.00,
    alternative_reason TEXT,
    customer_decision ENUM('NONE', 'PENDING', 'ACCEPTED', 'REJECTED') DEFAULT 'NONE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_item_order (order_id),
    INDEX idx_item_sku (sku_id),
    CONSTRAINT fk_item_order FOREIGN KEY (order_id)
        REFERENCES orders(order_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. UDHAAR TRANSACTIONS (Append-Only Financial Ledger & Adjustments)
-- ----------------------------------------------------------------------------
CREATE TABLE udhaar_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id VARCHAR(64) NOT NULL UNIQUE,
    customer_id VARCHAR(64) NOT NULL,
    shopkeeper_id VARCHAR(64) NOT NULL,
    type ENUM('DEBIT', 'CREDIT', 'ADJUSTMENT') NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    balance_after DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    description TEXT,
    status ENUM('COMPLETED', 'ADJUSTED') DEFAULT 'COMPLETED',
    parent_transaction_id VARCHAR(64) DEFAULT NULL,
    adjustment_reason TEXT DEFAULT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_udh_shop (shopkeeper_id),
    INDEX idx_udh_cust (customer_id),
    INDEX idx_udh_parent (parent_transaction_id),
    CONSTRAINT fk_udh_shopkeeper FOREIGN KEY (shopkeeper_id)
        REFERENCES shopkeepers(shopkeeper_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
