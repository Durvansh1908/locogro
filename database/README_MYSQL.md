# LocoGro - MySQL Database Architecture & Capstone Guide

This directory contains the production-ready relational **MySQL 8.0+** schema and seed datasets for the **LocoGro Kirana Platform Capstone Project**.

---

## 🚀 1. How to Import into MySQL Workbench 8.0 (1-Click Setup)

1. Open **MySQL Workbench 8.0** from your Start Menu.
2. Click on **Local instance MySQL80** and enter your MySQL root password.
3. In the top menu, go to **File** → **Open SQL Script...** (or press `Ctrl + Shift + O`).
4. Select `database/schema.sql` and click the **⚡ Execute (Lightning Bolt)** icon.
   - *This creates the `locogro` database with all 7 relational tables, primary keys, foreign keys, and indexes.*
5. Open and execute `database/seed.sql` to populate sample shopkeepers, products, customers, orders, and ledger transactions.
6. In the left **Schemas** sidebar, right-click and click **Refresh All**. You will see the `locogro` database with all tables ready!

---

## 📊 2. How to Generate the ER Diagram for Your Capstone Report

MySQL Workbench has a built-in reverse engineering tool to generate publication-quality ER Diagrams:

1. In MySQL Workbench top menu, click **Database** → **Reverse Engineer...** (or press `Ctrl + R`).
2. Keep `Stored Connection: Local instance MySQL80` and click **Next**.
3. Enter your MySQL password and click **Next**.
4. In the schema list, select **`locogro`** and click **Next**.
5. Click **Execute** → **Next** → **Finish**.
6. **Result**: MySQL Workbench displays the complete visual **EER Diagram** with all tables, primary keys (`PK`), and foreign key connection lines (`FK`).
7. Go to **File** → **Export** → **Export as PNG...** or **Export as PDF...** to include it directly into your Capstone Report and Presentation Slides!

---

## 🧠 3. Top 10 SQL Queries for Capstone Evaluation & Viva

When examiners ask you to write or demonstrate SQL queries during your project viva, use these:

### Query 1: Udhaar Khata Summary by Customer (JOIN + Aggregation)
```sql
SELECT 
    c.customer_id,
    c.name AS customer_name,
    c.phone,
    c.current_balance AS running_balance_owed,
    COUNT(u.id) AS total_ledger_transactions,
    MAX(u.timestamp) AS last_transaction_date
FROM customers c
LEFT JOIN udhaar_transactions u ON c.customer_id = u.customer_id
WHERE c.shopkeeper_id = 'shop_12345'
GROUP BY c.customer_id, c.name, c.phone, c.current_balance
ORDER BY c.current_balance DESC;
```

### Query 2: FIFO Expiry Alert (Expiring within next 30 days)
```sql
SELECT 
    p.sku_id,
    p.name AS product_name,
    p.category,
    p.stock_qty,
    p.selling_price,
    p.expiry_date,
    DATEDIFF(p.expiry_date, CURDATE()) AS days_left,
    p.expiry_status
FROM products p
WHERE p.shopkeeper_id = 'shop_12345'
  AND p.expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
  AND p.stock_qty > 0
ORDER BY p.expiry_date ASC;
```

### Query 3: Out-of-Stock Products & 4-Rule AI Substitutions
```sql
SELECT 
    p.sku_id,
    p.name AS out_of_stock_item,
    p.category,
    p.selling_price,
    sub.sku_id AS eligible_substitute_sku,
    sub.name AS substitute_product_name,
    sub.selling_price AS substitute_price,
    sub.stock_qty AS live_stock_available
FROM products p
JOIN products sub 
  ON p.category = sub.category 
 AND p.shopkeeper_id = sub.shopkeeper_id
 AND sub.stock_qty > 0
 AND sub.sku_id != p.sku_id
WHERE p.stock_qty <= 0
  AND ABS((sub.selling_price - p.selling_price) / p.selling_price) <= 0.15;
```

### Query 4: Detailed Order Breakdown with Line Items
```sql
SELECT 
    o.order_id,
    o.customer_name,
    o.source,
    o.status AS order_status,
    oi.name AS item_name,
    oi.qty,
    oi.price AS unit_price,
    (oi.qty * oi.price) AS line_total,
    oi.status AS item_status,
    oi.alternative_name AS substituted_with
FROM orders o
JOIN order_items oi ON o.order_id = oi.order_id
WHERE o.shopkeeper_id = 'shop_12345'
ORDER BY o.created_at DESC;
```

### Query 5: Store Inventory Valuation & Profit Margins
```sql
SELECT 
    category,
    COUNT(*) AS total_items,
    SUM(stock_qty) AS total_units_in_stock,
    SUM(cost_price * stock_qty) AS total_inventory_cost,
    SUM(selling_price * stock_qty) AS potential_retail_revenue,
    ROUND(SUM((selling_price - cost_price) * stock_qty), 2) AS estimated_gross_profit
FROM products
WHERE shopkeeper_id = 'shop_12345'
GROUP BY category
ORDER BY potential_retail_revenue DESC;
```

---

## 🛡️ 4. Capstone Viva Defense: "Why MySQL for LocoGro?"

If the external examiner asks: *"Why did you choose MySQL instead of NoSQL/MongoDB?"*

> **Answer:**  
> *"LocoGro handles financial credit ledgers (Udhaar Khata) and inventory stock transactions. In Kirana commerce, consistency is critical. We implemented MySQL because:*  
> 1. *It provides **ACID compliance** with InnoDB engine, ensuring that counter billing and Udhaar balance adjustments happen atomically.*  
> 2. *It enforces **Foreign Key constraints**, guaranteeing that orders and ledger entries can never refer to deleted or orphan shopkeepers.*  
> 3. *It enables seamless relational queries (`JOINs`) between customers, orders, items, and audit adjustments."*
