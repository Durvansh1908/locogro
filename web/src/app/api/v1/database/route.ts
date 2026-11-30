import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/sqlite-db';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const table = searchParams.get('table') || undefined;

  const stats = db.getDatabaseStats();

  let rows: any[] = [];
  if (table) {
    try {
      rows = db.getTableRows(table, 100);
    } catch (e: any) {
      return NextResponse.json({ success: false, error: e.message }, { status: 400 });
    }
  }

  return NextResponse.json({
    success: true,
    stats,
    selected_table: table || 'all',
    rows
  });
}
