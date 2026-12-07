import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InvoiceModal } from '../components/common/InvoiceModal';
import { buildAppUrl } from '../utils/appUrl';
import { calculateGstBreakdown, isPincodeServiceable } from '../utils/pricing';

describe('Phase 4 GST, Pincode, URL & Invoice Verification', () => {
  it('splits intra-state GST into CGST + SGST with exact rounding and inter-state into IGST', () => {
    const intra = calculateGstBreakdown({
      taxAmount: 25.01,
      sellerState: 'Karnataka',
      supplyState: 'Karnataka',
      gstEnabled: true,
    });
    expect(intra).toEqual({
      isInterState: false,
      cgstAmount: 12.51,
      sgstAmount: 12.5,
      igstAmount: 0,
    });

    const inter = calculateGstBreakdown({
      taxAmount: 36,
      sellerState: 'Karnataka',
      supplyState: 'Maharashtra',
      gstEnabled: true,
    });
    expect(inter).toEqual({
      isInterState: true,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 36,
    });

    const disabled = calculateGstBreakdown({
      taxAmount: 36,
      sellerState: 'Karnataka',
      supplyState: 'Karnataka',
      gstEnabled: false,
    });
    expect(disabled).toEqual({
      isInterState: false,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
    });
  });

  it('validates serviceable pincodes when configured', () => {
    expect(isPincodeServiceable('560001', { serviceable_pincodes: [] })).toBe(true);
    expect(isPincodeServiceable('560001', { serviceable_pincodes: ['560001', '560002'] })).toBe(true);
    expect(isPincodeServiceable('400001', { serviceable_pincodes: ['560001', '560002'] })).toBe(false);
  });

  it('builds canonical URLs without double slashes', () => {
    const url = buildAppUrl('/staff/setup-password');
    expect(url).toContain('/staff/setup-password');
    expect(url).not.toContain('//staff');
  });

  it('renders TAX_INVOICE with GSTIN and CGST/SGST breakdown in InvoiceModal', () => {
    render(
      <InvoiceModal
        onClose={() => {}}
        invoice={{
          invoice_number: 'SB-INV-2026-00001',
          document_type: 'TAX_INVOICE',
          issued_at: '2026-12-07T10:00:00Z',
          payment_method: 'razorpay',
          payment_status: 'paid',
          subtotal_amount: 500,
          discount_amount: 50,
          delivery_fee: 40,
          tax_amount: 25,
          total_amount: 515,
          seller_snapshot: {
            business_name: 'Scoopy Bliss',
            state: 'Karnataka',
            gstin: '29ABCDE1234F1Z5',
          },
          customer_snapshot: { name: 'Riya', phone: '9876543210' },
          items_snapshot: [
            { product_name: 'Belgian Chocolate Scoop', quantity: 2, unit_price: 250, tax_rate: 5, line_total: 500 },
          ],
          tax_breakdown: { is_inter_state: false, cgst_amount: 12.5, sgst_amount: 12.5, igst_amount: 0 },
        }}
      />
    );

    expect(screen.getByText('TAX INVOICE')).toBeInTheDocument();
    expect(screen.getByText('GSTIN: 29ABCDE1234F1Z5')).toBeInTheDocument();
    expect(screen.getByText('CGST')).toBeInTheDocument();
    expect(screen.getByText('SGST')).toBeInTheDocument();
  });
});
