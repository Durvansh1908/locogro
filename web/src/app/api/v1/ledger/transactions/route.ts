import { NextRequest, NextResponse } from 'next/server';
import dataStore from '@/lib/data-store';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customer_id, type, amount, description } = body;

    if (!customer_id || !type || !amount) {
      return NextResponse.json({ success: false, error: 'customer_id, type (DEBIT/CREDIT) and amount are required' }, { status: 400 });
    }

    if (type !== 'DEBIT' && type !== 'CREDIT') {
      return NextResponse.json({ success: false, error: 'type must be DEBIT or CREDIT' }, { status: 400 });
    }

    const tx = dataStore.addUdhaarTransaction(
      customer_id,
      type,
      Number(amount),
      description || (type === 'DEBIT' ? 'Goods given on credit' : 'Cash/UPI payment received')
    );

    const updatedCustomer = dataStore.getCustomerById(customer_id);

    return NextResponse.json({
      success: true,
      transaction: tx,
      customer: updatedCustomer
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
