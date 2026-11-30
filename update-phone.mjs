import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const dbPath = path.resolve('data/locogro.db');
const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');

console.log('Current Shopkeepers:');
console.log(db.prepare('SELECT * FROM shopkeepers').all());

console.log('\nCurrent Customers:');
console.log(db.prepare('SELECT customer_id, name, phone, current_balance FROM customers').all());

// Update Shopkeeper phone to +918692939033
db.prepare("UPDATE shopkeepers SET phone = '+918692939033'").run();

// Update Durva or previous test phone to +918692939033
db.prepare("UPDATE customers SET phone = '+918692939033' WHERE customer_id = 'cust_101' OR name = 'Durva'").run();

console.log('\n--- AFTER UPDATE ---');
console.log('Updated Shopkeeper:');
console.log(db.prepare('SELECT * FROM shopkeepers').all());

console.log('\nUpdated Customers:');
console.log(db.prepare('SELECT customer_id, name, phone, current_balance FROM customers').all());
