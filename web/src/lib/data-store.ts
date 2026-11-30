import {
  Customer,
  Product,
  UdhaarTransaction,
  Order,
  InvoiceScanResult,
  findBestSubstitution,
  SubstitutionProposal
} from '../../../shared/types';
import seedDataRaw from '../../../shared/seed-data.json';
import sqliteDb from './sqlite-db';

class LocoGroDataStore {
  private sampleInvoices: InvoiceScanResult[] = [...seedDataRaw.sample_invoices] as InvoiceScanResult[];

  getShopkeeper() {
    return sqliteDb.getShopkeeper();
  }

  // --- Product & Inventory ---
  getProducts(category?: string, query?: string): Product[] {
    return sqliteDb.getProducts(category, query);
  }

  getProductById(skuId: string): Product | undefined {
    return sqliteDb.getProductById(skuId);
  }

  updateStock(skuId: string, delta: number): Product | undefined {
    return sqliteDb.updateStock(skuId, delta);
  }

  approveInvoiceLines(lines: any[]): { updatedCount: number; createdCount: number } {
    return sqliteDb.approveInvoiceLines(lines);
  }

  logArrival(name: string, category: string, quantity: number, unit: any, packSize: string, purchaseDate: string): Product {
    return sqliteDb.logArrival(name, category, quantity, unit, packSize, purchaseDate);
  }

  // --- Customers & Digital Udhaar Khata ---
  getCustomers(): Customer[] {
    return sqliteDb.getCustomers();
  }

  getCustomerById(customerId: string): Customer | undefined {
    return sqliteDb.getCustomerById(customerId);
  }

  getCustomerByPhone(phone: string): Customer | undefined {
    return sqliteDb.getCustomerByPhone(phone);
  }

  upsertCustomerByPhone(name: string, phone: string, address?: string, balance: number = 0): Customer {
    return sqliteDb.upsertCustomerByPhone(name, phone, address, balance);
  }

  getUdhaarTransactions(customerId?: string): UdhaarTransaction[] {
    return sqliteDb.getUdhaarTransactions(customerId);
  }

  addUdhaarTransaction(
    customerId: string,
    type: 'DEBIT' | 'CREDIT',
    amount: number,
    description: string
  ): UdhaarTransaction {
    return sqliteDb.addUdhaarTransaction(customerId, type, amount, description);
  }

  addAdjustmentEntry(parentTransactionId: string, reason: string): UdhaarTransaction {
    return sqliteDb.addAdjustmentEntry(parentTransactionId, reason);
  }

  generateCustomerReminder(customerId: string) {
    return sqliteDb.generateCustomerReminder(customerId);
  }

  // --- Orders ---
  getOrders(): Order[] {
    return sqliteDb.getOrders();
  }

  getOrderById(orderId: string): Order | undefined {
    return sqliteDb.getOrderById(orderId);
  }

  createOrder(orderData: Partial<Order>): Order {
    return sqliteDb.createOrder(orderData);
  }

  updateOrderStatus(orderId: string, status: Order['status']): Order | undefined {
    return sqliteDb.updateOrderStatus(orderId, status);
  }

  // --- AI Substitution Engine ---
  getSubstitution(skuId: string): SubstitutionProposal | null {
    const product = this.getProductById(skuId);
    if (!product) return null;
    return findBestSubstitution(product, this.getProducts());
  }

  // --- Invoice Scanning Samples ---
  getSampleInvoice(): InvoiceScanResult {
    return this.sampleInvoices[0];
  }
}

// Global singleton instance for the app lifecycle
const globalDataStore = new LocoGroDataStore();

export default globalDataStore;
