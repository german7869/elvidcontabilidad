import assert from 'node:assert/strict';
import test from 'node:test';
import {
  documentCode,
  documentName,
  documentSriType,
  documentsFromResponse,
  invoiceDocumentCode,
} from './purchaseDocuments.js';

test('reads configured document codes and names from the API list', () => {
  const documents = documentsFromResponse([
    { codigo: 'CC', nombre: 'COMPROBANTE COMPRAS' },
    { codigo: 'CE', nombre: 'COMPROBANTES DE EGRESO' },
  ]);

  assert.equal(documentCode(documents[0]), 'CC');
  assert.equal(documentName(documents[0]), 'COMPROBANTE COMPRAS');
});

test('resolves the selected document relation and its configured SRI type', () => {
  const document = { codigo: 'CC', nombre: 'COMPROBANTE COMPRAS', tipo_comprobante_sri: '01' };

  assert.equal(invoiceDocumentCode({ documentos: document }), 'CC');
  assert.equal(documentSriType(document), '01');
});

test('rejects a response that is not a document list', () => {
  assert.throws(() => documentsFromResponse({ detail: 'not a list' }), /no devolvió una lista/);
});
