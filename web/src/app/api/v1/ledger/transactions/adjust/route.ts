import { NextRequest, NextResponse } from 'next/server';
import dataStore from '@/lib/data-store';

/**
 * Adjustment Entry (linked reversing entry, never edit/delete)
 * As required by PRD Section 6.4 and TRD Section 3.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { parent_transaction_id, reason } = body;

    if (!parent_transaction_id) {
      return NextResponse.json({ success: false, error: 'parent_transaction_id is required' }, { status: 400 });
    }

    const adjustmentTx = dataStore.addAdjustmentEntry(
      parent_transaction_id,
      reason || 'Correction of previous entry'
    );

    const updatedCustomer = dataStore.getCustomerById(adjustmentTx.customer_id);

    return NextResponse.json({
      success: true,
      adjustment_transaction: adjustmentTx,
      customer: updatedCustomer
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
