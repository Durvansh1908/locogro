import { NextRequest, NextResponse } from 'next/server';
import dataStore from '@/lib/data-store';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || undefined;
  const q = searchParams.get('q') || undefined;

  const products = dataStore.getProducts(category, q);
  const shopkeeper = dataStore.getShopkeeper();
  return NextResponse.json({
    success: true,
    count: products.length,
    shopkeeper,
    products
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, category, quantity, unit, pack_size, purchase_date } = body;

    if (!name || !quantity) {
      return NextResponse.json({ success: false, error: 'Name and quantity are required' }, { status: 400 });
    }

    const created = dataStore.logArrival(
      name,
      category || 'Spices & Essentials',
      Number(quantity),
      unit || 'kg',
      pack_size || `${quantity}${unit || 'kg'}`,
      purchase_date || new Date().toISOString()
    );

    return NextResponse.json({ success: true, product: created });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
