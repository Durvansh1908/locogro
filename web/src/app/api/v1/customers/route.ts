import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/sqlite-db';

export async function GET() {
  const customers = db.getCustomers();
  return NextResponse.json({
    success: true,
    count: customers.length,
    customers
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, phone, address, balance } = body;

    if (!phone || !phone.trim()) {
      return NextResponse.json({ success: false, error: 'Phone number is required' }, { status: 400 });
    }

    const customer = db.upsertCustomerByPhone(
      name || 'Customer',
      phone,
      address || undefined,
      Number(balance) || 0
    );

    return NextResponse.json({
      success: true,
      message: 'Customer saved to SQLite database successfully',
      customer
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
