-- ============================================================================
-- LocoGro Kirana Platform - Comprehensive MySQL Seed Data
-- Populates default Kirana store, customers, products, and ledger
-- ============================================================================

USE locogro;

-- Clear previous data in correct relational order
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE udhaar_transactions;
TRUNCATE TABLE order_items;
TRUNCATE TABLE orders;
TRUNCATE TABLE product_batches;
TRUNCATE TABLE products;
TRUNCATE TABLE customers;
TRUNCATE TABLE shopkeepers;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Insert Default Shopkeeper
INSERT INTO shopkeepers (
    shopkeeper_id, shop_code, store_name, owner_name, phone, vpa,
    address, city, category, pin, rating, total_reviews, whatsapp_enabled, role, is_active
) VALUES (
    'shop_12345', 'LG-GZEHKQ', 'Gupta General & Kirana Store', 'Radheshyam Gupta',
    '+918692939033', 'guptakirana@okaxis', 'Shop 4, Main Market, Sector 14, Gurugram, Haryana',
    'Gurugram', 'General Kirana & Grocery', '1234', 4.80, 340, TRUE, 'shopkeeper', TRUE
), (
    'shop_ashok_4153', 'LG-GFX55L', 'Ashok Dugdhalay', 'Siddhi Lingayat',
    '+918591609843', 'ashokdugdhalay@okaxis', 'Shop 12, Station Road, Pune, Maharashtra',
    'Pune', 'Dairy & Fresh Grocery', '1234', 4.90, 185, TRUE, 'shopkeeper', TRUE
);

-- 2. Insert Customers
INSERT INTO customers (
    customer_id, shopkeeper_id, name, phone, current_balance, address, pin, is_registered, role
) VALUES
('cust_001', 'shop_12345', 'Aarav Mehta', '+919911223344', 1250.00, 'Flat 402, Lotus Towers, Sector 15', '1234', TRUE, 'customer'),
('cust_002', 'shop_12345', 'Pooja Sharma', '+919876543210', 4850.00, 'Flat 101, Palm Grove, Sector 14', '1234', TRUE, 'customer'),
('cust_003', 'shop_12345', 'Amit Singhania', '+919810556677', 0.00, 'Kothi 78, Circular Road', '1234', TRUE, 'customer'),
('cust_004', 'shop_12345', 'Sunita Devi Verma', '+919873456789', 320.00, 'Flat 204, Shiv Shakti Apts', '1234', TRUE, 'customer'),
('cust_005', 'shop_12345', 'Durva', '+918692939033', 0.00, 'House 12B, Gali No. 3, Sector 14', '1234', TRUE, 'customer'),
('cust_006', 'shop_12345', 'Vikas Patel', '+919899112233', 840.00, 'B-44, Sector 14 Extn', '1234', TRUE, 'customer'),
('cust_007', 'shop_12345', 'Priya Rajesh', '+919818889900', 0.00, 'D-12, Green Park Enclave', '1234', TRUE, 'customer');

-- 3. Insert Products
INSERT INTO products (
    sku_id, shopkeeper_id, name, category, unit, pack_size, cost_price, mrp, selling_price, stock_qty,
    shelf_life_months, batch_id, expiry_date, expiry_status, days_until_expiry, source
) VALUES
('SKU-ATT-001', 'shop_12345', 'Aashirvaad Shudh Chakki Atta 5kg', 'Atta & Grains', 'pack', '5kg', 200.00, 245.00, 225.00, 0.00, 3, 'BAT-ATT-2609', '2026-11-20', 'CRITICAL', 7, 'MANUAL'),
('SKU-ATT-002', 'shop_12345', 'Fortune Chakki Fresh Atta 5kg', 'Atta & Grains', 'pack', '5kg', 185.00, 230.00, 215.00, 14.00, 3, 'BAT-ATT-2610', '2026-12-01', 'EXPIRING_SOON', 18, 'MANUAL'),
('SKU-OIL-001', 'shop_12345', 'Fortune Sunlite Refined Oil 1L', 'Oils & Ghee', 'pack', '1L', 125.00, 155.00, 142.00, 48.00, 12, 'BAT-OIL-2605', '2027-03-08', 'SAFE', 115, 'MANUAL'),
('SKU-DAIRY-001', 'shop_12345', 'Amul Butter Pasteurized 500g', 'Dairy & Fresh', 'pack', '500g', 240.00, 285.00, 270.00, 8.00, 6, 'BAT-AMU-2601', '2026-11-25', 'CRITICAL', 12, 'MANUAL'),
('SKU-SNK-001', 'shop_12345', 'Parle-G Gold Biscuits 1kg', 'Packaged Snacks', 'pack', '1kg', 78.00, 105.00, 95.00, 18.00, 9, 'BAT-PRL-2603', '2027-01-10', 'SAFE', 58, 'MANUAL'),
('SKU-SPICE-001', 'shop_12345', 'Tata Salt Vacuum Evaporated 1kg', 'Spices & Essentials', 'pack', '1kg', 22.00, 28.00, 26.00, 35.00, 24, 'BAT-SLT-2601', '2027-11-15', 'SAFE', 367, 'MANUAL'),
('SKU-DAL-001', 'shop_12345', 'Tata Sampann Unpolished Toor Dal 1kg', 'Dal & Pulses', 'pack', '1kg', 145.00, 185.00, 172.00, 22.00, 12, 'BAT-TRD-2602', '2027-04-18', 'SAFE', 156, 'MANUAL'),
('SKU-SNK-002', 'shop_12345', 'Maggi 2-Minute Noodles 70g (Pack of 4)', 'Packaged Snacks', 'pack', '280g', 48.00, 60.00, 56.00, 30.00, 8, 'BAT-MAG-2604', '2027-02-15', 'SAFE', 94, 'MANUAL');

-- 4. Insert Udhaar Ledger Transactions
INSERT INTO udhaar_transactions (
    transaction_id, customer_id, shopkeeper_id, type, amount, balance_after, description, status
) VALUES
('tx_1001', 'cust_002', 'shop_12345', 'DEBIT', 2500.00, 2500.00, 'Monthly grocery basket on Udhaar', 'COMPLETED'),
('tx_1002', 'cust_002', 'shop_12345', 'DEBIT', 2350.00, 4850.00, 'Atta, Oil & Dairy purchase', 'COMPLETED'),
('tx_1003', 'cust_001', 'shop_12345', 'DEBIT', 1250.00, 1250.00, 'Festival essentials', 'COMPLETED'),
('tx_1004', 'cust_004', 'shop_12345', 'DEBIT', 320.00, 320.00, 'Dairy & Spices', 'COMPLETED');

-- 5. Insert Orders & Order Items
INSERT INTO orders (
    order_id, shopkeeper_id, customer_id, customer_name, customer_phone, customer_address, source, status, total_amount, subtotal, payment_method, payment_status
) VALUES
('ord_101', 'shop_12345', 'cust_002', 'Pooja Sharma', '+919876543210', 'Flat 101, Palm Grove, Sector 14', 'WHATSAPP_STORE', 'RECEIVED', 436.00, 436.00, 'UPI', 'PENDING'),
('ord_102', 'shop_12345', 'cust_001', 'Aarav Mehta', '+919911223344', 'Flat 402, Lotus Towers, Sector 15', 'WHATSAPP_STORE', 'PACKED', 446.00, 446.00, 'UDHAAR', 'RECORDED_ON_UDHAAR');

INSERT INTO order_items (
    order_id, sku_id, name, qty, unit, price, out_of_stock, status, alternative_sku, alternative_name, alternative_price, alternative_savings, alternative_reason
) VALUES
('ord_101', 'SKU-ATT-001', 'Aashirvaad Shudh Chakki Atta 5kg', 1.00, 'pack', 225.00, TRUE, 'SUBSTITUTED', 'SKU-ATT-002', 'Fortune Chakki Fresh Atta 5kg', 215.00, 10.00, 'Same category (Atta & Grains), matching 5kg size (Saves ₹10)'),
('ord_101', 'SKU-OIL-001', 'Fortune Sunlite Refined Oil 1L', 1.00, 'pack', 142.00, FALSE, 'ACTIVE', NULL, NULL, 0.00, 0.00, ''),
('ord_101', 'SKU-SNK-001', 'Parle-G Gold Biscuits 1kg', 1.00, 'pack', 95.00, FALSE, 'ACTIVE', NULL, NULL, 0.00, 0.00, '');
