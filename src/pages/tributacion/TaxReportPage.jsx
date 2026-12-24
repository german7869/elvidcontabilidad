import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import { buildAtsXml } from './atsXml';

const API_PATHS = {
  purchases: '/compras/Factura_compra_list/',
  purchaseDetails: '/compras/Detalle_compra_list/',
  sales: '/ventas/factura_venta_list/',
  providers: '/compras/Proveedor_list/',
  companies: '/compras/Empresa_list/',
  establishments: '/compras/Establecimiento_list/',
  sustentoCatalog: '/compras/Sustento_tributario_list/',
  customers: '/ventas/cliente_list/',
  payments: '/compras/FormaPago_compra_list/',
  paymentMethods: '/contabilidad/formas_pago_list/',
  retentions: '/compras/Tipo_retencion_list/',
  retentionVouchers: '/compras/Retencion_list/',
  retentionDetails: '/compras/Detalle_retencion_list/',
};

const rowsFromResponse = (data, path) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error(`El API ${path} no devolvió una lista.`);
};

const loadRows = async (path) => {
  try {
    const response = await axiosInstance.get(path);
    return { rows: rowsFromResponse(response.data, path), warning: '' };
  } catch (requestError) {
    console.error(`Error al cargar datos tributarios desde ${path}:`, requestError);
    return {
      rows: [],
      warning: `No se pudieron cargar datos desde ${path}.`,
    };
  }
};

const amount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const money = (value) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(amount(value));

const relationId = (value) => {
  if (value && typeof value === 'object') {
    return value.id ?? value.codigo ?? value.pk ?? '';
  }
  return value ?? '';
};

const isActiveEstablishment = (establishment) =>
  !['0', 'false', 'f', 'no'].includes(String(establishment.activo ?? true).toLowerCase());

const isExcluded = (invoice) => {
  const excluded = (value) => value === true || value === 1 || ['V', '1', 'true', 'si', 'sí'].includes(String(value).toLowerCase());
  const purchaseStatus = String(invoice.estado_compra || '').toLowerCase();
  return excluded(invoice.anulado) || excluded(invoice.borrador) ||
    ['borrador', 'borrado', 'anulado'].includes(purchaseStatus);
};

const periodInvoices = (rows, month) => rows.filter((row) =>
  String(row.fecha_compra ?? row.fecha_emision ?? '').slice(0, 7) === month && !isExcluded(row)
);

const summarizeInvoices = (rows) => rows.reduce((summary, row) => ({
  baseZero: summary.baseZero + amount(row.subtotal_cer),
  taxableBase: summary.taxableBase + amount(
    row.subtotal_imp ?? Math.max(amount(row.subtotal) - amount(row.descuentos), 0)
  ),
  vat: summary.vat + amount(row.iva ?? row.val_impuesto_iva),
  total: summary.total + amount(row.total_compra ?? row.total),
  count: summary.count + 1,
}), { baseZero: 0, taxableBase: 0, vat: 0, total: 0, count: 0 });

const summarizeWithholdings = (details, vouchers, invoices, month, retentionTypes) => {
  const invoicesInPeriod = periodInvoices(invoices, month);
  const invoiceById = new Map(invoicesInPeriod.map((invoice) => [String(invoice.id), invoice]));
  const invoiceByVoucherId = new Map(vouchers
    .filter((voucher) => !['1', 'true', 'si', 'sí'].includes(String(voucher.anulado).toLowerCase()))
    .map((voucher) => [
      String(voucher.id),
      invoiceById.get(String(relationId(voucher.compra_id ?? voucher.compra))),
    ])
    .filter(([, invoice]) => invoice));
  const groupedFte = new Map();
  const groupedVat = new Map();

  details.forEach((detail) => {
    const invoice = invoiceByVoucherId.get(String(relationId(detail.retencion_id ?? detail.retencion)));
    if (!invoice) return;

    const retentionCode = relationId(detail.tipo_retencion_id ?? detail.tipo_retencion);
    const retention = retentionTypes.find((item) =>
      String(item.codigo ?? item.id) === String(retentionCode)
    ) || {};
    const type = String(retention.tipoimpuesto ?? '').toLowerCase();
    const label = retention.nombre ?? retention.descripcion ?? retention.codigo ?? String(retentionCode);
    const rate = amount(detail.porcentaje ?? retention.porcentaje);
    const base = amount(detail.base_imponible);
    const retained = amount(detail.valor_retenido);
    const groups = type === 'fte' ? groupedFte : type === 'iva' ? groupedVat : null;
    if (!groups) return;
    const key = `${label}|${rate}`;
    const summary = groups.get(key) || { type: label, rate, base: 0, retained: 0 };
    summary.base += base;
    summary.retained += retained;
    groups.set(key, summary);
  });

  return {
    fte: [...groupedFte.values()].sort((a, b) => a.type.localeCompare(b.type)),
    vat: [...groupedVat.values()].sort((a, b) => a.type.localeCompare(b.type)),
  };
};

const SummaryTable = ({ title, rows }) => (
  <section className="tax-report-section">
    <h2>{title}</h2>
    <div className="table-responsive">
      <table className="plan-table">
        <thead>
          <tr><th>Tipo</th><th>Retención</th><th>Base</th><th>Valor retenido</th></tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.type}-${row.rate}`}>
              <td>{row.type}</td>
              <td>{row.rate}%</td>
              <td>{money(row.base)}</td>
              <td>{money(row.retained)}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td>Sin registros</td>
              <td>0%</td>
              <td>{money(0)}</td>
              <td>{money(0)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </section>
);

const InvoiceSummary = ({ title, summary }) => (
  <section className="tax-report-section">
    <h2>{title}</h2>
    <div className="table-responsive">
      <table className="plan-table">
        <thead>
          <tr><th>Documentos</th><th>Base 0%</th><th>Base gravada</th><th>IVA</th><th>Total</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>{summary.count}</td>
            <td>{money(summary.baseZero)}</td>
            <td>{money(summary.taxableBase)}</td>
            <td>{money(summary.vat)}</td>
            <td>{money(summary.total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
);

const TaxReportPage = ({ mode }) => {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [purchases, setPurchases] = useState([]);
  const [purchaseDetails, setPurchaseDetails] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataWarnings, setDataWarnings] = useState([]);
  const [atsError, setAtsError] = useState('');
  const [atsNotice, setAtsNotice] = useState('');
  const [atsLoading, setAtsLoading] = useState(false);
  const [atsProfile, setAtsProfile] = useState({
    tipoComprobanteVenta: '01',
    tipoEmision: 'F',
    parteRelVtas: 'NO',
  });
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [selectedEstablishmentCode, setSelectedEstablishmentCode] = useState('');
  const [selectedSustentoCode, setSelectedSustentoCode] = useState('');
  const [atsSources, setAtsSources] = useState({
    providers: [],
    customers: [],
    payments: [],
    paymentMethods: [],
    retentions: [],
    companies: [],
    establishments: [],
    sustentos: [],
    retentionVouchers: [],
    retentionDetails: [],
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setAtsError('');
    setAtsNotice('');
    const requestPaths = [
      API_PATHS.purchases,
      API_PATHS.purchaseDetails,
      API_PATHS.sales,
      API_PATHS.retentionVouchers,
      API_PATHS.retentionDetails,
      API_PATHS.retentions,
    ];
    if (mode === 'ats') {
      requestPaths.push(
        API_PATHS.providers,
        API_PATHS.companies,
        API_PATHS.establishments,
        API_PATHS.sustentoCatalog,
        API_PATHS.customers,
        API_PATHS.payments,
        API_PATHS.paymentMethods
      );
    }
    const results = await Promise.all(requestPaths.map(loadRows));
    const [purchaseResult, detailResult, salesResult] = results;
    const [retentionVoucherResult, retentionDetailResult, retentionTypeResult] = results.slice(3, 6);
    setAtsSources((current) => ({
      ...current,
      retentionVouchers: retentionVoucherResult.rows,
      retentionDetails: retentionDetailResult.rows,
      retentions: retentionTypeResult.rows,
    }));
    if (mode === 'ats') {
      const [
        providerResult,
        companyResult,
        establishmentResult,
        sustentoResult,
        customerResult,
        paymentResult,
        paymentMethodResult,
      ] = results.slice(6);
      setAtsSources((current) => ({
        ...current,
        providers: providerResult.rows,
        companies: companyResult.rows,
        establishments: establishmentResult.rows,
        sustentos: sustentoResult.rows,
        customers: customerResult.rows,
        payments: paymentResult.rows,
        paymentMethods: paymentMethodResult.rows,
      }));
      setSelectedCompanyId((current) => (
        companyResult.rows.some((company) => String(company.id) === String(current))
          ? current
          : String(companyResult.rows[0]?.id ?? '')
      ));
      setSelectedSustentoCode((current) => (
        sustentoResult.rows.some((item) => String(item.codigo) === String(current))
          ? current
          : String(sustentoResult.rows.find((item) => item.codigo === '02')?.codigo ?? sustentoResult.rows[0]?.codigo ?? '')
      ));
    }
    setPurchases(purchaseResult.rows);
    setPurchaseDetails(detailResult.rows);
    setSales(salesResult.rows);
    setDataWarnings(results.map((result) => result.warning).filter(Boolean));
    setLoading(false);
  }, [mode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const summaries = useMemo(() => {
    const purchaseRows = periodInvoices(purchases, month);
    const salesRows = periodInvoices(sales, month);
    return {
      purchaseRows,
      salesRows,
      purchases: summarizeInvoices(purchaseRows),
      sales: summarizeInvoices(salesRows),
      withholdings: summarizeWithholdings(
        atsSources.retentionDetails,
        atsSources.retentionVouchers,
        purchases,
        month,
        atsSources.retentions
      ),
    };
  }, [
    atsSources.retentionDetails,
    atsSources.retentionVouchers,
    atsSources.retentions,
    purchases,
    sales,
    month,
  ]);

  const titleByMode = {
    dashboard: 'Resumen tributario',
    103: 'Resumen para formulario 103',
    104: 'Resumen para formulario 104',
    retentions: 'Retenciones efectuadas en compras',
    ats: 'Resumen ATS',
  };
  const title = titleByMode[mode] || 'Resumen tributario';
  const selectedCompany = atsSources.companies.find((company) =>
    String(company.id) === String(selectedCompanyId)
  );
  const companyEstablishments = useMemo(() => atsSources.establishments.filter((establishment) =>
    String(relationId(establishment.empresa_id ?? establishment.empresa)) === String(selectedCompanyId)
    && isActiveEstablishment(establishment)
  ), [atsSources.establishments, selectedCompanyId]);
  useEffect(() => {
    if (!companyEstablishments.some((establishment) =>
      String(establishment.codigo) === String(selectedEstablishmentCode)
    )) {
      setSelectedEstablishmentCode(String(companyEstablishments[0]?.codigo ?? ''));
    }
  }, [companyEstablishments, selectedEstablishmentCode]);
  const atsProfileForGeneration = {
    ...atsProfile,
    ruc: selectedCompany?.ruc || '',
    razonSocial: selectedCompany?.razon_social || '',
    numEstabRuc: String(companyEstablishments.length).padStart(3, '0'),
    codEstabVentas: selectedEstablishmentCode,
    codSustento: selectedSustentoCode,
  };

  const generateAts = async () => {
    setAtsError('');
    setAtsNotice('');
    setAtsLoading(true);
    try {
      const [year, selectedMonth] = month.split('-');
      if (dataWarnings.length) {
        throw new Error(`No se puede generar el ATS porque faltan datos del API. ${dataWarnings.join(' ')}`);
      }
      const result = buildAtsXml({
        period: month,
        profile: atsProfileForGeneration,
        purchases,
        purchaseDetails,
        sales,
        providers: atsSources.providers,
        customers: atsSources.customers,
        payments: atsSources.payments,
        paymentMethods: atsSources.paymentMethods,
        retentions: atsSources.retentions,
        retentionVouchers: atsSources.retentionVouchers,
        retentionDetails: atsSources.retentionDetails,
      });
      const parsedXml = new DOMParser().parseFromString(result.xml, 'application/xml');
      if (parsedXml.getElementsByTagName('parsererror').length) {
        throw new Error('El XML generado no tiene una estructura bien formada.');
      }
      const url = URL.createObjectURL(new Blob([result.xml], { type: 'application/xml;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `ATS_${year}${selectedMonth}_${atsProfileForGeneration.ruc}.xml`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setAtsNotice(result.warnings.length
        ? `XML descargado con advertencias: ${result.warnings.join(' ')}`
        : 'XML ATS descargado.');
    } catch (requestError) {
      console.error('Error al generar ATS:', requestError);
      setAtsError(requestError.message || 'No se pudo generar el XML ATS.');
    } finally {
      setAtsLoading(false);
    }
  };

  const updateAtsProfile = (event) => {
    const { name, value } = event.target;
    setAtsProfile((current) => ({ ...current, [name]: value }));
  };

  const updateAtsCompany = (event) => {
    const companyId = event.target.value;
    setSelectedCompanyId(companyId);
  };

  const netVat = summaries.sales.vat - summaries.purchases.vat;
  const cards = [
    { label: 'IVA cobrado en ventas', value: summaries.sales.vat },
    { label: 'IVA pagado en compras', value: summaries.purchases.vat },
    { label: 'Diferencia ventas - compras', value: netVat },
    { label: 'Retención fuente efectuada', value: summaries.withholdings.fte.reduce((sum, row) => sum + row.retained, 0) },
    { label: 'Retención IVA efectuada', value: summaries.withholdings.vat.reduce((sum, row) => sum + row.retained, 0) },
  ];

  return (
    <div className="app">
      <div className="container tax-report-page">
        <Header2 opcionesmenu={[]} customButtons={[]} titulo={title} />
        <div className="search-filtro tax-report-filters">
          <label htmlFor="tax-period">Periodo</label>
          <input
            id="tax-period"
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
          />
          <button className="action-button button_opcion" type="button" onClick={loadData} disabled={loading}>
            {loading ? 'Cargando...' : 'Actualizar'}
          </button>
          {mode === 'ats' && (
            <button className="action-button button_opcion" type="button" onClick={generateAts} disabled={atsLoading || loading}>
              {atsLoading ? 'Generando XML...' : 'Generar XML ATS'}
            </button>
          )}
        </div>

        {atsError && <div className="error" role="alert">{atsError}</div>}
        {atsNotice && <div className="tax-report-note" role="status">{atsNotice}</div>}
        {loading && <p role="status">Cargando resumen tributario...</p>}
        {!loading && dataWarnings.length > 0 && (
          <div className="tax-report-note" role="status">
            <p>{mode === 'ats'
              ? 'El ATS no estará disponible para descarga hasta recuperar todos los datos requeridos.'
              : 'El resumen conserva su estructura aunque falten endpoints; los datos no disponibles se muestran en cero.'}</p>
            <ul>
              {dataWarnings.map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          </div>
        )}
        {mode === 'ats' && (
          <section className="tax-report-section">
            <h2>Datos del informante para ATS</h2>
            <div className="ats-profile-grid">
              <label>
                Empresa informante *
                <select value={selectedCompanyId} onChange={updateAtsCompany} required>
                  <option value="">Selecciona empresa</option>
                  {atsSources.companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.razon_social} — {company.ruc}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Establecimiento informante *
                <select
                  value={selectedEstablishmentCode}
                  onChange={(event) => setSelectedEstablishmentCode(event.target.value)}
                  required
                  disabled={!companyEstablishments.length}
                >
                  <option value="">Selecciona establecimiento</option>
                  {companyEstablishments.map((establishment) => (
                    <option key={establishment.id} value={establishment.codigo}>
                      {establishment.codigo} — {establishment.direccion || 'Sin dirección'}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Sustento tributario por defecto
                <select
                  value={selectedSustentoCode}
                  onChange={(event) => setSelectedSustentoCode(event.target.value)}
                  required
                >
                  <option value="">Selecciona sustento</option>
                  {atsSources.sustentos.map((sustento) => (
                    <option key={sustento.codigo} value={sustento.codigo}>
                      {sustento.codigo} — {sustento.descripcion}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Tipo de comprobante de venta predeterminado
                <select
                  name="tipoComprobanteVenta"
                  value={atsProfile.tipoComprobanteVenta}
                  onChange={updateAtsProfile}
                >
                  <option value="01">Factura</option>
                  <option value="04">Nota de crédito</option>
                  <option value="05">Nota de débito</option>
                </select>
              </label>
              <label>
                Tipo de emisión de ventas
                <select name="tipoEmision" value={atsProfile.tipoEmision} onChange={updateAtsProfile}>
                  <option value="F">Física</option>
                  <option value="E">Electrónica</option>
                </select>
              </label>
              <label>
                ¿Ventas a partes relacionadas?
                <select name="parteRelVtas" value={atsProfile.parteRelVtas} onChange={updateAtsProfile}>
                  <option value="NO">No</option>
                  <option value="SI">Sí</option>
                </select>
              </label>
            </div>
            <p className="tax-report-note">
              Los datos del informante y establecimientos provienen de Configuración de empresa. El sustento seleccionado se usa solo en compras sin código individual; el tipo de comprobante predeterminado se aplica a las ventas sin código propio.
            </p>
          </section>
        )}
            {mode === '104' && (
              <>
                <p>Valores del periodo para preparar la declaración de IVA; no reemplaza el formulario oficial del SRI.</p>
                <InvoiceSummary title="Ventas" summary={summaries.sales} />
                <InvoiceSummary title="Compras" summary={summaries.purchases} />
                <div className="tax-net-value">
                  Diferencia preliminar de IVA (IVA ventas - IVA compras): <strong>{money(netVat)}</strong>
                </div>
              </>
            )}

            {mode === '103' && (
              <>
                <p>Retenciones registradas en los detalles de compras, agrupadas por tipo y porcentaje.</p>
                <SummaryTable title="Retenciones en la fuente" rows={summaries.withholdings.fte} />
                <SummaryTable title="Retenciones de IVA efectuadas" rows={summaries.withholdings.vat} />
              </>
            )}

            {mode === 'retentions' && (
              <>
                <SummaryTable title="Retenciones en la fuente efectuadas" rows={summaries.withholdings.fte} />
                <SummaryTable title="Retenciones de IVA efectuadas" rows={summaries.withholdings.vat} />
              </>
            )}

            {(mode === 'dashboard' || mode === 'ats') && (
              <>
                <div className="tax-summary-cards">
                  {cards.map((card) => (
                    <article className="tax-summary-card" key={card.label}>
                      <span>{card.label}</span>
                      <strong>{money(card.value)}</strong>
                    </article>
                  ))}
                </div>
                <InvoiceSummary title="Compras del periodo" summary={summaries.purchases} />
                <InvoiceSummary title="Ventas del periodo" summary={summaries.sales} />
                <SummaryTable title="Retenciones en la fuente efectuadas" rows={summaries.withholdings.fte} />
                <SummaryTable title="Retenciones de IVA efectuadas" rows={summaries.withholdings.vat} />
                <div className="tax-report-note" role="status">
                  Las retenciones recibidas no están en los modelos compartidos del backend; para mostrar su resumen hace falta un endpoint que las entregue.
                </div>
              </>
            )}
      </div>
    </div>
  );
};

export default TaxReportPage;
