import React, { useEffect, useMemo, useState } from 'react';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

const API_PATHS = {
  purchases: '/compras/Factura_compra_list/',
  purchaseDetails: '/compras/Detalle_compra_list/',
  sales: '/ventas/factura_venta_list/',
};

const rowsFromResponse = (data, path) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error(`El API ${path} no devolvió una lista.`);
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

const relationLabel = (detail, field, fallbackField) => {
  const value = detail[field] ?? detail[fallbackField];
  if (value && typeof value === 'object') {
    return value.nombre || value.codigo || value.tipo_retencion || String(relationId(value));
  }
  return value ? `Tipo ${value}` : 'Sin tipo';
};

const isExcluded = (invoice) => {
  const excluded = (value) => value === true || value === 1 || ['V', '1', 'true'].includes(String(value).toLowerCase());
  return excluded(invoice.anulado) || excluded(invoice.borrador);
};

const periodInvoices = (rows, month) => rows.filter((row) =>
  String(row.fecha_emision || '').slice(0, 7) === month && !isExcluded(row)
);

const summarizeInvoices = (rows) => rows.reduce((summary, row) => ({
  baseZero: summary.baseZero + amount(row.subtotal_cer),
  taxableBase: summary.taxableBase + amount(row.subtotal_imp),
  vat: summary.vat + amount(row.val_impuesto_iva),
  total: summary.total + amount(row.total),
  count: summary.count + 1,
}), { baseZero: 0, taxableBase: 0, vat: 0, total: 0, count: 0 });

const getInvoiceId = (detail) => relationId(detail.factura ?? detail.factura_id);

const summarizeWithholdings = (details, invoices, month) => {
  const invoicesInPeriod = periodInvoices(invoices, month);
  const invoiceById = new Map(invoicesInPeriod.map((invoice) => [String(invoice.id), invoice]));
  const groupedFte = new Map();
  const groupedVat = new Map();

  details.forEach((detail) => {
    const invoice = invoiceById.get(String(getInvoiceId(detail)));
    if (!invoice) return;

    const base = amount(detail.valor);
    const fteRate = amount(detail.por_retencion_fte);
    if (fteRate > 0) {
      const fteType = relationLabel(detail, 'tip_retencion', 'tip_retencion_id');
      const fteKey = `${fteType}|${fteRate}`;
      const fteSummary = groupedFte.get(fteKey) || { type: fteType, rate: fteRate, base: 0, retained: 0 };
      fteSummary.base += base;
      fteSummary.retained += base * fteRate / 100;
      groupedFte.set(fteKey, fteSummary);
    }

    const vatRate = amount(detail.por_retencion_iva);
    if (vatRate > 0) {
      const inputVatRate = amount(detail.por_impuesto_iva);
      const vatType = relationLabel(detail, 'tip_retencion_iva_id', 'tip_retencion_iva_id_id');
      const vatKey = `${vatType}|${vatRate}`;
      const vatSummary = groupedVat.get(vatKey) || { type: vatType, rate: vatRate, base: 0, retained: 0 };
      vatSummary.base += base * inputVatRate / 100;
      vatSummary.retained += base * inputVatRate / 100 * vatRate / 100;
      groupedVat.set(vatKey, vatSummary);
    }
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
          {!rows.length && <tr><td colSpan="4">No hay retenciones registradas en el periodo.</td></tr>}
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
  const [error, setError] = useState('');
  const [atsError, setAtsError] = useState('');
  const [atsLoading, setAtsLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [purchaseResponse, detailResponse, salesResponse] = await Promise.all([
        axiosInstance.get(API_PATHS.purchases),
        axiosInstance.get(API_PATHS.purchaseDetails),
        axiosInstance.get(API_PATHS.sales),
      ]);
      setPurchases(rowsFromResponse(purchaseResponse.data, API_PATHS.purchases));
      setPurchaseDetails(rowsFromResponse(detailResponse.data, API_PATHS.purchaseDetails));
      setSales(rowsFromResponse(salesResponse.data, API_PATHS.sales));
    } catch (requestError) {
      console.error('Error al cargar datos tributarios:', requestError);
      setError('No se pudieron cargar los datos tributarios. Verifica los endpoints y la respuesta del API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const summaries = useMemo(() => {
    const purchaseRows = periodInvoices(purchases, month);
    const salesRows = periodInvoices(sales, month);
    return {
      purchaseRows,
      salesRows,
      purchases: summarizeInvoices(purchaseRows),
      sales: summarizeInvoices(salesRows),
      withholdings: summarizeWithholdings(purchaseDetails, purchases, month),
    };
  }, [purchases, purchaseDetails, sales, month]);

  const titleByMode = {
    dashboard: 'Resumen tributario',
    103: 'Resumen para formulario 103',
    104: 'Resumen para formulario 104',
    retentions: 'Retenciones efectuadas en compras',
    ats: 'Resumen ATS',
  };
  const title = titleByMode[mode] || 'Resumen tributario';

  const generateAts = async () => {
    setAtsError('');
    setAtsLoading(true);
    try {
      const [year, selectedMonth] = month.split('-');
      const response = await axiosInstance.post('/tributacion/ats/', {
        anio: Number(year),
        mes: Number(selectedMonth),
      }, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/xml' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `ATS_${year}_${selectedMonth}.xml`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      console.error('Error al generar ATS:', requestError);
      setAtsError('No se pudo generar el XML ATS. El backend debe exponer POST /tributacion/ats/ y responder con el archivo XML.');
    } finally {
      setAtsLoading(false);
    }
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
            <button className="action-button button_opcion" type="button" onClick={generateAts} disabled={atsLoading}>
              {atsLoading ? 'Generando XML...' : 'Generar XML ATS'}
            </button>
          )}
        </div>

        {error && <div className="error" role="alert">{error}</div>}
        {atsError && <div className="error" role="alert">{atsError}</div>}
        {!loading && !error && (
          <>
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
          </>
        )}
      </div>
    </div>
  );
};

export default TaxReportPage;
