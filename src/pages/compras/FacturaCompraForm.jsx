import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

const today = () => new Date().toISOString().slice(0, 10);

const API_PATHS = {
  invoices: '/compras/Factura_compra_list/',
  details: '/compras/Detalle_compra_list/',
  providers: '/compras/Proveedor_list/',
  products: '/productos/Producto_list/',
  units: '/productos/saldos_contable_list/',
  retentions: '/compras/Tipo_retencion_list/',
  paymentMethods: '/contabilidad/formas_pago_list/',
  payments: '/compras/FormaPago_compra_list/',
};

const emptyInvoice = () => ({
  fecha_emision: today(),
  fecha_registro: today(),
  documento: '',
  numero: '',
  proveedor: '',
  numero_secuencial: '',
  punto_emision: '001',
  codigo_establecimiento: '001',
  tipo_comprobante: '01',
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
  anulado: 'F',
  observacion: '',
  validado: 'F',
  borrador: 'F',
});

const emptyDetail = () => ({
  producto: '',
  cantidad: '1',
  costo: '0',
  por_descuento: '0',
  val_descuento: '0',
  valor: '0',
  unidad_medida: '',
  pre_lista: '0',
  promocion: '0',
  tip_retencion: '',
  tip_retencion_iva_id: '',
  doc_retencion: 'CR',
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
  if (series.some((part) => !/^\d{1,9}$/.test(part))) {
    throw new Error('El XML no contiene establecimiento, punto de emisión y secuencial válidos.');
  }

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
    taxes.forEach((tax) => {
      const base = xmlNumber(xmlValue(tax, 'baseImponible'), `base imponible de la línea ${index + 1}`, true);
      const taxAmount = xmlNumber(xmlValue(tax, 'valor'), `impuesto de la línea ${index + 1}`, true);
      const rateText = xmlValue(tax, 'tarifa');
      const rate = rateText
        ? xmlNumber(rateText, `tarifa de la línea ${index + 1}`)
        : (base > 0 ? taxAmount / base * 100 : 0);
      if (xmlValue(tax, 'codigo') === '2') vatRate += rate;
      else otherTaxRate += rate;
    });

    return {
      productCode: xmlValue(detailNode, 'codigoPrincipal'),
      alternateCode: xmlValue(detailNode, 'codigoAuxiliar'),
      description: xmlValue(detailNode, 'descripcion'),
      quantity,
      unitPrice,
      discount,
      vatRate,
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
const retentionCode = (retention) => retention.codigo ?? retention.id ?? '';
const retentionName = (retention) => {
  const value = retention.nombre ?? retention.descripcion ?? retention.tipo_retencion ?? '';
  return Array.isArray(value) ? value.join(' ') : String(value);
};
const normalizedRetentionType = (retention) =>
  String(retention.tipo_retencion ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
const isVatRetention = (retention) => normalizedRetentionType(retention).includes('IVA');
const isIncomeTaxRetention = (retention) => {
  const type = normalizedRetentionType(retention);
  return type.includes('RENTA') || type.includes('FUENTE') || type.includes('FTE') || type === 'IR';
};
const retentionOptionLabel = (retention) => [
  retentionCode(retention),
  retentionName(retention),
  `Año ${retention.anio}`,
  `ATS ${retention.codigo_ats}`,
  `${retention.porcentaje ?? 0}%`,
].filter((value) => value && !String(value).endsWith('undefined')).join(' · ');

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

const numericFields = [
  'numero', 'subtotal', 'subtotal_cer', 'subtotal_imp', 'por_descuento', 'val_descuento',
  'por_impuesto_iva', 'val_impuesto_iva', 'val_impuesto_c', 'total', 'val_contado',
  'val_anticipo', 'val_credito', 'val_cheque', 'val_tarjeta_cre', 'val_tarjeta_deb', 'val_asumido',
];

const headerPayload = (invoice) => Object.fromEntries(
  Object.keys(emptyInvoice()).map((key) => [
    key,
    numericFields.includes(key) ? Number(invoice[key] || 0) : invoice[key],
  ])
);

const detailPayload = (detail, invoiceId) => ({
  factura: invoiceId,
  producto: detail.producto,
  cantidad: Number(detail.cantidad || 0),
  costo: Number(detail.costo || 0),
  por_descuento: Number(detail.por_descuento || 0),
  val_descuento: Number(detail.val_descuento || 0),
  valor: Number(detail.valor || 0),
  unidad_medida: detail.unidad_medida,
  pre_lista: Number(detail.pre_lista || 0),
  promocion: Number(detail.promocion || 0),
  tip_retencion: detail.tip_retencion,
  tip_retencion_iva_id: detail.tip_retencion_iva_id,
  doc_retencion: detail.doc_retencion,
  por_retencion_fte: Number.parseInt(detail.por_retencion_fte || 0, 10),
  por_retencion_iva: Number.parseInt(detail.por_retencion_iva || 0, 10),
  por_impuesto: Number.parseInt(detail.por_impuesto || 0, 10),
  por_impuesto_iva: Number.parseInt(detail.por_impuesto_iva || 0, 10),
});

const textFields = [
  { name: 'numero_secuencial', label: 'Secuencial', required: true, maxLength: 9 },
  { name: 'punto_emision', label: 'Punto de emisión', required: true, maxLength: 3 },
  { name: 'codigo_establecimiento', label: 'Establecimiento', required: true, maxLength: 3 },
  { name: 'documento', label: 'Código de documento', required: true, maxLength: 5 },
  { name: 'tipo_comprobante', label: 'Tipo de comprobante SRI', required: true, maxLength: 2 },
];

const detailFields = [
  { name: 'por_descuento', label: '% descuento', type: 'number', step: '0.01', min: '0', max: '100' },
  { name: 'val_descuento', label: 'Descuento', type: 'number', step: '0.01' },
  { name: 'pre_lista', label: 'Precio de lista', type: 'number', step: '0.01' },
  { name: 'promocion', label: 'Promoción', type: 'number', step: '0.01' },
  { name: 'por_impuesto_iva', label: '% IVA del producto', type: 'number', step: '1', min: '0', max: '100' },
  { name: 'por_impuesto', label: 'Otro impuesto (%)', type: 'number', step: '1', min: '0', max: '100' },
  { name: 'tip_retencion', label: 'Código retención fuente *', required: true },
  { name: 'tip_retencion_iva_id', label: 'Código retención IVA *', required: true },
  { name: 'doc_retencion', label: 'Código documento retención *', required: true },
];

const FacturaCompraForm = ({ editing = false }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(emptyInvoice);
  const [providers, setProviders] = useState([]);
  const [products, setProducts] = useState([]);
  const [units, setUnits] = useState([]);
  const [retentions, setRetentions] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [details, setDetails] = useState([]);
  const [payments, setPayments] = useState([]);
  const [removedDetailIds, setRemovedDetailIds] = useState([]);
  const [removedPaymentIds, setRemovedPaymentIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [retentionError, setRetentionError] = useState('');
  const [fiscalFieldsOpen, setFiscalFieldsOpen] = useState(false);
  const [expandedDetails, setExpandedDetails] = useState([]);
  const [saveNotice, setSaveNotice] = useState('');
  const [createdInvoiceId, setCreatedInvoiceId] = useState('');
  const [xmlImportNotice, setXmlImportNotice] = useState('');
  const [authorizationNumber, setAuthorizationNumber] = useState('');
  const [activeTab, setActiveTab] = useState('products');
  const incomeTaxRetentions = retentions.filter(isIncomeTaxRetention);
  const vatRetentions = retentions.filter(isVatRetention);

  useEffect(() => {
    let active = true;
    const loadForm = async () => {
      const failures = [];
      const loadList = async (endpoint, label, setRecords) => {
        try {
          const response = await axiosInstance.get(endpoint);
          const records = rowsFromResponse(response.data);
          if (active) setRecords(records);
          return '';
        } catch (requestError) {
          console.error(`Error al cargar ${label}:`, requestError);
          return `${label}: ${requestErrorMessage(requestError)}`;
        }
      };

      try {
        const listFailures = await Promise.all([
          loadList(API_PATHS.providers, 'proveedores', setProviders),
          loadList(API_PATHS.products, 'productos', setProducts),
          loadList(API_PATHS.units, 'unidades de medida', setUnits),
          loadList(API_PATHS.paymentMethods, 'formas de pago', setPaymentMethods),
        ]);
        failures.push(...listFailures.filter(Boolean));

        if (editing) {
          try {
            const [invoiceResponse, detailsResponse, paymentResponse] = await Promise.all([
            axiosInstance.get(`${API_PATHS.invoices}${encodeURIComponent(id)}/`),
            axiosInstance.get(API_PATHS.details),
            axiosInstance.get(API_PATHS.payments)
            ]);
            if (active) {
              setInvoice({
                ...emptyInvoice(),
                ...invoiceResponse.data,
                proveedor: foreignKeyValue(invoiceResponse.data.proveedor),
                documento: foreignKeyValue(invoiceResponse.data.documento),
                tipo_comprobante: foreignKeyValue(invoiceResponse.data.tipo_comprobante),
                fecha_emision: String(invoiceResponse.data.fecha_emision || '').slice(0, 10),
                fecha_registro: String(invoiceResponse.data.fecha_registro || '').slice(0, 10),
              });
              const records = rowsFromResponse(detailsResponse.data).filter(
                (detail) => String(foreignKeyValue(detail.factura ?? detail.factura_id)) === String(id)
              );
              setDetails(records.map(toDetailForm));
              const paymentRecords = rowsFromResponse(paymentResponse.data).filter(
                (payment) => String(foreignKeyValue(payment.factura ?? payment.factura_id)) === String(id)
              );
              setPayments(paymentRecords.map(toPaymentForm));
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
            setRetentionError('No hay tipos de retención disponibles; ingrese el código y porcentaje manualmente.');
          } else if (!records.some(isIncomeTaxRetention) && !records.some(isVatRetention)) {
            setRetentionError('La lista respondió, pero sus valores de tipo_retencion no se reconocen como IVA o renta.');
          }
        }
      } catch (requestError) {
        console.error('Error al cargar tipos de retención:', requestError);
        if (active) {
          const status = requestError.response?.status;
          setRetentionError(`No se pudo cargar ${API_PATHS.retentions}${status ? ` (HTTP ${status})` : ''}. Ingrese el código y porcentaje manualmente hasta que el servicio responda.`);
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

    try {
      const parsed = parsePurchaseXml(await file.text());
      const supplierRuc = String(parsed.supplierRuc).replace(/\D/g, '');
      const provider = supplierRuc
        ? providers.find((item) =>
          String(item.ruc ?? item.ruc_emisor ?? '').replace(/\D/g, '') === supplierRuc
        )
        : null;
      const importedDetails = parsed.details.map((line) => {
        const codes = [line.productCode, line.alternateCode].filter(Boolean).map(String);
        const product = products.find((item) => codes.includes(String(productCode(item))));
        const unitValue = product
          ? primaryKeyValue(product.unidad_medida ?? product.unidad)
          : '';
        const unit = units.find((item) => String(recordId(item)) === String(unitValue));
        const grossValue = line.quantity * line.unitPrice;
        return {
          ...emptyDetail(),
          producto: product ? String(productId(product)) : '',
          unidad_medida: unit ? String(recordId(unit)) : '',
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
          forma_pago: method ? String(method.codigo) : '',
          valor: String(payment.value),
          xmlPaymentCode: payment.sriCode,
        };
      });
      const observation = [
        parsed.observation,
        parsed.accessKey ? `Clave SRI ${parsed.accessKey}` : '',
      ].filter(Boolean).join(' · ').slice(0, 150);
      setAuthorizationNumber(parsed.accessKey);

      setInvoice((current) => ({
        ...current,
        fecha_emision: parsed.date,
        proveedor: provider ? String(provider.codigo ?? provider.id) : current.proveedor,
        numero: String(Number(parsed.series[2])),
        numero_secuencial: parsed.series[2],
        punto_emision: parsed.series[1],
        codigo_establecimiento: parsed.series[0],
        tipo_comprobante: parsed.documentType || current.tipo_comprobante,
        observacion: observation || current.observacion,
      }));
      setDetails(importedDetails);
      setPayments(importedPayments);
      setExpandedDetails(importedDetails.map((_, index) => index));
      setFiscalFieldsOpen(!invoice.documento);
      setActiveTab('products');

      const warnings = [];
      if (!provider) {
        warnings.push(`No se encontró un proveedor registrado con RUC ${parsed.supplierRuc} (${parsed.supplierName}); selecciónalo manualmente.`);
      }
      if (!invoice.documento) {
        warnings.push('Ingresa el código interno de documento: el código SRI no lo reemplaza.');
      }
      const unmatchedProducts = importedDetails.filter((detail) => !detail.producto).length;
      if (unmatchedProducts) {
        warnings.push(`${unmatchedProducts} producto(s) no coincidieron con el catálogo; selecciónalos manualmente.`);
      }
      const missingUnits = importedDetails.filter((detail) => detail.producto && !detail.unidad_medida).length;
      if (missingUnits) {
        warnings.push(`${missingUnits} unidad(es) de medida no se pudieron inferir; selecciónalas manualmente.`);
      }
      if (importedDetails.length) {
        warnings.push('Selecciona los códigos de retención de renta e IVA requeridos; el XML de factura no los incluye.');
      }
      const unmatchedPayments = importedPayments.filter((payment) => !payment.forma_pago).length;
      if (unmatchedPayments) {
        warnings.push(`${unmatchedPayments} forma(s) de pago del XML no coinciden con la configuración; selecciónalas manualmente.`);
      }
      setXmlImportNotice(`XML ${file.name} leído. ${warnings.join(' ')}`.trim());
    } catch (parseError) {
      console.error('Error al importar XML de compra:', parseError);
      setError(`No se pudo leer el XML de compra. ${parseError.message || 'Verifica que sea una factura electrónica válida.'}`);
    }
  };

  const updateInvoice = (event) => {
    const { name, value } = event.target;
    setInvoice((current) => ({ ...current, [name]: value }));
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
      } else if (name === 'tip_retencion' || name === 'tip_retencion_iva_id') {
        const options = name === 'tip_retencion' ? incomeTaxRetentions : vatRetentions;
        const selectedRetention = options.find((retention) => String(retentionCode(retention)) === String(value));
        if (selectedRetention) {
          const percentageField = name === 'tip_retencion'
            ? 'por_retencion_fte'
            : 'por_retencion_iva';
          updated[percentageField] = String(selectedRetention.porcentaje ?? 0);
        }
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

  const saveInvoice = async (event) => {
    event.preventDefault();
    const invalidSeries = !/^\d{3}-\d{3}-\d{9}$/.test(invoiceSeries);
    const missingHeaderFields = !invoice.proveedor || !invoice.fecha_emision || !invoice.numero ||
      !invoice.fecha_registro || invalidSeries ||
      textFields.some((field) => field.required && !String(invoice[field.name] || '').trim());
    const missingDetailFields = !details.length || details.some((detail) =>
      !detail.producto || !detail.unidad_medida ||
      !detail.tip_retencion || !detail.tip_retencion_iva_id || !detail.doc_retencion ||
      amount(detail.cantidad) <= 0 ||
      amount(detail.por_descuento) < 0 || amount(detail.por_descuento) > 100 ||
      ['por_retencion_fte', 'por_retencion_iva', 'por_impuesto_iva', 'por_impuesto'].some((field) =>
        !Number.isInteger(amount(detail[field])) || amount(detail[field]) < 0 || amount(detail[field]) > 100
      )
    );
    const invalidPayments = payments.some((payment) =>
      !payment.forma_pago || !String(payment.valor).trim() || amount(payment.valor) <= 0
    );
    if (missingHeaderFields || missingDetailFields || invalidPayments) {
      if (missingHeaderFields) setFiscalFieldsOpen(true);
      if (missingDetailFields) {
        setExpandedDetails(details.map((_, index) => index));
        setActiveTab('products');
      } else if (invalidPayments) {
        setActiveTab('payments');
      }
      setError(missingHeaderFields
        ? invalidSeries
          ? 'El número de documento debe tener el formato 001-001-000000001.'
          : 'Completa los datos obligatorios del comprobante y los datos fiscales.'
        : missingDetailFields
          ? 'Completa producto, unidad, códigos de retención y porcentajes enteros entre 0 y 100.'
          : 'Completa la forma de pago y un valor mayor a cero, o elimina la línea incompleta.');
      return;
    }
    setSaving(true);
    setError('');
    setSaveNotice('');
    let invoiceId = editing ? id : createdInvoiceId;
    let savedDetailCount = 0;
    let savedPaymentCount = 0;
    try {
      const payload = {
        ...headerPayload(invoice),
        subtotal: summary.subtotal,
        subtotal_cer: summary.zeroBase,
        subtotal_imp: summary.taxedBase,
        val_descuento: summary.discount,
        val_impuesto_iva: summary.iva,
        val_impuesto_c: summary.otherTax,
        total,
      };
      if (editing || invoiceId) {
        await axiosInstance.put(`/compras/Factura_compra_list/${encodeURIComponent(invoiceId)}/`, payload);
      } else {
        const response = await axiosInstance.post('/compras/Factura_compra_list/', payload);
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
          valor: Number(payment.valor),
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
      navigate('/compras');
    } catch (requestError) {
      console.error('Error al guardar factura de compra:', requestError);
      if (invoiceId) {
        setSaveNotice(`La cabecera ${invoiceId} existe; se guardaron ${savedDetailCount} de ${details.length} detalles y ${savedPaymentCount} de ${payments.length} pagos. Revisa antes de volver a guardar.`);
      }
      setError(`No se pudo guardar la factura y sus detalles. ${requestErrorMessage(requestError)}`);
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
                    <label htmlFor="purchase-tipo_comprobante">Tipo comprobante SRI *</label>
                    <input
                      id="purchase-tipo_comprobante"
                      name="tipo_comprobante"
                      value={invoice.tipo_comprobante}
                      onChange={updateInvoice}
                      maxLength="2"
                    />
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
                            onChange={importXml}
                          />
                          <label className="action-button" htmlFor="purchase-xml-file">Cargar XML</label>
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
                    <label htmlFor="purchase-document">Código interno de documento *</label>
                    <input
                      id="purchase-document"
                      name="documento"
                      value={invoice.documento}
                      onChange={updateInvoice}
                      maxLength="5"
                      required
                    />
                  </div>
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

                <details
                  className="purchase-advanced-fields"
                  open={fiscalFieldsOpen}
                  onToggle={(event) => setFiscalFieldsOpen(event.currentTarget.open)}
                >
                  <summary>Valores contables y pagos directos</summary>
                  <div className="purchase-form-grid">
                    {[
                      ['subtotal', 'Subtotal', summary.subtotal],
                      ['subtotal_cer', 'Base 0%', summary.zeroBase],
                      ['subtotal_imp', 'Base gravada', summary.taxedBase],
                      ['val_descuento', 'Valor descuento', summary.discount],
                      ['val_impuesto_iva', 'Valor IVA', summary.iva],
                      ['val_impuesto_c', 'Otros impuestos', summary.otherTax],
                      ['total', 'Total', total],
                    ].map(([name, label, value]) => (
                      <div className="form-group" key={name}>
                        <label htmlFor={`purchase-${name}`}>{label}</label>
                        <input id={`purchase-${name}`} name={name} type="number" step="0.01" value={value} readOnly />
                      </div>
                    ))}
                    <div className="form-group">
                      <label htmlFor="purchase-por_descuento">% descuento general</label>
                      <input id="purchase-por_descuento" name="por_descuento" type="number" step="0.01" value={invoice.por_descuento} onChange={updateInvoice} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="purchase-por_impuesto_iva">% IVA general</label>
                      <input id="purchase-por_impuesto_iva" name="por_impuesto_iva" type="number" step="1" value={invoice.por_impuesto_iva} onChange={updateInvoice} />
                    </div>
                    {[
                      ['val_contado', 'Pagado en efectivo'],
                      ['val_anticipo', 'Anticipo aplicado'],
                      ['val_credito', 'Saldo a crédito'],
                      ['val_cheque', 'Pagado con cheque'],
                      ['val_tarjeta_cre', 'Pagado con tarjeta de crédito'],
                      ['val_tarjeta_deb', 'Pagado con tarjeta de débito'],
                      ['val_asumido', 'Valor asumido'],
                    ].map(([name, label]) => (
                      <div className="form-group" key={name}>
                        <label htmlFor={`purchase-${name}`}>{label}</label>
                        <input id={`purchase-${name}`} name={name} type="number" step="0.01" value={invoice[name]} onChange={updateInvoice} />
                      </div>
                    ))}
                  </div>
                </details>
              </section>

              <nav className="purchase-tabs" role="tablist" aria-label="Secciones de la compra">
                {[
                  ['products', `Productos (${details.length})`],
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
                        <label htmlFor={`detail-${index}-por_retencion_fte`}>% Ret. FTE</label>
                        <input
                          id={`detail-${index}-por_retencion_fte`}
                          name="por_retencion_fte"
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={detail.por_retencion_fte}
                          onChange={(event) => updateDetail(index, event)}
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor={`detail-${index}-por_retencion_iva`}>% Ret. IVA</label>
                        <input
                          id={`detail-${index}-por_retencion_iva`}
                          name="por_retencion_iva"
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={detail.por_retencion_iva}
                          onChange={(event) => updateDetail(index, event)}
                        />
                      </div>
                      <div className="purchase-line-total">
                        <span>Base de línea</span>
                        <strong>{currency(amount(detail.cantidad) * amount(detail.costo) - amount(detail.val_descuento))}</strong>
                      </div>
                      <button type="button" className="action-button" onClick={() => removeDetail(index)}>
                        Quitar
                      </button>
                    </div>
                    <details
                      className="purchase-advanced-fields purchase-line-advanced"
                      open={expandedDetails.includes(index)}
                      onToggle={(event) => {
                        const isOpen = event.currentTarget.open;
                        setExpandedDetails((current) => isOpen
                          ? [...new Set([...current, index])]
                          : current.filter((value) => value !== index));
                      }}
                    >
                      <summary>Descuentos, impuestos y retenciones</summary>
                      <div className="purchase-form-grid">
                        {detailFields.map((field) => (
                          <div className="form-group" key={field.name}>
                            <label htmlFor={`detail-${index}-${field.name}`}>{field.label}</label>
                            {['tip_retencion', 'tip_retencion_iva_id'].includes(field.name) ? (
                              (field.name === 'tip_retencion' ? incomeTaxRetentions : vatRetentions).length ? (
                                <select
                                  id={`detail-${index}-${field.name}`}
                                  name={field.name}
                                  value={detail[field.name] ?? ''}
                                  onChange={(event) => updateDetail(index, event)}
                                >
                                  <option value="">
                                    {field.name === 'tip_retencion'
                                        ? 'Selecciona retención de renta'
                                        : 'Selecciona retención de IVA'}
                                  </option>
                                  {(field.name === 'tip_retencion' ? incomeTaxRetentions : vatRetentions).map((retention) => {
                                    const code = retentionCode(retention);
                                    return (
                                      <option key={`${code}-${retention.anio}`} value={code}>
                                        {retentionOptionLabel(retention)}
                                      </option>
                                    );
                                  })}
                                </select>
                              ) : (
                                <input
                                  id={`detail-${index}-${field.name}`}
                                  name={field.name}
                                  maxLength="3"
                                  placeholder={field.name === 'tip_retencion' ? 'Código renta' : 'Código IVA'}
                                  value={detail[field.name] ?? ''}
                                  onChange={(event) => updateDetail(index, event)}
                                />
                              )
                            ) : (
                              <input
                                id={`detail-${index}-${field.name}`}
                                name={field.name}
                                type={field.type || 'text'}
                                step={field.step}
                                min={field.min}
                                max={field.max}
                                value={detail[field.name] ?? ''}
                                onChange={(event) => updateDetail(index, event)}
                              />
                            )}
                          </div>
                        ))}
                        <div className="form-group">
                          <label htmlFor={`detail-${index}-valor`}>Valor de línea</label>
                          <input id={`detail-${index}-valor`} type="number" step="0.01" value={detail.valor} readOnly />
                        </div>
                      </div>
                    </details>
                  </fieldset>
                ))}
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
                          <option key={method.codigo} value={method.codigo}>
                            {method.codigo} — {method.nombre} (SRI {method.codigo_sri})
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
                <button className="action-button button_opcion" type="submit" disabled={saving}>
                  {saving ? 'Guardando factura y detalles...' : 'Guardar factura'}
                </button>
              </div>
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
