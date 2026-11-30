import { NextRequest, NextResponse } from 'next/server';
import dataStore from '@/lib/data-store';

export async function GET(request: NextRequest) {
  const customers = dataStore.getCustomers();
  const transactions = dataStore.getUdhaarTransactions();

  const totalOwed = customers.reduce((sum, c) => sum + Math.max(0, c.current_balance), 0);
  const activeDefaulters = customers.filter(c => c.current_balance > 0).length;

  return NextResponse.json({
    success: true,
    stats: {
      total_outstanding_amount: totalOwed,
      customers_with_dues: activeDefaulters,
      total_customers: customers.length
    },
    customers,
    recent_transactions: transactions.slice(0, 15)
  });
}
