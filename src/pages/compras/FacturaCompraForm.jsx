import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import {
  documentCode,
  documentName,
  documentSriType,
  documentsFromResponse,
} from './purchaseDocuments';
import { findXmlProvider, matchXmlVatTax } from './purchaseXml';
import {
  buildPurchaseAccountingLines,
  purchaseJournalConcept,
  purchaseJournalMarker,
} from './purchaseAccounting';

const today = () => new Date().toISOString().slice(0, 10);

const API_PATHS = {
  invoices: '/compras/Factura_compra_list/',
  documents: '/configuraciones/documento_list/',
  details: '/compras/Detalle_compra_list/',
  providers: '/compras/Proveedor_list/',
  products: '/productos/Producto_list/',
  units: '/productos/saldos_contable_list/',
  retentions: '/compras/Tipo_retencion_list/',
  taxCodes: '/configuraciones/codigo_impuesto_list/',
  sustentoCatalog: '/compras/Sustento_tributario_list/',
  paymentMethods: '/contabilidad/formas_pago_list/',
  payments: '/compras/FormaPago_compra_list/',
  retentionVouchers: '/compras/Retencion_list/',
  retentionDetails: '/compras/Detalle_retencion_list/',
  journalEntries: '/contabilidad/asientos_diario_list/',
  journalDetails: '/contabilidad/asientos_detalle_list/',
  journalNumber: '/contabilidad/nrodocumento/',
};

const emptyInvoice = () => ({
  fecha_emision: today(),
  fecha_registro: today(),
  documentos: '',
  numero: '',
  proveedor: '',
  numero_secuencial: '',
  punto_emision: '001',
  codigo_establecimiento: '001',
  ide_credito_tri: '01',
  subtotal: '0',
  subtotal_cer: '0',
  subtotal_imp: '0',
  por_descuento: '0',
  val_descuento: '0',
  por_impuesto_iva: '0',
  val_impuesto_iva: '0',
  val_impuesto_c: '0',
  total: '0',
  val_contado: '0',
  val_anticipo: '0',
  val_credito: '0',
  val_cheque: '0',
  val_tarjeta_cre: '0',
  val_tarjeta_deb: '0',
  val_asumido: '0',
  responsable: 'ADMS',
  bloqueado: 'F',
  observacion: '',
  validado: 'F',
  borrador: 'F',
  comprobante_electronico: '',
  usuario: 'ADMS',
  estado_compra: 'borrador',
  estado_retencion: 'pendiente',
  cod_sustento: '',
  anulado: false,
});

const emptyRetentionVoucher = () => ({
  documentos_id: '',
  fecha_emision: today(),
  numero_documento: '',
  autorizacion: '',
  anulado: false,
});

const emptyDetail = () => ({
  producto: '',
  cantidad: '1',
  costo: '0',
  codigo_impuesto: '',
  por_descuento: '0',
  val_descuento: '0',
  valor: '0',
  unidad_medida: '',
  pre_lista: '0',
  promocion: '0',
  tip_retencion: '',
  tip_retencion_iva_id: '',
  doc_retencion: '',
  por_retencion_fte: '0',
  por_retencion_iva: '0',
  por_impuesto: '0',
  por_impuesto_iva: '0',
});

const emptyPayment = () => ({ forma_pago: '', valor: '' });

const rowsFromResponse = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error('El API no devolvió una lista.');
};

const foreignKeyValue = (value) => {
  if (value && typeof value === 'object') return value.codigo || value.id || value.pk || '';
  return value ?? '';
};

const primaryKeyValue = (value) => {
  if (value && typeof value === 'object') return value.id ?? value.pk ?? value.codigo ?? '';
  return value ?? '';
};

const requestErrorMessage = (error) => {
  const data = error.response?.data;
  if (typeof data === 'string') {
    if (/<html[\s>]/i.test(data)) {
      const cleanHtmlText = (value) => value
        .replace(/<[^>]*>/g, ' ')
        .replace(/&quot;/g, '"')
        .replace(/&#x27;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim();
      const title = data.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
      const exception = data.match(/<pre[^>]*class=["']exception_value["'][^>]*>([\s\S]*?)<\/pre>/i)?.[1];
      const details = [title, exception].filter(Boolean).map(cleanHtmlText);
      if (details.length) return details.join(': ');
      return `El servidor devolvió una página HTML${error.response?.status ? ` (HTTP ${error.response.status})` : ''}.`;
    }
    return data;
  }
  if (data && typeof data === 'object') {
    return Object.entries(data)
      .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
      .join(' ');
  }
  return error.message || 'Error desconocido.';
};

const amount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const roundMoney = (value) => Math.round((amount(value) + Number.EPSILON) * 100) / 100;

const booleanValue = (value) => value === true || value === 1 ||
  ['1', 'true', 'si', 'sí', 'yes'].includes(String(value ?? '').trim().toLowerCase());

const xmlChildren = (node, name) =>
  Array.from(node?.children ?? []).filter((child) => child.localName === name);

const xmlChild = (node, name) => xmlChildren(node, name)[0] ?? null;

const xmlValue = (node, name) => xmlChild(node, name)?.textContent?.trim() ?? '';

const parseXmlDocument = (text) => {
  const document = new DOMParser().parseFromString(text, 'application/xml');
  if (document.getElementsByTagName('parsererror').length) {
    throw new Error('El archivo no contiene XML válido.');
  }
  return document;
};

const xmlNumber = (value, label, optional = false) => {
  const normalized = String(value ?? '').trim();
  if (!normalized && optional) return 0;
  const parsed = Number(normalized);
  if (!normalized || !Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`El XML contiene un valor inválido para ${label}.`);
  }
  return parsed;
};

const sriDateToInput = (value) => {
  const match = String(value ?? '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) throw new Error('La fecha de emisión del XML no tiene formato DD/MM/AAAA.');
  const [, day, month, year] = match;
  const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    parsed.getUTCFullYear() !== Number(year)
    || parsed.getUTCMonth() + 1 !== Number(month)
    || parsed.getUTCDate() !== Number(day)
  ) {
    throw new Error('La fecha de emisión del XML no es válida.');
  }
  return `${year}-${month}-${day}`;
};

const parsePurchaseXml = (text) => {
  let document = parseXmlDocument(text);
  let authorizationNumber = '';
  if (document.documentElement.localName === 'autorizacion') {
    const authorizationStatus = xmlValue(document.documentElement, 'estado').toUpperCase();
    if (authorizationStatus !== 'AUTORIZADO') {
      throw new Error(`El comprobante no está autorizado por el SRI (estado: ${authorizationStatus || 'no indicado'}).`);
    }
    authorizationNumber = xmlValue(document.documentElement, 'numeroAutorizacion');
    const invoiceXml = xmlValue(document.documentElement, 'comprobante');
    if (!invoiceXml) throw new Error('El XML de autorización no contiene el comprobante.');
    document = parseXmlDocument(invoiceXml);
  }

  const root = document.documentElement;
  if (root.localName !== 'factura') {
    throw new Error('El XML debe corresponder a una factura electrónica del SRI.');
  }

  const taxInfo = xmlChild(root, 'infoTributaria');
  const invoiceInfo = xmlChild(root, 'infoFactura');
  if (!taxInfo || !invoiceInfo) {
    throw new Error('El XML no contiene los datos tributarios y de factura requeridos.');
  }

  const series = [
    xmlValue(taxInfo, 'estab'),
    xmlValue(taxInfo, 'ptoEmi'),
    xmlValue(taxInfo, 'secuencial'),
  ];
  if (!/^\d{1,3}$/.test(series[0]) || !/^\d{1,3}$/.test(series[1]) ||
    !/^\d{1,9}$/.test(series[2])) {
    throw new Error('El XML no contiene establecimiento, punto de emisión y secuencial válidos.');
  }
  series[0] = series[0].padStart(3, '0');
  series[1] = series[1].padStart(3, '0');
  series[2] = series[2].padStart(9, '0');

  const detailsNode = xmlChild(root, 'detalles');
  const detailNodes = xmlChildren(detailsNode, 'detalle');
  if (!detailNodes.length) throw new Error('La factura XML no contiene líneas de detalle.');

  const details = detailNodes.map((detailNode, index) => {
    const quantity = xmlNumber(xmlValue(detailNode, 'cantidad'), `cantidad de la línea ${index + 1}`);
    const unitPrice = xmlNumber(xmlValue(detailNode, 'precioUnitario'), `precio de la línea ${index + 1}`);
    if (quantity <= 0) throw new Error(`La cantidad de la línea ${index + 1} debe ser mayor a cero.`);
    const discount = xmlNumber(xmlValue(detailNode, 'descuento'), `descuento de la línea ${index + 1}`, true);
    const taxes = xmlChildren(xmlChild(detailNode, 'impuestos'), 'impuesto');
    let vatRate = 0;
    let otherTaxRate = 0;
    const vatTaxes = [];
    taxes.forEach((tax) => {
      const base = xmlNumber(xmlValue(tax, 'baseImponible'), `base imponible de la línea ${index + 1}`, true);
      const taxAmount = xmlNumber(xmlValue(tax, 'valor'), `impuesto de la línea ${index + 1}`, true);
      const rateText = xmlValue(tax, 'tarifa');
      const rate = rateText
        ? xmlNumber(rateText, `tarifa de la línea ${index + 1}`)
        : (base > 0 ? taxAmount / base * 100 : 0);
      if (xmlValue(tax, 'codigo') === '2') {
        vatRate += rate;
        vatTaxes.push({ code: xmlValue(tax, 'codigoPorcentaje'), rate });
      } else otherTaxRate += rate;
    });

    return {
      productCode: xmlValue(detailNode, 'codigoPrincipal'),
      alternateCode: xmlValue(detailNode, 'codigoAuxiliar'),
      description: xmlValue(detailNode, 'descripcion'),
      quantity,
      unitPrice,
      discount,
      vatRate,
      vatTaxes,
      otherTaxRate,
    };
  });

  const paymentNodes = xmlChildren(xmlChild(invoiceInfo, 'pagos'), 'pago');
  const payments = paymentNodes.map((paymentNode, index) => ({
    sriCode: xmlValue(paymentNode, 'formaPago'),
    value: xmlNumber(xmlValue(paymentNode, 'total'), `forma de pago ${index + 1}`),
  }));
  const observation = xmlChildren(xmlChild(root, 'infoAdicional'), 'campoAdicional')
    .find((field) => field.getAttribute('nombre')?.toLowerCase() === 'observaciones')
    ?.textContent?.trim() ?? '';

  return {
    supplierRuc: xmlValue(taxInfo, 'ruc'),
    accessKey: authorizationNumber || xmlValue(taxInfo, 'claveAcceso'),
    supplierName: xmlValue(taxInfo, 'razonSocial'),
    supplierAddress: xmlValue(taxInfo, 'dirMatriz'),
    documentType: xmlValue(taxInfo, 'codDoc'),
    date: sriDateToInput(xmlValue(invoiceInfo, 'fechaEmision')),
    series,
    observation,
    details,
    payments,
  };
};

const currency = (value) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(amount(value));

const productId = (product) => product.id ?? product.ID ?? '';
const productCode = (product) => product.codigo ?? product.i301_codigo ?? productId(product);
const productName = (product) => product.nombre ?? product.Nombre ?? product.i301_nombre ?? '';
const productPrice = (product) => product.pre_lista ?? product.Precio ?? product.i301_pre_lista ?? '';
const recordId = (record) => record.id ?? record.ID ?? record.codigo ?? record.cuenta ?? '';
const recordName = (record) =>
  record.nombre ?? record.nombre_unidad ?? record.nombre_cuenta ??
  record.descripcion ?? record.unidad ?? record.unidad_medida ?? '';
const paymentMethodId = (method) => method?.id ?? method?.codigo ?? '';
const retentionCode = (retention) => retention.codigo ?? retention.id ?? '';
const retentionName = (retention) => {
  const value = retention.nombre ?? retention.descripcion ?? retention.tipo_retencion ?? '';
  return Array.isArray(value) ? value.join(' ') : String(value);
};
const normalizedRetentionType = (retention) =>
  String(retention.tipoimpuesto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
const isVatRetention = (retention) => normalizedRetentionType(retention) === 'IVA';
const isIncomeTaxRetention = (retention) => normalizedRetentionType(retention) === 'FTE';
const retentionOptionLabel = (retention) => [
  retentionCode(retention),
  retentionName(retention),
  `Año ${retention.anio}`,
  `ATS ${retention.codigo_ats}`,
  `${retention.porcentaje ?? 0}%`,
].filter((value) => value && !String(value).endsWith('undefined')).join(' · ');
const taxCodeId = (taxCode) => taxCode.id ?? '';
const taxCodeRate = (taxCode) => amount(taxCode.por_impuesto);
const taxCodeLabel = (taxCode) =>
  taxCode.nombre_impuesto || `${taxCodeRate(taxCode)}% IVA`;
const detailTaxCodeValue = (detail, taxCodes) => {
  const selectedCode = taxCodes.find(
    (taxCode) => String(taxCodeId(taxCode)) === String(detail.codigo_impuesto)
  );
  if (selectedCode) return selectedCode.id;
  if (!detail.id) return '';
  return taxCodes.find(
    (taxCode) => taxCodeRate(taxCode) === amount(detail.por_impuesto_iva)
  )?.id || '';
};
const availableTaxCodes = (taxCodes, date) => taxCodes.filter((taxCode) => {
  const selectedDate = String(date || '').slice(0, 10);
  const start = String(taxCode.desde || '').slice(0, 10);
  const end = String(taxCode.hasta || '').slice(0, 10);
  return (!start || !selectedDate || start <= selectedDate) &&
    (!end || !selectedDate || selectedDate <= end);
});
const statusLabel = (value, fallback) => {
  const status = String(value || '').trim().toLowerCase();
  if (status === 'grabado') return 'Grabado';
  if (status === 'borrador') return 'Borrador';
  if (status === 'pendiente' || status === 'pendiente de envio') return 'Pendiente de envío';
  if (status.includes('autoriz')) return 'Autorizada por SRI';
  if (status.includes('enviad')) return 'Enviada al SRI';
  return value || fallback;
};

const summarizeDetails = (details) => details.reduce((summary, detail) => {
  const lineTotal = amount(detail.valor) || amount(detail.cantidad) * amount(detail.costo);
  const discount = amount(detail.val_descuento) ||
    (lineTotal * amount(detail.por_descuento)) / 100;
  const taxableBase = Math.max(0, lineTotal - discount);
  const ivaRate = amount(detail.por_impuesto_iva);
  const iva = taxableBase * ivaRate / 100;
  const otherTax = taxableBase * amount(detail.por_impuesto) / 100;

  summary.subtotal += lineTotal;
  summary.discount += discount;
  summary.zeroBase += ivaRate === 0 ? taxableBase : 0;
  summary.taxedBase += ivaRate > 0 ? taxableBase : 0;
  summary.iva += iva;
  summary.otherTax += otherTax;
  summary.retentionFte += taxableBase * amount(detail.por_retencion_fte) / 100;
  summary.retentionIva += iva * amount(detail.por_retencion_iva) / 100;
  return summary;
}, {
  subtotal: 0,
  discount: 0,
  zeroBase: 0,
  taxedBase: 0,
  iva: 0,
  otherTax: 0,
  retentionFte: 0,
  retentionIva: 0,
});

const toDetailForm = (detail) => ({
  ...emptyDetail(),
  ...detail,
  producto: primaryKeyValue(detail.producto),
  unidad_medida: primaryKeyValue(detail.unidad_medida),
  tip_retencion: foreignKeyValue(detail.tip_retencion ?? detail.tip_retencion_id),
  tip_retencion_iva_id: foreignKeyValue(detail.tip_retencion_iva_id ?? detail.tip_retencion_iva_id_id),
  doc_retencion: foreignKeyValue(detail.doc_retencion) || 'CR',
});

const toPaymentForm = (payment) => ({
  ...emptyPayment(),
  ...payment,
  forma_pago: foreignKeyValue(payment.forma_pago),
  valor: String(payment.valor ?? ''),
});

const toInvoiceForm = (record) => {
  const number = String(record.numero_documento ?? record.numero ?? '');
  const series = number.match(/^(\d{3})-(\d{3})-(\d{9})$/);
  const sequence = series ? series[3] : number;
  return {
    ...emptyInvoice(),
    ...record,
    fecha_emision: String(record.fecha_compra ?? record.fecha_emision ?? '').slice(0, 10),
    fecha_registro: String(record.fecha_registro ?? '').slice(0, 10),
    documentos: foreignKeyValue(record.documentos ?? record.documentos_id),
    numero: sequence ? String(Number(sequence)) : '',
    numero_secuencial: sequence,
    codigo_establecimiento: series?.[1] ?? record.codigo_establecimiento ?? '001',
    punto_emision: series?.[2] ?? record.punto_emision ?? '001',
    proveedor: foreignKeyValue(record.proveedor),
    observacion: record.observaciones ?? record.observacion ?? '',
    estado_compra: record.estado_compra ?? 'borrador',
    estado_retencion: record.estado_retencion ?? '',
    comprobante_electronico: record.comprobante_electronico ?? '',
    usuario: record.usuario ?? 'ADMS',
    cod_sustento: record.cod_sustento ?? '',
    anulado: booleanValue(record.anulado),
  };
};

const headerPayload = ({
  invoice,
  invoiceSeries,
  summary,
  total,
  paymentsTotal,
  netPayable,
  authorizationNumber,
  purchaseStatus,
}) => ({
  comprobante_electronico: invoice.comprobante_electronico || '',
  fecha_compra: invoice.fecha_emision,
  usuario: invoice.usuario || 'ADMS',
  total_compra: roundMoney(total),
  observaciones: invoice.observacion,
  numero_documento: invoiceSeries,
  autorizacion: authorizationNumber || invoice.autorizacion || '',
  documentos: invoice.documentos,
  fecha_registro: invoice.fecha_registro,
  subtotal: roundMoney(summary.subtotal),
  subtotal_cer: roundMoney(summary.zeroBase),
  subtotal_imp: roundMoney(summary.taxedBase),
  descuentos: roundMoney(summary.discount),
  iva: roundMoney(summary.iva),
  val_impuesto_iva: roundMoney(summary.iva),
  retencion_fuente: roundMoney(summary.retentionFte),
  retencion_iva: roundMoney(summary.retentionIva),
  pagos_registrados: roundMoney(paymentsTotal),
  neto_luego_retenciones: roundMoney(netPayable),
  saldo_por_pagar: roundMoney(Math.max(0, netPayable - paymentsTotal)),
  estado_compra: purchaseStatus,
  estado_retencion: invoice.estado_retencion || 'pendiente',
  cod_sustento: invoice.cod_sustento,
  anulado: invoice.anulado,
  proveedor: invoice.proveedor,
});

const retentionDetailGroups = (details, retentions) => {
  const grouped = new Map();
  const add = (reference, base, rate) => {
    if (!reference || rate <= 0) return;
    const retention = retentions.find((item) => String(retentionCode(item)) === String(reference));
    const code = String(retentionCode(retention) || reference);
    const key = `${code}|${rate}`;
    const row = grouped.get(key) || {
      tipo_retencion_id: code,
      base_imponible: 0,
      porcentaje: rate,
      valor_retenido: 0,
    };

    row.base_imponible += base;
    row.valor_retenido += base * rate / 100;
    grouped.set(key, row);
  };

  details.forEach((detail) => {
    const lineTotal = amount(detail.valor) || amount(detail.cantidad) * amount(detail.costo);
    const discount = amount(detail.val_descuento) ||
      lineTotal * amount(detail.por_descuento) / 100;
    const base = Math.max(0, lineTotal - discount);
    const vatBase = base * amount(detail.por_impuesto_iva) / 100;
    const fte = retentions.find((item) => String(retentionCode(item)) === String(detail.tip_retencion));
    const vat = retentions.find((item) => String(retentionCode(item)) === String(detail.tip_retencion_iva_id));
    add(detail.tip_retencion, base, amount(fte?.porcentaje ?? detail.por_retencion_fte));
    add(detail.tip_retencion_iva_id, vatBase, amount(vat?.porcentaje ?? detail.por_retencion_iva));
  });
  return [...grouped.values()].map((row) => ({
    ...row,
    base_imponible: roundMoney(row.base_imponible),
    porcentaje: roundMoney(row.porcentaje),
    valor_retenido: roundMoney(row.valor_retenido),
  }));
};

const detailPayload = (detail, invoiceId) => ({
  factura: invoiceId,
  producto: detail.producto,
  bodega: detail.bodega || 'BP',
  cantidad: Number(detail.cantidad || 0),
  costo: Number(detail.costo || 0),
  codigo_impuesto: detail.codigo_impuesto || null,
  por_descuento: Number(detail.por_descuento || 0),
  val_descuento: Number(detail.val_descuento || 0),
  valor: Number(detail.valor || 0),
  unidad_medida: detail.unidad_medida,
  pre_lista: Number(detail.pre_lista || 0),
  promocion: Number(detail.promocion || 0),
  tip_retencion: detail.tip_retencion || null,
  tip_retencion_iva_id: detail.tip_retencion_iva_id || null,
  doc_retencion: detail.doc_retencion && detail.doc_retencion !== 'CR'
    ? detail.doc_retencion
    : null,
  por_retencion_fte: Number(detail.por_retencion_fte || 0),
  por_retencion_iva: Number(detail.por_retencion_iva || 0),
  por_impuesto: Number(detail.por_impuesto || 0),
  por_impuesto_iva: Number(detail.por_impuesto_iva || 0),
});

const textFields = [
  { name: 'numero_secuencial', label: 'Secuencial', required: true, maxLength: 9 },
  { name: 'punto_emision', label: 'Punto de emisión', required: true, maxLength: 3 },
  { name: 'codigo_establecimiento', label: 'Establecimiento', required: true, maxLength: 3 },
];

const FacturaCompraForm = ({ editing = false }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(emptyInvoice);
  const [providers, setProviders] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [products, setProducts] = useState([]);
  const [units, setUnits] = useState([]);
  const [retentions, setRetentions] = useState([]);
  const [sustentos, setSustentos] = useState([]);
  const [taxCodes, setTaxCodes] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [details, setDetails] = useState([]);
  const [payments, setPayments] = useState([]);
  const [retentionVoucher, setRetentionVoucher] = useState(emptyRetentionVoucher);
  const [retentionDetailRecords, setRetentionDetailRecords] = useState([]);
  const [removedDetailIds, setRemovedDetailIds] = useState([]);
  const [removedPaymentIds, setRemovedPaymentIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [providerCatalogLoaded, setProviderCatalogLoaded] = useState(false);
  const [error, setError] = useState('');
  const [retentionError, setRetentionError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');
  const [createdInvoiceId, setCreatedInvoiceId] = useState('');
  const [xmlImportNotice, setXmlImportNotice] = useState('');
  const [authorizationNumber, setAuthorizationNumber] = useState('');
  const [activeTab, setActiveTab] = useState('products');
  const incomeTaxRetentions = retentions.filter(isIncomeTaxRetention);
  const vatRetentions = retentions.filter(isVatRetention);
  const availableTaxes = availableTaxCodes(taxCodes, invoice.fecha_emision);
  const detailCount = details.length;

  useEffect(() => {
    if (!retentions.length) return;
    const incomeTaxCodes = retentions.filter(isIncomeTaxRetention);
    const vatRetentionCodes = retentions.filter(isVatRetention);
    setDetails((current) => current.map((detail) => {
      const incomeTaxCode = incomeTaxCodes.find((retention) =>
          String(retentionCode(retention)) === String(detail.tip_retencion)
      );
      const vatRetentionCode = vatRetentionCodes.find((retention) =>
          String(retentionCode(retention)) === String(detail.tip_retencion_iva_id)
      );
      return {
        ...detail,
        por_retencion_fte: incomeTaxCode
          ? String(incomeTaxCode.porcentaje ?? 0)
          : detail.por_retencion_fte,
        por_retencion_iva: vatRetentionCode
          ? String(vatRetentionCode.porcentaje ?? 0)
          : detail.por_retencion_iva,
      };
    }));
  }, [retentions, detailCount]);

  useEffect(() => {
    let active = true;
    const loadForm = async () => {
      const failures = [];
      const loadList = async (endpoint, label, setRecords, normalize = rowsFromResponse, requireRecords = false) => {
        try {
          const response = await axiosInstance.get(endpoint);
          const records = normalize(response.data);
          if (requireRecords && !records.length) {
            throw new Error('No hay documentos configurados disponibles para seleccionar.');
          }
          if (active) setRecords(records);
          return '';
        } catch (requestError) {
          console.error(`Error al cargar ${label}:`, requestError);
          return `${label}: ${requestErrorMessage(requestError)}`;
        }
      };

      try {
        const listFailures = await Promise.all([
          loadList(API_PATHS.providers, 'proveedores', (records) => {
            setProviders(records);
            setProviderCatalogLoaded(true);
          }),
          loadList(API_PATHS.documents, 'documentos', setDocuments, documentsFromResponse, true),
          loadList(API_PATHS.products, 'productos', setProducts),
          loadList(API_PATHS.units, 'unidades de medida', setUnits),
          loadList(API_PATHS.sustentoCatalog, 'sustentos tributarios ATS', setSustentos),
          loadList(API_PATHS.taxCodes, 'códigos de impuesto', setTaxCodes),
          loadList(API_PATHS.paymentMethods, 'formas de pago', setPaymentMethods),
        ]);
        failures.push(...listFailures.filter(Boolean));

        if (editing) {
          try {
            const [invoiceResponse, detailsResponse, paymentResponse, retentionResponse, retentionDetailResponse] = await Promise.all([
              axiosInstance.get(`${API_PATHS.invoices}${encodeURIComponent(id)}/`),
              axiosInstance.get(API_PATHS.details),
              axiosInstance.get(API_PATHS.payments),
              axiosInstance.get(API_PATHS.retentionVouchers),
              axiosInstance.get(API_PATHS.retentionDetails),
            ]);
            if (active) {
              setInvoice(toInvoiceForm(invoiceResponse.data));
              setAuthorizationNumber(invoiceResponse.data.autorizacion || '');
              const records = rowsFromResponse(detailsResponse.data).filter(
                (detail) => String(foreignKeyValue(detail.factura ?? detail.factura_id)) === String(id)
              );
              setDetails(records.map(toDetailForm));
              const paymentRecords = rowsFromResponse(paymentResponse.data).filter(
                (payment) => String(foreignKeyValue(payment.factura ?? payment.factura_id)) === String(id)
              );
              setPayments(paymentRecords.map(toPaymentForm));
              const vouchers = rowsFromResponse(retentionResponse.data).filter(
                (record) => String(primaryKeyValue(record.compra_id ?? record.compra)) === String(id)
              );
              const selectedVoucher = vouchers[0];
              if (vouchers.length > 1) {
                failures.push('Hay más de un comprobante de retención asociado; se cargó el primero. Revise los datos en backend.');
              }
              if (selectedVoucher) {
                setRetentionVoucher({
                  ...emptyRetentionVoucher(),
                  ...selectedVoucher,
                  documentos_id: foreignKeyValue(selectedVoucher.documentos_id),
                  fecha_emision: String(selectedVoucher.fecha_emision ?? '').slice(0, 10),
                  anulado: booleanValue(selectedVoucher.anulado),
                });
                const voucherDetails = rowsFromResponse(retentionDetailResponse.data).filter(
                  (record) => String(primaryKeyValue(record.retencion_id ?? record.retencion)) === String(selectedVoucher.id)
                );
                setRetentionDetailRecords(voucherDetails);
              }
            }
          } catch (requestError) {
            console.error('Error al cargar factura, detalles o pagos:', requestError);
            failures.push(`factura, detalles o pagos: ${requestErrorMessage(requestError)}`);
          }
        }
      } finally {
        if (active) {
          setError(failures.length
            ? `No se pudieron cargar todos los datos de compra. ${failures.join(' | ')}`
            : '');
          setLoading(false);
        }
      }
    };

    const loadRetentions = async () => {
      try {
        const response = await axiosInstance.get(API_PATHS.retentions);
        const records = rowsFromResponse(response.data);
        if (active) {
          setRetentions(records);
          if (!records.length) {
            setRetentionError('No hay códigos de retención disponibles; verifique el catálogo del backend.');
          } else if (!records.some(isIncomeTaxRetention) && !records.some(isVatRetention)) {
            setRetentionError('La lista respondió, pero no contiene códigos con tipoimpuesto FTE o IVA.');
          }
        }
      } catch (requestError) {
        console.error('Error al cargar tipos de retención:', requestError);
        if (active) {
          const status = requestError.response?.status;
          setRetentionError(`No se pudo cargar ${API_PATHS.retentions}${status ? ` (HTTP ${status})` : ''}.`);
        }
      }
    };

    loadForm();
    loadRetentions();
    return () => {
      active = false;
    };
  }, [editing, id]);

  const importXml = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setError('');
    setXmlImportNotice('');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xml')) {
      setError('Selecciona el XML de la factura electrónica.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('El XML supera el tamaño máximo permitido de 5 MB.');
      return;
    }

    setImporting(true);
    try {
      const parsed = parsePurchaseXml(await file.text());
      const supplierRuc = String(parsed.supplierRuc).replace(/\D/g, '');
      let providerErrorMessage = '';
      let provider = supplierRuc
        ? findXmlProvider(providers, supplierRuc)
        : null;
      if (supplierRuc && !provider && providerCatalogLoaded && parsed.supplierName) {
        try {
          const providerResponse = await axiosInstance.post(API_PATHS.providers, {
            ruc: supplierRuc,
            ruc_emisor: supplierRuc,
            nombre: parsed.supplierName,
            direccion: parsed.supplierAddress || '',
          });
          provider = providerResponse.data;
          if (provider?.codigo == null && provider?.id == null) {
            throw new Error('El API no devolvió el identificador del proveedor creado. Revise el catálogo antes de reintentar.');
          }
          setProviders((current) => [
            provider,
            ...current.filter((item) => String(item.codigo ?? item.id) !== String(provider.codigo ?? provider.id)),
          ]);
        } catch (providerError) {
          console.error('Error al registrar proveedor leído del XML:', providerError);
          provider = null;
          providerErrorMessage = `No se pudo registrar el proveedor RUC ${supplierRuc}. ${requestErrorMessage(providerError)}`;
        }
      } else if (!provider && !providerCatalogLoaded) {
        providerErrorMessage = 'No se puede registrar el proveedor porque no se cargó el catálogo de proveedores.';
      } else if (!provider && (!supplierRuc || !parsed.supplierName)) {
        providerErrorMessage = 'El XML no contiene el RUC y la razón social necesarios para registrar el proveedor.';
      }
      const importedDetails = parsed.details.map((line) => {
        const codes = [line.productCode, line.alternateCode].filter(Boolean).map(String);
        const product = products.find((item) => codes.includes(String(productCode(item))));
        const matchingTax = matchXmlVatTax(line.vatTaxes, availableTaxCodes(taxCodes, parsed.date));
        const unitValue = product
          ? primaryKeyValue(product.unidad_medida ?? product.unidad)
          : '';
        const unit = units.find((item) => String(recordId(item)) === String(unitValue));
        const grossValue = line.quantity * line.unitPrice;
        return {
          ...emptyDetail(),
          importedFromXml: true,
          producto: product ? String(productId(product)) : '',
          unidad_medida: unit ? String(recordId(unit)) : '',
          codigo_impuesto: matchingTax ? String(taxCodeId(matchingTax)) : '',
          cantidad: String(line.quantity),
          costo: String(line.unitPrice),
          pre_lista: String(line.unitPrice),
          val_descuento: String(line.discount),
          por_descuento: grossValue ? String(line.discount * 100 / grossValue) : '0',
          valor: String(grossValue),
          por_impuesto_iva: String(line.vatRate),
          por_impuesto: String(line.otherTaxRate),
          xmlDescription: line.description,
          xmlProductCode: line.productCode || line.alternateCode,
        };
      });
      const importedPayments = parsed.payments.map((payment) => {
        const method = paymentMethods.find((item) =>
          String(item.codigo_sri ?? item.codigo) === String(payment.sriCode)
        );
        return {
          ...emptyPayment(),
          forma_pago: method ? String(paymentMethodId(method)) : '',
          valor: String(payment.value),
          xmlPaymentCode: payment.sriCode,
        };
      });
      const observation = [
        parsed.observation,
        parsed.accessKey ? `Clave SRI ${parsed.accessKey}` : '',
      ].filter(Boolean).join(' · ').slice(0, 150);
      const matchingDocument = documents.find((document) =>
        documentSriType(document) === String(parsed.documentType)
      );
      setAuthorizationNumber(parsed.accessKey);

      setInvoice((current) => ({
        ...current,
        documentos: matchingDocument
          ? String(documentCode(matchingDocument))
          : current.documentos,
        fecha_emision: parsed.date,
        proveedor: provider ? String(provider.codigo ?? provider.id) : '',
        numero: String(Number(parsed.series[2])),
        numero_secuencial: parsed.series[2],
        punto_emision: parsed.series[1],
        codigo_establecimiento: parsed.series[0],
        observacion: observation || current.observacion,
      }));
      setDetails(importedDetails);
      setPayments(importedPayments);
      setActiveTab('products');

      const warnings = [];
      if (!provider) {
        warnings.push('Selecciona el proveedor manualmente antes de guardar.');
      }
      if (!matchingDocument && documents.length === 1) {
        warnings.push('No se pudo asociar automáticamente el tipo SRI; confirma el documento seleccionado.');
      } else if (!matchingDocument) {
        warnings.push('Selecciona el documento de compra configurado que corresponda a este comprobante.');
      }
      const unmatchedProducts = importedDetails.filter((detail) => !detail.producto).length;
      if (unmatchedProducts) {
        warnings.push(`${unmatchedProducts} producto(s) no coincidieron con el catálogo; selecciónalos manualmente.`);
      }
      const missingUnits = importedDetails.filter((detail) => detail.producto && !detail.unidad_medida).length;
      if (missingUnits) {
        warnings.push(`${missingUnits} unidad(es) de medida no se pudieron inferir; selecciónalas manualmente.`);
      }
      const missingTaxes = importedDetails.filter((detail) => !detail.codigo_impuesto).length;
      if (missingTaxes) {
        warnings.push(`${missingTaxes} código(s) de IVA no pudieron asociarse; selecciónalos manualmente.`);
      }
      if (importedDetails.length) {
        warnings.push('Selecciona los códigos de retención de renta e IVA requeridos; el XML de factura no los incluye.');
      }
      const unmatchedPayments = importedPayments.filter((payment) => !payment.forma_pago).length;
      if (unmatchedPayments) {
        warnings.push(`${unmatchedPayments} forma(s) de pago del XML no coinciden con la configuración; selecciónalas manualmente.`);
      }
      setXmlImportNotice(`XML ${file.name} leído. ${warnings.join(' ')}`.trim());
      if (providerErrorMessage) setError(providerErrorMessage);
    } catch (parseError) {
      console.error('Error al importar XML de compra:', parseError);
      setError(`No se pudo leer el XML de compra. ${parseError.message || 'Verifica que sea una factura electrónica válida.'}`);
    } finally {
      setImporting(false);
    }
  };

  const updateInvoice = (event) => {
    const { name, value, checked, type } = event.target;
    setInvoice((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const updateRetentionVoucher = (event) => {
    const { name, value, checked, type } = event.target;
    setRetentionVoucher((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const updateInvoiceSeries = (event) => {
    const [establishment = '', emissionPoint = '', sequence = ''] = event.target.value.split('-');
    const cleanEstablishment = establishment.replace(/\D/g, '').slice(0, 3);
    const cleanEmissionPoint = emissionPoint.replace(/\D/g, '').slice(0, 3);
    const cleanSequence = sequence.replace(/\D/g, '').slice(0, 9);
    setInvoice((current) => ({
      ...current,
      codigo_establecimiento: cleanEstablishment,
      punto_emision: cleanEmissionPoint,
      numero_secuencial: cleanSequence,
      numero: cleanSequence ? String(Number(cleanSequence)) : '',
    }));
  };

  const updateDetail = (index, event) => {
    const { name, value } = event.target;
    setDetails((current) => current.map((detail, rowIndex) => {
      if (rowIndex !== index) return detail;
      const updated = { ...detail, [name]: value };
      if (name === 'producto') {
        if (!detail.importedFromXml) {
          updated.codigo_impuesto = '';
          updated.por_impuesto_iva = '0';
          const product = products.find((item) => String(productId(item)) === String(value));
          if (product) {
            const price = String(productPrice(product));
            updated.pre_lista = price;
            updated.costo = price;
            updated.valor = String(amount(updated.cantidad) * amount(price));
          } else {
            updated.pre_lista = '0';
            updated.costo = '0';
            updated.valor = '0';
            updated.val_descuento = '0';
            updated.por_descuento = '0';
          }
        }
      } else if (name === 'codigo_impuesto') {
        const selectedTax = availableTaxes.find((taxCode) => String(taxCodeId(taxCode)) === String(value));
        updated.por_impuesto_iva = selectedTax ? String(taxCodeRate(selectedTax)) : '0';
      } else if (name === 'tip_retencion' || name === 'tip_retencion_iva_id') {
        const options = name === 'tip_retencion' ? incomeTaxRetentions : vatRetentions;
        const selectedRetention = options.find((retention) => String(retentionCode(retention)) === String(value));
        const percentageField = name === 'tip_retencion'
          ? 'por_retencion_fte'
          : 'por_retencion_iva';
        updated[percentageField] = String(selectedRetention?.porcentaje ?? 0);
      } else if (['cantidad', 'costo', 'por_descuento', 'val_descuento'].includes(name)) {
        const lineTotal = amount(updated.cantidad) * amount(updated.costo);
        if (name === 'val_descuento') {
          updated.por_descuento = lineTotal > 0
              ? String(amount(value) * 100 / lineTotal)
            : '0';
        } else {
          updated.val_descuento = String(lineTotal * amount(updated.por_descuento) / 100);
        }
        updated.valor = String(lineTotal);
      }
      return updated;
    }));
  };

  const addDetail = () => setDetails((current) => [...current, emptyDetail()]);

  const updatePayment = (index, event) => {
    const { name, value } = event.target;
    setPayments((current) => current.map((payment, rowIndex) =>
      rowIndex === index ? { ...payment, [name]: value } : payment
    ));
  };

  const addPayment = () => setPayments((current) => [...current, emptyPayment()]);

  const summary = summarizeDetails(details);
  const invoiceSeries = [
    invoice.codigo_establecimiento,
    invoice.punto_emision,
    invoice.numero_secuencial,
  ].join('-');
  const total = Math.max(0, summary.subtotal - summary.discount) +
    summary.iva + summary.otherTax;
  const netPayable = Math.max(0, total - summary.retentionFte - summary.retentionIva);
  const paymentsTotal = payments.reduce((sum, payment) => sum + amount(payment.valor), 0);
  const hasRetentionSelections = details.some((detail) =>
    detail.tip_retencion || detail.tip_retencion_iva_id
  );

  const saveRetentionRecords = async (invoiceId) => {
    if (!hasRetentionSelections) {
      for (const record of retentionDetailRecords) {
        await axiosInstance.delete(
          `${API_PATHS.retentionDetails}${encodeURIComponent(record.id)}/`
        );
        setRetentionDetailRecords((current) => current.filter((item) => item.id !== record.id));
      }
      setRetentionDetailRecords([]);
      return;
    }
    if (!retentionVoucher.fecha_emision || !retentionVoucher.numero_documento.trim() ||
      !retentionVoucher.autorizacion.trim()) {
      throw new Error('Completa fecha, número y autorización del comprobante de retención.');
    }

    const voucherPayload = {
      compra_id: Number(invoiceId),
      documentos_id: retentionVoucher.documentos_id || null,
      fecha_emision: retentionVoucher.fecha_emision,
      numero_documento: retentionVoucher.numero_documento.trim(),
      autorizacion: retentionVoucher.autorizacion.trim(),
      anulado: Boolean(retentionVoucher.anulado),
    };
    const voucherResponse = retentionVoucher.id
      ? await axiosInstance.patch(
        `${API_PATHS.retentionVouchers}${encodeURIComponent(retentionVoucher.id)}/`,
        voucherPayload
      )
      : await axiosInstance.post(API_PATHS.retentionVouchers, voucherPayload);
    const voucherId = retentionVoucher.id ?? voucherResponse.data?.id;
    if (!voucherId) {
      throw new Error('El API guardó el comprobante de retención sin devolver su id.');
    }
    setRetentionVoucher((current) => ({ ...current, id: voucherId }));

    const desiredDetails = retentionDetailGroups(details, retentions);
    const detailKey = (record) =>
      `${String(foreignKeyValue(record.tipo_retencion_id ?? record.tipo_retencion))}|${amount(record.porcentaje)}`;
    const remaining = new Map(retentionDetailRecords.map((record) => [detailKey(record), record]));
    const savedDetails = [];
    const syncedDetails = new Map(retentionDetailRecords.map((record) => [String(record.id), record]));
    for (const detail of desiredDetails) {
      const key = detailKey(detail);
      const existing = remaining.get(key);
      const payload = { retencion_id: voucherId, ...detail };
      if (existing) {
        await axiosInstance.patch(
          `${API_PATHS.retentionDetails}${encodeURIComponent(existing.id)}/`,
          payload
        );
        const saved = { ...existing, ...payload };
        savedDetails.push(saved);
        syncedDetails.set(String(existing.id), saved);
        remaining.delete(key);
      } else {
        const response = await axiosInstance.post(API_PATHS.retentionDetails, payload);
        if (!response.data?.id) {
          throw new Error('El API guardó un detalle de retención sin devolver su id.');
        }
        const saved = { ...response.data, ...payload };
        savedDetails.push(saved);
        syncedDetails.set(String(response.data.id), saved);
      }
      setRetentionDetailRecords([...syncedDetails.values()]);
    }
    for (const obsolete of remaining.values()) {
      await axiosInstance.delete(`${API_PATHS.retentionDetails}${encodeURIComponent(obsolete.id)}/`);
      syncedDetails.delete(String(obsolete.id));
      setRetentionDetailRecords([...syncedDetails.values()]);
    }
    setRetentionDetailRecords(savedDetails);
  };

  const findPurchaseJournal = async (invoiceId) => {
    const marker = purchaseJournalMarker(invoiceId);
    const journalResponse = await axiosInstance.get(API_PATHS.journalEntries);
    const journal = rowsFromResponse(journalResponse.data).find((record) =>
      String(record.concepto ?? '').includes(marker)
    );
    if (!journal) return null;

    const detailResponse = await axiosInstance.get(API_PATHS.journalDetails);
    const journalDetails = rowsFromResponse(detailResponse.data).filter((record) =>
      String(foreignKeyValue(record.asientos_diario)) === String(journal.id)
    );
    return { journal, details: journalDetails };
  };

  const validatePurchaseJournal = ({
    existing,
    journalData,
    invoiceId,
    documentCode,
    providerName,
  }) => {
    const { journal, details: savedDetails } = existing;
    const expectedConcept = purchaseJournalConcept(invoiceId, invoiceSeries);
    const journalBeneficiary = String(
      journal.nombre_beneficiario ??
      (typeof journal.beneficiario === 'object'
        ? recordName(journal.beneficiario)
        : journal.beneficiario) ??
      ''
    );
    if (
      !journal.id ||
      String(journal.concepto ?? '') !== expectedConcept ||
      String(foreignKeyValue(journal.documento)) !== String(documentCode) ||
      String(journal.fecha_emision ?? '').slice(0, 10) !== invoice.fecha_emision ||
      (journalBeneficiary && journalBeneficiary !== providerName) ||
      Math.abs(amount(journal.total_debe) - journalData.debitTotal) > 0.01 ||
      Math.abs(amount(journal.total_haber) - journalData.creditTotal) > 0.01
    ) {
      throw new Error('Ya existe un asiento distinto para esta compra; revísalo antes de cambiarla.');
    }

    const expectedBySequence = new Map(journalData.lines.map((line, index) => [index + 1, line]));
    const savedBySequence = new Map();
    savedDetails.forEach((detail) => {
      const sequence = Number(detail.secuencia);
      const expected = expectedBySequence.get(sequence);
      if (!expected || savedBySequence.has(sequence)) {
        throw new Error('El asiento de esta compra tiene líneas inesperadas o duplicadas; revísalo manualmente.');
      }
      if (
        String(foreignKeyValue(detail.cuenta)) !== expected.account ||
        Math.abs(amount(detail.valor_debe) - expected.debit) > 0.01 ||
        Math.abs(amount(detail.valor_haber) - expected.credit) > 0.01
      ) {
        throw new Error('El asiento de esta compra no coincide con sus detalles; revísalo manualmente.');
      }
      savedBySequence.set(sequence, detail);
    });
    return savedBySequence;
  };

  const ensurePurchaseJournal = async ({
    invoiceId,
    journalData,
    documentCode,
    providerName,
  }) => {
    const concept = purchaseJournalConcept(invoiceId, invoiceSeries);
    let existing = await findPurchaseJournal(invoiceId);
    let journalId;
    let savedSequences = new Map();

    if (existing) {
      journalId = existing.journal.id;
      savedSequences = validatePurchaseJournal({
        existing,
        journalData,
        invoiceId,
        documentCode,
        providerName,
      });
    } else {
      const numberResponse = await axiosInstance.post(API_PATHS.journalNumber, {
        fecha: invoice.fecha_emision,
        documento: documentCode,
      });
      const journalNumber = numberResponse.data?.siguiente_numero;
      if (journalNumber === undefined || journalNumber === null || String(journalNumber).trim() === '') {
        throw new Error('El API no devolvió el siguiente número del asiento contable.');
      }

      const header = new FormData();
      header.append('concepto', concept);
      header.append('anulado', 'F');
      header.append('bloqueado', 'F');
      header.append('nombre_beneficiario', providerName);
      header.append('beneficiario', providerName);
      header.append('departamento', 'ADM');
      header.append('documento', documentCode);
      header.append('fecha_emision', invoice.fecha_emision);
      header.append('total_debe', journalData.debitTotal.toFixed(2));
      header.append('total_haber', journalData.creditTotal.toFixed(2));
      header.append('numero_comprobante', String(journalNumber));
      header.append('responsable', invoice.usuario || 'ADMS');
      const journalResponse = await axiosInstance.post(API_PATHS.journalEntries, header, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      journalId = journalResponse.data?.id;
      if (!journalId) {
        existing = await findPurchaseJournal(invoiceId);
        if (!existing) throw new Error('El API creó el asiento sin devolver su id; revísalo antes de reintentar.');
        journalId = existing.journal.id;
        savedSequences = validatePurchaseJournal({
          existing,
          journalData,
          invoiceId,
          documentCode,
          providerName,
        });
      }
    }

    for (const [index, line] of journalData.lines.entries()) {
      const sequence = index + 1;
      if (savedSequences.has(sequence)) continue;
      await axiosInstance.post(API_PATHS.journalDetails, {
        asientos_diario: journalId,
        cuenta: line.account,
        valor_debe: line.debit.toFixed(2),
        valor_haber: line.credit.toFixed(2),
        secuencia: sequence,
        num_referencia: 0,
      });
      savedSequences.set(sequence, true);
    }
  };

  const saveInvoice = async (event) => {
    event.preventDefault();
    const invalidSeries = !/^\d{3}-\d{3}-\d{9}$/.test(invoiceSeries);
    const missingDocument = !invoice.documentos;
    const missingSustento = !invoice.cod_sustento;
    const missingHeaderFields = !invoice.documentos || !invoice.proveedor || !invoice.fecha_emision || !invoice.numero ||
      missingSustento ||
      !invoice.fecha_registro || invalidSeries ||
      textFields.some((field) => field.required && !String(invoice[field.name] || '').trim());
    const missingDetailFields = !details.length || details.some((detail) =>
      !detail.producto || !detail.unidad_medida || !detailTaxCodeValue(detail, availableTaxes) ||
      amount(detail.cantidad) <= 0
    );
    const invalidPayments = payments.some((payment) =>
      !payment.forma_pago || !String(payment.valor).trim() || amount(payment.valor) <= 0
    );
    const missingRetentionVoucher = hasRetentionSelections && (
      !retentionVoucher.fecha_emision
      || !retentionVoucher.numero_documento.trim()
      || !retentionVoucher.autorizacion.trim()
    );
    if (missingHeaderFields || missingDetailFields || invalidPayments || missingRetentionVoucher) {
      if (missingRetentionVoucher) {
        setActiveTab('retentions');
      } else if (missingDetailFields) {
        setActiveTab('products');
      } else if (invalidPayments) {
        setActiveTab('payments');
      }
      setError(missingHeaderFields
        ? missingDocument
          ? 'Selecciona el documento de compra.'
          : missingSustento
            ? 'Selecciona el sustento tributario ATS.'
          : invalidSeries
            ? 'El número de documento debe tener el formato 001-001-000000001.'
            : 'Completa los datos obligatorios del comprobante y los datos fiscales.'
        : missingDetailFields
          ? 'Completa producto, unidad, código de impuesto y cantidad para cada detalle.'
          : invalidPayments
            ? 'Completa la forma de pago y un valor mayor a cero, o elimina la línea incompleta.'
            : 'Completa fecha, número y autorización del comprobante de retención.');
      return;
    }
    setSaving(true);
    setError('');
    setSaveNotice('');
    let invoiceId = editing ? id : createdInvoiceId;
    let savedDetailCount = 0;
    let savedPaymentCount = 0;
    let purchaseWritesStarted = false;
    let accountingStarted = false;
    try {
      const selectedDocument = documents.find(
        (document) => String(documentCode(document)) === String(invoice.documentos)
      );
      const accountingDocumentCode = String(selectedDocument?.documento_con ?? '').trim();
      if (!accountingDocumentCode) {
        throw new Error('El documento de compra no tiene configurado su documento contable.');
      }
      const selectedProvider = providers.find(
        (provider) => String(provider.codigo ?? provider.id) === String(invoice.proveedor)
      );
      const providerName = String(selectedProvider?.nombre ?? selectedProvider?.razon_social ?? invoice.proveedor);
      const journalData = invoice.anulado ? null : buildPurchaseAccountingLines({
        details,
        products,
        taxCodes,
        retentions,
        payments,
        paymentMethods,
        total,
      });

      if (invoiceId) {
        const existingJournal = await findPurchaseJournal(invoiceId);
        if (existingJournal) {
          if (invoice.anulado) {
            throw new Error('Esta compra ya tiene asiento; anúlalo o reviértelo en Diario contable antes de anular la compra.');
          }
          validatePurchaseJournal({
            existing: existingJournal,
            journalData,
            invoiceId,
            documentCode: accountingDocumentCode,
            providerName,
          });
        }
      }

      const payload = headerPayload({
        invoice,
        invoiceSeries,
        summary,
        total,
        paymentsTotal,
        netPayable,
        authorizationNumber,
        purchaseStatus: 'borrador',
      });
      purchaseWritesStarted = true;
      if (editing || invoiceId) {
        await axiosInstance.patch(`${API_PATHS.invoices}${encodeURIComponent(invoiceId)}/`, payload);
      } else {
        const response = await axiosInstance.post(API_PATHS.invoices, payload);
        invoiceId = response.data?.id;
        if (!invoiceId) {
          throw new Error('El API guardó la cabecera sin devolver su id; no es posible guardar los detalles.');
        }
        setCreatedInvoiceId(invoiceId);
      }

      for (const detailId of removedDetailIds) {
        await axiosInstance.delete(`/compras/Detalle_compra_list/${encodeURIComponent(detailId)}/`);
        setRemovedDetailIds((current) => current.filter((value) => value !== detailId));
      }

      for (const [index, detail] of details.entries()) {
        const detailData = detailPayload(detail, invoiceId);
        if (detail.id) {
          await axiosInstance.patch(`/compras/Detalle_compra_list/${encodeURIComponent(detail.id)}/`, detailData);
        } else {
          const response = await axiosInstance.post('/compras/Detalle_compra_list/', detailData);
          if (response.data?.id) {
            setDetails((current) => current.map((item, rowIndex) =>
              rowIndex === index ? { ...item, id: response.data.id } : item
            ));
          }
        }
        savedDetailCount += 1;
      }

      for (const paymentId of removedPaymentIds) {
        await axiosInstance.delete(`${API_PATHS.payments}${encodeURIComponent(paymentId)}/`);
        setRemovedPaymentIds((current) => current.filter((value) => value !== paymentId));
      }

      for (const [index, payment] of payments.entries()) {
        const paymentData = {
          factura: invoiceId,
          forma_pago: payment.forma_pago,
          valor: roundMoney(payment.valor),
        };
        if (payment.id) {
          await axiosInstance.put(`${API_PATHS.payments}${encodeURIComponent(payment.id)}/`, paymentData);
        } else {
          const response = await axiosInstance.post(API_PATHS.payments, paymentData);
          if (response.data?.id) {
            setPayments((current) => current.map((item, rowIndex) =>
              rowIndex === index ? { ...item, id: response.data.id } : item
            ));
          }
        }
        savedPaymentCount += 1;
      }
      await saveRetentionRecords(invoiceId);
      if (invoice.anulado) {
        setSaveNotice('La compra está anulada; no se generó asiento contable.');
      } else {
        accountingStarted = true;
        await ensurePurchaseJournal({
          invoiceId,
          journalData,
          documentCode: accountingDocumentCode,
          providerName,
        });
      }
      await axiosInstance.patch(`${API_PATHS.invoices}${encodeURIComponent(invoiceId)}/`, {
        estado_compra: 'grabado',
      });
      navigate('/compras');
    } catch (requestError) {
      console.error('Error al guardar factura de compra:', requestError);
      if (invoiceId && accountingStarted) {
        setSaveNotice(`La compra ${invoiceId} sigue en borrador. El asiento no se completó; pulsa Guardar otra vez para continuar sin duplicar las líneas ya creadas.`);
      } else if (invoiceId && purchaseWritesStarted) {
        setSaveNotice(`La cabecera ${invoiceId} existe; se guardaron ${savedDetailCount} de ${details.length} detalles y ${savedPaymentCount} de ${payments.length} pagos. Revisa antes de volver a guardar.`);
      }
      setError(`No se pudo completar la compra y su asiento contable. ${requestErrorMessage(requestError)}`);
    } finally {
      setSaving(false);
    }
  };

  const removeDetail = (index) => {
    const target = details[index];
    if (target?.id && !window.confirm('¿Eliminar este detalle de la factura al guardar los cambios?')) return;
    if (target?.id) setRemovedDetailIds((current) => [...current, target.id]);
    setDetails((current) => current.filter((_, rowIndex) => rowIndex !== index));
  };

  const removePayment = (index) => {
    const target = payments[index];
    if (target?.id && !window.confirm('¿Eliminar esta forma de pago al guardar los cambios?')) return;
    if (target?.id) setRemovedPaymentIds((current) => [...current, target.id]);
    setPayments((current) => current.filter((_, rowIndex) => rowIndex !== index));
  };

  return (
    <div className="app">
      <div className="container">
        <Header2
          titulo={editing ? 'Editar factura de compra' : 'Nueva factura de compra'}
          opcionesmenu={[{ id: 'purchase-list', path: '/compras', name: 'Volver', icono: '' }]}
          customButtons={[]}
        />
        {error && <div className="error" role="alert">{error}</div>}
        {retentionError && <div className="tax-report-note" role="status">{retentionError}</div>}
        {saveNotice && <div className="tax-report-note" role="status">{saveNotice}</div>}
        {xmlImportNotice && <div className="tax-report-note" role="status">{xmlImportNotice}</div>}
        {loading ? <p>Cargando datos...</p> : (
          <form className="form-container purchase-form" onSubmit={saveInvoice} noValidate>
            <div className="purchase-form-main">
              <section className="tax-report-section purchase-header-section">
                <h2>Datos generales</h2>
                <div className="purchase-document-grid">
                  <div className="form-group purchase-header-half">
                    <label htmlFor="purchase-date">Fecha de emisión *</label>
                    <input id="purchase-date" name="fecha_emision" type="date" value={invoice.fecha_emision} onChange={updateInvoice} required />
                  </div>
                  <div className="form-group purchase-header-half">
                    <label htmlFor="purchase-documents">Documento *</label>
                    <select
                      id="purchase-documents"
                      name="documentos"
                      value={invoice.documentos}
                      onChange={updateInvoice}
                      required
                    >
                      <option value="">Selecciona documento</option>
                      {documents.map((document) => {
                        const value = documentCode(document);
                        return (
                          <option key={value} value={value}>
                            {documentName(document) || value}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="form-group purchase-header-half">
                    <label htmlFor="purchase-series">Número de documento *</label>
                    <div className="purchase-series-control">
                      <input
                        id="purchase-series"
                        className="purchase-series-input"
                        value={invoiceSeries}
                        onChange={updateInvoiceSeries}
                        maxLength="17"
                        placeholder="001-001-000000001"
                        required
                      />
                      {!editing && (
                        <div className="purchase-xml-control">
                          <input
                            id="purchase-xml-file"
                            className="purchase-xml-file-input"
                            type="file"
                            accept=".xml,application/xml,text/xml"
                            disabled={importing || saving}
                            onChange={importXml}
                          />
                          <label className="action-button" htmlFor="purchase-xml-file">
                            {importing ? 'Cargando XML...' : 'Cargar XML'}
                          </label>
                        </div>
                      )}
                    </div>
                    <small>Establecimiento - punto de emisión - secuencial</small>
                  </div>
                  <div className="form-group purchase-header-half">
                    <label htmlFor="purchase-authorization">Autorización</label>
                    <input id="purchase-authorization" value={authorizationNumber} readOnly placeholder="Se completa al cargar XML" />
                  </div>
                  <div className="form-group purchase-header-half">
                    <label htmlFor="purchase-provider">Persona / proveedor *</label>
                    <select id="purchase-provider" name="proveedor" value={invoice.proveedor} onChange={updateInvoice} required>
                      <option value="">Selecciona proveedor</option>
                      {providers.map((provider) => {
                        const value = provider.codigo ?? provider.id;
                        return (
                          <option key={value} value={value}>
                            {provider.nombre ?? provider.razon_social ?? value} — {provider.ruc || value}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="form-group purchase-header-half">
                    <label htmlFor="purchase-cod-sustento">Sustento tributario ATS *</label>
                    <select
                      id="purchase-cod-sustento"
                      name="cod_sustento"
                      value={invoice.cod_sustento}
                      onChange={updateInvoice}
                      required
                    >
                      <option value="">Selecciona sustento</option>
                      {sustentos.map((sustento) => (
                        <option key={sustento.codigo} value={sustento.codigo}>
                          {sustento.codigo} — {sustento.descripcion}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="form-group purchase-header-half" htmlFor="purchase-anulado">
                    Compra anulada
                    <input
                      id="purchase-anulado"
                      name="anulado"
                      type="checkbox"
                      checked={Boolean(invoice.anulado)}
                      onChange={updateInvoice}
                    />
                  </label>
                  <div className="form-group purchase-header-half">
                    <label htmlFor="purchase-fecha_registro">Fecha de registro *</label>
                    <input id="purchase-fecha_registro" name="fecha_registro" type="date" value={invoice.fecha_registro} onChange={updateInvoice} required />
                  </div>
                  <div className="form-group purchase-header-full">
                    <label htmlFor="purchase-observation">Nota</label>
                    <input
                      id="purchase-observation"
                      name="observacion"
                      value={invoice.observacion}
                      onChange={updateInvoice}
                      maxLength={150}
                      placeholder="Observación de la compra"
                    />
                  </div>
                </div>

                <div className="purchase-status-panel" aria-label="Estados de la compra">
                  <div>
                    <span>Estado de compra</span>
                    <strong>{statusLabel(invoice.estado_compra, 'Borrador')}</strong>
                  </div>
                  <div>
                    <span>Estado de retención SRI</span>
                    <strong>{statusLabel(invoice.estado_retencion, 'Pendiente de envío')}</strong>
                  </div>
                  <small>Al guardar la compra se genera el asiento contable. El estado de retención se consulta del backend; el envío y autorización SRI aún no están integrados.</small>
                </div>
              </section>

              <nav className="purchase-tabs" role="tablist" aria-label="Secciones de la compra">
                {[
                  ['products', `Productos (${details.length})`],
                  ['retentions', `Retenciones${retentionVoucher.id ? ' (registrada)' : ''}`],
                  ['payments', `Formas de pago (${payments.length})`],
                ].map(([tab, label]) => (
                  <button
                    key={tab}
                    id={`purchase-tab-${tab}`}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    aria-controls={`purchase-panel-${tab}`}
                    className={activeTab === tab ? 'active' : ''}
                    onClick={() => setActiveTab(tab)}
                  >
                    {label}
                  </button>
                ))}
              </nav>

              {activeTab === 'products' && (
              <section
                id="purchase-panel-products"
                role="tabpanel"
                aria-labelledby="purchase-tab-products"
                className="tax-report-section purchase-tab-panel"
              >
                <div className="purchase-detail-heading">
                  <h2>Productos</h2>
                  <button type="button" className="action-button" onClick={addDetail}>
                    + Añadir producto
                  </button>
                </div>
                <p className="purchase-empty-lines">La bodega se asignará automáticamente por backend (BP).</p>
                {!details.length && <p className="purchase-empty-lines">No hay líneas agregadas.</p>}
                {details.map((detail, index) => (
                  <fieldset className="purchase-detail-row" key={detail.id || `new-${index}`}>
                    <legend>Producto {index + 1}</legend>
                    <div className="purchase-line-grid">
                      <div className="form-group purchase-product-field">
                        <label htmlFor={`detail-${index}-producto`}>Producto *</label>
                        {detail.xmlDescription && (
                          <small>
                            XML: {detail.xmlDescription}
                            {detail.xmlProductCode ? ` · Código ${detail.xmlProductCode}` : ''}
                          </small>
                        )}
                        <select
                          id={`detail-${index}-producto`}
                          value={detail.producto}
                          onChange={(event) => updateDetail(index, {
                            target: { name: 'producto', value: event.target.value },
                          })}
                          required
                        >
                          <option value="">Selecciona producto</option>
                          {products.map((product) => (
                            <option key={productId(product)} value={productId(product)}>
                              {productCode(product)} — {productName(product)}{product.tipo_producto ? ` · ${product.tipo_producto}` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label htmlFor={`detail-${index}-cantidad`}>Cantidad</label>
                        <input
                          id={`detail-${index}-cantidad`}
                          name="cantidad"
                          type="number"
                          min="0.001"
                          step="0.001"
                          value={detail.cantidad}
                          onChange={(event) => updateDetail(index, event)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor={`detail-${index}-costo`}>Costo unitario</label>
                        <input
                          id={`detail-${index}-costo`}
                          name="costo"
                          type="number"
                          min="0"
                          step="0.01"
                          value={detail.costo}
                          onChange={(event) => updateDetail(index, event)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor={`detail-${index}-unidad`}>Unidad *</label>
                        <select
                          id={`detail-${index}-unidad`}
                          name="unidad_medida"
                          value={detail.unidad_medida}
                          onChange={(event) => updateDetail(index, event)}
                          required
                        >
                          <option value="">Selecciona unidad</option>
                          {units.map((unit) => {
                            const value = recordId(unit);
                            return <option key={value} value={value}>{recordName(unit) || value}</option>;
                          })}
                        </select>
                      </div>
                      <div className="form-group">
                        <label htmlFor={`detail-${index}-codigo-impuesto`}>Impuesto IVA *</label>
                        <select
                          id={`detail-${index}-codigo-impuesto`}
                          name="codigo_impuesto"
                          value={detailTaxCodeValue(detail, availableTaxes)}
                          onChange={(event) => updateDetail(index, event)}
                          required
                        >
                          <option value="">Selecciona código de impuesto</option>
                          {availableTaxes.map((taxCode) => (
                            <option key={taxCodeId(taxCode)} value={taxCodeId(taxCode)}>
                              {taxCodeLabel(taxCode)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label htmlFor={`detail-${index}-retencion-fte`}>Retención fuente</label>
                        <select
                          id={`detail-${index}-retencion-fte`}
                          name="tip_retencion"
                          value={detail.tip_retencion}
                          onChange={(event) => updateDetail(index, event)}
                        >
                          <option value="">Selecciona retención FTE</option>
                          {incomeTaxRetentions.map((retention) => (
                            <option key={`${retentionCode(retention)}-${retention.anio}`} value={retentionCode(retention)}>
                              {retentionOptionLabel(retention)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label htmlFor={`detail-${index}-retencion-iva`}>Retención IVA</label>
                        <select
                          id={`detail-${index}-retencion-iva`}
                          name="tip_retencion_iva_id"
                          value={detail.tip_retencion_iva_id}
                          onChange={(event) => updateDetail(index, event)}
                        >
                          <option value="">Selecciona retención IVA</option>
                          {vatRetentions.map((retention) => (
                            <option key={`${retentionCode(retention)}-${retention.anio}`} value={retentionCode(retention)}>
                              {retentionOptionLabel(retention)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="purchase-line-total">
                        <span>Base de línea</span>
                        <strong>{currency(amount(detail.cantidad) * amount(detail.costo) - amount(detail.val_descuento))}</strong>
                      </div>
                      <button type="button" className="action-button" onClick={() => removeDetail(index)}>
                        Quitar
                      </button>
                    </div>
                  </fieldset>
                ))}
              </section>
              )}

              {activeTab === 'retentions' && (
                <section
                  id="purchase-panel-retentions"
                  role="tabpanel"
                  aria-labelledby="purchase-tab-retentions"
                  className="tax-report-section purchase-tab-panel"
                >
                  <h2>Comprobante de retención</h2>
                  <p>Se guardará un comprobante ligado a esta compra y sus detalles se calcularán con los tipos de retención seleccionados en los productos.</p>
                  <div className="purchase-form-grid">
                    <label className="form-group">
                      Documento del comprobante
                      <select
                        name="documentos_id"
                        value={retentionVoucher.documentos_id}
                        onChange={updateRetentionVoucher}
                      >
                        <option value="">Selecciona documento (opcional)</option>
                        {documents.map((document) => {
                          const value = documentCode(document);
                          return <option key={value} value={value}>{documentName(document) || value}</option>;
                        })}
                      </select>
                    </label>
                    <label className="form-group">
                      Fecha de emisión *
                      <input
                        name="fecha_emision"
                        type="date"
                        value={retentionVoucher.fecha_emision}
                        onChange={updateRetentionVoucher}
                        required={hasRetentionSelections}
                      />
                    </label>
                    <label className="form-group">
                      Número de documento *
                      <input
                        name="numero_documento"
                        value={retentionVoucher.numero_documento}
                        onChange={updateRetentionVoucher}
                        maxLength={20}
                        required={hasRetentionSelections}
                      />
                    </label>
                    <label className="form-group">
                      Autorización *
                      <input
                        name="autorizacion"
                        value={retentionVoucher.autorizacion}
                        onChange={updateRetentionVoucher}
                        maxLength={49}
                        required={hasRetentionSelections}
                      />
                    </label>
                    <label className="form-group purchase-header-half" htmlFor="purchase-retention-void">
                      Comprobante de retención anulado
                      <input
                        id="purchase-retention-void"
                        name="anulado"
                        type="checkbox"
                        checked={Boolean(retentionVoucher.anulado)}
                        onChange={updateRetentionVoucher}
                      />
                    </label>
                  </div>
                  <p className="tax-report-note">
                    {retentionDetailRecords.length
                      ? `${retentionDetailRecords.length} detalle(s) de retención asociados al comprobante.`
                      : 'Los detalles se crearán automáticamente al guardar la compra.'}
                  </p>
                </section>
              )}

              {activeTab === 'payments' && (
              <section
                id="purchase-panel-payments"
                role="tabpanel"
                aria-labelledby="purchase-tab-payments"
                className="tax-report-section purchase-tab-panel"
              >
                <div className="purchase-detail-heading">
                  <h2>Formas de pago</h2>
                  <button type="button" className="action-button" onClick={addPayment}>
                    + Añadir pago
                  </button>
                </div>
                {!payments.length && <p className="purchase-empty-lines">No hay formas de pago agregadas.</p>}
                {payments.map((payment, index) => (
                  <div className="purchase-payment-row" key={payment.id || `payment-${index}`}>
                    <div className="form-group">
                      <label htmlFor={`payment-${index}-method`}>Forma de pago *</label>
                      <select
                        id={`payment-${index}-method`}
                        name="forma_pago"
                        value={payment.forma_pago}
                        onChange={(event) => updatePayment(index, event)}
                      >
                        <option value="">Selecciona forma de pago</option>
                        {paymentMethods.map((method) => (
                          <option key={paymentMethodId(method)} value={paymentMethodId(method)}>
                            {method.nombre} (SRI {method.codigo_sri})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor={`payment-${index}-value`}>Valor *</label>
                      <input
                        id={`payment-${index}-value`}
                        name="valor"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={payment.valor}
                        onChange={(event) => updatePayment(index, event)}
                      />
                    </div>
                    <button type="button" className="action-button" onClick={() => removePayment(index)}>
                      Quitar
                    </button>
                  </div>
                ))}
              </section>
              )}

              <div className="purchase-form-actions">
                <Link className="action-button" to="/compras">Cancelar</Link>
                <button className="action-button button_opcion" type="submit" disabled={saving || importing}>
                  {saving ? 'Guardando factura y detalles...' : 'Guardar factura'}
                </button>
              </div>
              {error && <p className="error">{error}</p>}
            </div>

            <aside className="purchase-summary-card">
              <h2>Resumen de compra</h2>
              <div><span>Subtotal</span><strong>{currency(summary.subtotal)}</strong></div>
              <div><span>Descuentos</span><strong>{currency(summary.discount)}</strong></div>
              <div><span>IVA</span><strong>{currency(summary.iva)}</strong></div>
              <div><span>Retención fuente</span><strong>{currency(summary.retentionFte)}</strong></div>
              <div><span>Retención IVA</span><strong>{currency(summary.retentionIva)}</strong></div>
              <div><span>Pagos registrados</span><strong>{currency(paymentsTotal)}</strong></div>
              <div className="purchase-summary-total"><span>Total factura</span><strong>{currency(total)}</strong></div>
              <div className="purchase-summary-net"><span>Neto luego de retenciones</span><strong>{currency(netPayable)}</strong></div>
              <div><span>Saldo por pagar</span><strong>{currency(Math.max(0, netPayable - paymentsTotal))}</strong></div>
              <p>Las retenciones se configuran en cada detalle de producto.</p>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
};

export default FacturaCompraForm;
