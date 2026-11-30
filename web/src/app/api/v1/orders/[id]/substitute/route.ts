import { NextRequest, NextResponse } from 'next/server';
import dataStore from '@/lib/data-store';

/**
 * AI Substitution Proposal & Application
 * Evaluates candidate products against the 4 strict rules
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { searchParams } = new URL(request.url);
  const skuId = searchParams.get('sku_id');

  if (!skuId) {
    return NextResponse.json({ success: false, error: 'sku_id is required' }, { status: 400 });
  }

  const proposal = dataStore.getSubstitution(skuId);
  return NextResponse.json({
    success: true,
    has_substitute: !!proposal,
    proposal
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { original_sku, substitute_sku, accept } = body;

    const order = dataStore.getOrderById(id);
    if (!order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    if (accept) {
      const substituteProduct = dataStore.getProductById(substitute_sku);
      if (!substituteProduct) {
        return NextResponse.json({ success: false, error: 'Substitute product not found' }, { status: 404 });
      }

      // Replace line item
      order.items = order.items.map(item => {
        if (item.sku_id === original_sku) {
          return {
            sku_id: substituteProduct.sku_id,
            name: substituteProduct.name,
            qty: item.qty,
            unit: substituteProduct.unit,
            price: substituteProduct.selling_price,
            substituted_from: original_sku,
            substitution_note: `Replaced with ${substituteProduct.name}`
          };
        }
        return item;
      });

      // Recalculate total
      order.total = order.items.reduce((sum, it) => sum + it.price * it.qty, 0);
    } else {
      // Customer declined substitution, remove out-of-stock item
      order.items = order.items.filter(item => item.sku_id !== original_sku);
      order.total = order.items.reduce((sum, it) => sum + it.price * it.qty, 0);
    }

    return NextResponse.json({
      success: true,
      message: accept ? 'Substitution accepted' : 'Item removed from order',
      order
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
