import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPurchaseAccountingLines, purchaseJournalConcept, purchaseJournalMarker } from './purchaseAccounting.js';

const baseInput = {
  details: [{
    producto: '1',
    cantidad: '1',
    costo: '100',
    valor: '100',
    codigo_impuesto: 'tax-15',
    por_impuesto_iva: '15',
    tip_retencion: 'fte-312',
    por_retencion_fte: '2',
    tip_retencion_iva_id: 'iva-30',
    por_retencion_iva: '30',
  }],
  products: [{ id: 1, cuenta: '' }],
  taxCodes: [{ id: 'tax-15', cuenta: '' }],
  retentions: [
    { codigo: 'fte-312', tipoimpuesto: 'fte', cuenta_id: '' },
    { codigo: 'iva-30', tipoimpuesto: 'iva', cuenta_id: '' },
  ],
  payments: [{ forma_pago: 'cash', valor: '108.50' }],
  paymentMethods: [{ id: 'cash', nombre: 'Transferencia', cuenta: '101020102' }],
  total: 115,
};

test('builds a balanced purchase entry with product, VAT, retention and payment accounts', () => {
  const result = buildPurchaseAccountingLines(baseInput);
  const line = (account) => result.lines.find((item) => item.account === account);

  assert.equal(result.debitTotal, 115);
  assert.equal(result.creditTotal, 115);
  assert.deepEqual(line('5020226'), { account: '5020226', debit: 100, credit: 0 });
  assert.deepEqual(line('101050401'), { account: '101050401', debit: 15, credit: 0 });
  assert.deepEqual(line('201070112'), { account: '201070112', debit: 0, credit: 2 });
  assert.deepEqual(line('201070121'), { account: '201070121', debit: 0, credit: 4.5 });
  assert.deepEqual(line('101020102'), { account: '101020102', debit: 0, credit: 108.5 });
});

test('posts an unpaid balance to the configured accounts-payable account', () => {
  const result = buildPurchaseAccountingLines({
    ...baseInput,
    details: [{ ...baseInput.details[0], tip_retencion: '', por_retencion_fte: '0', tip_retencion_iva_id: '', por_retencion_iva: '0' }],
    payments: [],
    total: 115,
  });

  assert.equal(result.debitTotal, 115);
  assert.equal(result.creditTotal, 115);
  assert.deepEqual(
    result.lines.find((item) => item.account === '201030101'),
    { account: '201030101', debit: 0, credit: 115 }
  );
});

test('rejects payments that exceed the purchase total instead of posting an unbalanced entry', () => {
  assert.throws(
    () => buildPurchaseAccountingLines({
      ...baseInput,
      details: [{ ...baseInput.details[0], tip_retencion: '', por_retencion_fte: '0', tip_retencion_iva_id: '', por_retencion_iva: '0' }],
      payments: [{ forma_pago: 'cash', valor: '116' }],
      total: 115,
    }),
    /superan el total/
  );
});

test('creates a stable marker for the purchase journal', () => {
  assert.equal(purchaseJournalMarker(42), '[COMPRA:42]');
  assert.equal(purchaseJournalConcept(42, '001-001-000000007'), '[COMPRA:42] 001-001-000000007');
});
