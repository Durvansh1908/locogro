import { NextRequest, NextResponse } from 'next/server';
import dataStore from '@/lib/data-store';

export async function POST(
  request: NextRequest,
  { params }: { params: { customerId: string } }
) {
  try {
    const { customerId } = params;
    const reminder = dataStore.generateCustomerReminder(customerId);
    const customer = dataStore.getCustomerById(customerId);

    return NextResponse.json({
      success: true,
      customer,
      reminder
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 404 });
  }
}
