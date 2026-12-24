import assert from 'node:assert/strict';
import test from 'node:test';
import { findXmlProvider, matchXmlVatTax } from './purchaseXml.js';

test('finds an existing provider by either RUC field', () => {
  const provider = { ruc: '', ruc_emisor: '0999999999001' };
  assert.equal(findXmlProvider([provider], '0999999999001'), provider);
  assert.equal(findXmlProvider([provider], '0999999999002'), undefined);
});

test('matches XML VAT only when the SRI code and rate identify one tax', () => {
  const tax = { id: 2, codigo_imp: '2', cod_porcentaje: '4', por_impuesto: '15.00' };
  assert.equal(matchXmlVatTax([{ code: '4', rate: 15 }], [tax]), tax);
  assert.equal(matchXmlVatTax([{ code: '5', rate: 15 }], [tax]), null);
  assert.equal(matchXmlVatTax([{ code: '4', rate: 15 }], [tax, { ...tax, id: 3 }]), null);
  assert.equal(matchXmlVatTax([{ code: '4', rate: 15 }, { code: '0', rate: 0 }], [tax]), null);
});
