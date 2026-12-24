import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAtsXml } from './atsXml.js';

const profile = {
  ruc: '1790012345001',
  razonSocial: 'Hotel & Cía',
  numEstabRuc: '001',
  codEstabVentas: '001',
  codSustento: '02',
  tipoComprobanteVenta: '01',
  tipoEmision: 'F',
  parteRelVtas: 'NO',
};

const emptySources = {
  period: '2026-11',
  profile,
  purchases: [],
  purchaseDetails: [],
  sales: [],
  providers: [],
  customers: [],
  payments: [],
  paymentMethods: [],
  retentions: [],
  retentionVouchers: [],
  retentionDetails: [],
};

test('builds purchases with ATS taxes, payment codes and escaped informant data', () => {
  const { xml, warnings } = buildAtsXml({
    ...emptySources,
    purchases: [{
      id: 10,
      fecha_compra: '2026-11-06',
      fecha_registro: '2026-11-07',
      numero_documento: '001-002-229',
      documentos: { codigo: 'CC', tipo_comprobante_sri: '01' },
      autorizacion: '1234567890123456789012345678901234567890123456789',
      proveedor: 5,
      subtotal: 100,
      iva: 15,
    }],
    purchaseDetails: [{
      id: 20,
      factura: 10,
      valor: 100,
      por_impuesto_iva: 15,
      por_retencion_fte: 3,
      tip_retencion: '303',
      por_retencion_iva: 70,
      tip_retencion_iva_id: '729',
    }],
    providers: [{ codigo: 5, ruc_emisor: '0705604601001' }],
    payments: [{ factura: 10, forma_pago: 1 }],
    paymentMethods: [{ id: 1, nombre: 'CONTADO EFECTIVO' }],
    retentions: [
      { codigo: '303', porcentaje: 3, tipoimpuesto: 'fte' },
      { codigo: '729', porcentaje: 70, tipoimpuesto: 'iva' },
    ],
  });

  assert.match(xml, /<razonSocial>Hotel &amp; Cía<\/razonSocial>/);
  assert.match(xml, /<secuencial>000000229<\/secuencial>/);
  assert.match(xml, /<tipoComprobante>01<\/tipoComprobante>/);
  assert.match(xml, /<baseImpGrav>100\.00<\/baseImpGrav>/);
  assert.match(xml, /<montoIva>15\.00<\/montoIva>/);
  assert.match(xml, /<valorRetServicios>10\.50<\/valorRetServicios>/);
  assert.match(xml, /<codRetAir>303<\/codRetAir>/);
  assert.match(xml, /<valRetAir>3\.00<\/valRetAir>/);
  assert.match(xml, /<formaPago>01<\/formaPago>/);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /datos del comprobante de retención/);
});

test('groups sales by customer and document type, and applies credit-note sign to totals', () => {
  const { xml } = buildAtsXml({
    ...emptySources,
    sales: [
      {
        id: 1,
        fecha_emision: '2026-11-12',
        cliente: '0993377792001',
        documento: { codigo: '01' },
        subtotal_cer: 20,
        subtotal_imp: 80,
        val_impuesto_iva: 12,
      },
      {
        id: 2,
        fecha_emision: '2026-11-13',
        cliente: '0993377792001',
        documento: { codigo: '04' },
        subtotal_cer: 10,
        subtotal_imp: 0,
        val_impuesto_iva: 0,
      },
      {
        id: 3,
        fecha_emision: '2026-10-13',
        cliente: '0993377792001',
        documento: { codigo: '01' },
        subtotal_imp: 500,
      },
    ],
    customers: [{ cedula: '0993377792001' }],
  });

  assert.match(xml, /<totalVentas>90\.00<\/totalVentas>/);
  assert.match(xml, /<numeroComprobantes>1<\/numeroComprobantes>/);
  assert.match(xml, /<tipoComprobante>04<\/tipoComprobante>/);
  assert.match(xml, /<ventasEstab>90\.00<\/ventasEstab>/);
  assert.equal((xml.match(/<detalleVentas>/g) ?? []).length, 2);
});

test('does not duplicate purchase bases when purchase detail rows are unavailable', () => {
  const { xml } = buildAtsXml({
    ...emptySources,
    purchases: [{
      id: 11,
      fecha_compra: '2026-11-06',
      numero_documento: '001-001-000000011',
      documentos: { codigo: 'CC', tipo_comprobante_sri: '01' },
      autorizacion: '1234567890',
      proveedor: 5,
      subtotal: 100,
      iva: 0,
    }],
    providers: [{ codigo: 5, ruc_emisor: '0705604601001' }],
  });

  assert.match(xml, /<baseImponible>100\.00<\/baseImponible>/);
  assert.match(xml, /<baseImpGrav>0\.00<\/baseImpGrav>/);
});

test('uses saved retention vouchers and details for ATS purchase retentions', () => {
  const { xml, warnings } = buildAtsXml({
    ...emptySources,
    purchases: [{
      id: 21,
      fecha_compra: '2026-11-06',
      numero_documento: '001-001-000000021',
      documentos: { codigo: 'CC', tipo_comprobante_sri: '01' },
      autorizacion: '1234567890',
      proveedor: 5,
      subtotal: 100,
      iva: 15,
    }],
    providers: [{ codigo: 5, ruc_emisor: '0705604601001' }],
    retentions: [
      { codigo: '303', codigo_ats: '303', porcentaje: 3, tipoimpuesto: 'fte' },
      { codigo: '729', codigo_ats: '729', porcentaje: 70, tipoimpuesto: 'iva' },
    ],
    retentionVouchers: [{
      id: 9,
      compra_id: 21,
      fecha_emision: '2026-11-10',
      numero_documento: '001-002-000000009',
      autorizacion: '9876543210',
      anulado: false,
    }],
    retentionDetails: [
      { id: 1, retencion_id: 9, tipo_retencion_id: '303', base_imponible: 100, porcentaje: 3, valor_retenido: 3 },
      { id: 2, retencion_id: 9, tipo_retencion_id: '729', base_imponible: 15, porcentaje: 70, valor_retenido: 10.5 },
    ],
  });

  assert.match(xml, /<codRetAir>303<\/codRetAir>/);
  assert.match(xml, /<valRetAir>3\.00<\/valRetAir>/);
  assert.match(xml, /<valorRetServicios>10\.50<\/valorRetServicios>/);
  assert.match(xml, /<estabRetencion1>001<\/estabRetencion1>/);
  assert.match(xml, /<autRetencion1>9876543210<\/autRetencion1>/);
  assert.match(xml, /<fechaEmiRet1>10\/11\/2026<\/fechaEmiRet1>/);
  assert.equal(warnings.length, 0);
});

test('requires complete taxpayer identity and supported period', () => {
  assert.throws(
    () => buildAtsXml({ ...emptySources, profile: { ...profile, ruc: '' } }),
    /RUC del informante/
  );
  assert.throws(
    () => buildAtsXml({ ...emptySources, period: '2026-13' }),
    /periodo ATS válido/
  );
});
