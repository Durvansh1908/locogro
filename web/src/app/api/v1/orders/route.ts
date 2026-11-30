import { NextRequest, NextResponse } from 'next/server';
import dataStore from '@/lib/data-store';

export async function GET(request: NextRequest) {
  const orders = dataStore.getOrders();
  return NextResponse.json({
    success: true,
    count: orders.length,
    orders
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customer_name, customer_phone, customer_address, source, delivery_type, items } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: 'Order must contain at least one item' }, { status: 400 });
    }

    const order = dataStore.createOrder({
      customer_name,
      customer_phone,
      customer_address,
      source: source || 'WHATSAPP',
      delivery_type: delivery_type || 'DELIVERY',
      items
    });

    return NextResponse.json({
      success: true,
      order
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
