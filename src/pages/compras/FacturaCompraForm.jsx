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

  const updateInvoice = (event) => {
    const { name, value } = event.target;
    setInvoice((current) => ({ ...current, [name]: value }));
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
  const total = Math.max(0, summary.subtotal - summary.discount) +
    summary.iva + summary.otherTax;
  const netPayable = Math.max(0, total - summary.retentionFte - summary.retentionIva);
  const paymentsTotal = payments.reduce((sum, payment) => sum + amount(payment.valor), 0);

  const saveInvoice = async (event) => {
    event.preventDefault();
    const missingHeaderFields = !invoice.proveedor || !invoice.fecha_emision || !invoice.numero ||
      !invoice.fecha_registro ||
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
      if (missingDetailFields) setExpandedDetails(details.map((_, index) => index));
      setError(missingHeaderFields
        ? 'Completa los datos obligatorios del comprobante y los datos fiscales.'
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
        {loading ? <p>Cargando datos...</p> : (
          <form className="form-container purchase-form" onSubmit={saveInvoice} noValidate>
            <div className="purchase-form-main">
              <section className="tax-report-section purchase-header-section">
                <h2>Datos de la compra</h2>
                <div className="purchase-form-grid">
                  <div className="form-group">
                    <label htmlFor="purchase-provider">Proveedor *</label>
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
                  <div className="form-group">
                    <label htmlFor="purchase-date">Fecha</label>
                    <input id="purchase-date" name="fecha_emision" type="date" value={invoice.fecha_emision} onChange={updateInvoice} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="purchase-number">Número de factura *</label>
                    <input id="purchase-number" name="numero" type="number" value={invoice.numero} onChange={updateInvoice} required />
                  </div>
                  <div className="form-group purchase-note-field">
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
                  <summary>Datos fiscales y de pago</summary>
                  <div className="purchase-form-grid">
                    {textFields.map((field) => (
                      <div className="form-group" key={field.name}>
                        <label htmlFor={`purchase-${field.name}`}>{field.label}</label>
                        <input
                          id={`purchase-${field.name}`}
                          name={field.name}
                          value={invoice[field.name]}
                          onChange={updateInvoice}
                          maxLength={field.maxLength}
                        />
                      </div>
                    ))}
                    <div className="form-group">
                      <label htmlFor="purchase-fecha-registro">Fecha de registro</label>
                      <input id="purchase-fecha-registro" name="fecha_registro" type="date" value={invoice.fecha_registro} onChange={updateInvoice} required />
                    </div>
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

              <section className="tax-report-section">
                <div className="purchase-detail-heading">
                  <h2>Agregar línea</h2>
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
                      onToggle={(event) => setExpandedDetails((current) => event.currentTarget.open
                        ? [...new Set([...current, index])]
                        : current.filter((value) => value !== index))}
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

              <section className="tax-report-section">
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
              <p>Las retenciones se registran en cada detalle de compra.</p>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
};

export default FacturaCompraForm;
