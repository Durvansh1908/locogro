import { NextRequest, NextResponse } from 'next/server';
import dataStore from '@/lib/data-store';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { lines } = body;

    if (!Array.isArray(lines) || lines.length === 0) {
      return NextResponse.json({ success: false, error: 'Approved lines array is required' }, { status: 400 });
    }

    const result = dataStore.approveInvoiceLines(lines);

    return NextResponse.json({
      success: true,
      message: `Approved: ${result.updatedCount} SKUs updated, ${result.createdCount} new SKUs created.`,
      result
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
