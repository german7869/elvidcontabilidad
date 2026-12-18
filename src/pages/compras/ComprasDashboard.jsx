import React, { useEffect, useMemo, useState } from 'react';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

const API_PATHS = {
  invoices: '/compras/Factura_compra_list/',
  details: '/compras/Detalle_compra_list/',
  providers: '/compras/Proveedor_list/',
  products: '/productos/Producto_list/',
};

const rowsFromResponse = (data, name) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error(`El API de ${name} no devolvió una lista.`);
};

const amount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const money = (value) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(amount(value));

const relationId = (value) => {
  if (value && typeof value === 'object') {
    return value.codigo ?? value.id ?? value.pk ?? value.ruc ?? '';
  }
  return value ?? '';
};

const isExcluded = (invoice) => {
  const excluded = (value) => value === true || value === 1 || ['V', '1', 'true'].includes(String(value).toLowerCase());
  return excluded(invoice.anulado) || excluded(invoice.borrador);
};

const paymentsReported = (invoice) => [
  invoice.val_contado,
  invoice.val_anticipo,
  invoice.val_cheque,
  invoice.val_tarjeta_cre,
  invoice.val_tarjeta_deb,
].reduce((total, value) => total + amount(value), 0);

const invoiceBalance = (invoice) => {
  const creditBalance = amount(invoice.val_credito);
  return creditBalance > 0
    ? creditBalance
    : Math.max(amount(invoice.total) - paymentsReported(invoice), 0);
};

const getEndOfMonth = (month) => {
  const [year, monthNumber] = month.split('-').map(Number);
  const finalDay = new Date(year, monthNumber, 0).getDate();
  return `${month}-${String(finalDay).padStart(2, '0')}`;
};

const getInvoiceBase = (invoice) => {
  const subtotal = amount(invoice.subtotal);
  return subtotal || amount(invoice.subtotal_cer) + amount(invoice.subtotal_imp);
};

const DashboardCompras = () => {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [invoices, setInvoices] = useState([]);
  const [details, setDetails] = useState([]);
  const [providers, setProviders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [catalogWarning, setCatalogWarning] = useState('');
  const period = /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ? month
    : new Date().toISOString().slice(0, 7);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      setError('');
      setCatalogWarning('');
      try {
        const [invoiceResponse, detailResponse, providerResponse] = await Promise.all([
          axiosInstance.get(API_PATHS.invoices),
          axiosInstance.get(API_PATHS.details),
          axiosInstance.get(API_PATHS.providers),
        ]);
        if (!active) return;
        setInvoices(rowsFromResponse(invoiceResponse.data, 'facturas de compra'));
        setDetails(rowsFromResponse(detailResponse.data, 'detalles de compra'));
        setProviders(rowsFromResponse(providerResponse.data, 'proveedores'));

        try {
          const productResponse = await axiosInstance.get(API_PATHS.products);
          if (active) setProducts(rowsFromResponse(productResponse.data, 'productos'));
        } catch (catalogError) {
          console.error('Error al cargar catálogo de productos:', catalogError);
          if (active) setCatalogWarning('No se pudo cargar el catálogo de productos; se mostrarán sus códigos.');
        }
      } catch (requestError) {
        console.error('Error al cargar dashboard de compras:', requestError);
        if (active) setError('No se pudieron cargar las facturas, detalles o proveedores del dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const validInvoices = useMemo(
    () => invoices.filter((invoice) => !isExcluded(invoice)),
    [invoices]
  );

  const providersById = useMemo(() => {
    const map = new Map();
    providers.forEach((provider) => {
      [provider.codigo, provider.id, provider.ruc].filter(Boolean).forEach((key) => {
        map.set(String(key), provider);
      });
    });
    return map;
  }, [providers]);

  const productsById = useMemo(() => {
    const map = new Map();
    products.forEach((product) => {
      [product.codigo, product.id].filter(Boolean).forEach((key) => {
        map.set(String(key), product);
      });
    });
    return map;
  }, [products]);

  const metrics = useMemo(() => {
    const monthInvoices = validInvoices.filter(
      (invoice) => String(invoice.fecha_emision || '').slice(0, 7) === period
    );
    const closingDate = getEndOfMonth(period);
    const invoicesToDate = validInvoices.filter(
      (invoice) => String(invoice.fecha_emision || '').slice(0, 10) <= closingDate
    );

    const year = period.slice(0, 4);
    const monthTotals = Array.from({ length: 12 }, (_, index) => {
      const monthKey = `${year}-${String(index + 1).padStart(2, '0')}`;
      const total = validInvoices
        .filter((invoice) => String(invoice.fecha_emision || '').slice(0, 7) === monthKey)
        .reduce((sum, invoice) => sum + amount(invoice.total), 0);
      return {
        key: monthKey,
        label: new Intl.DateTimeFormat('es-EC', { month: 'short', timeZone: 'UTC' })
          .format(new Date(`${monthKey}-01T00:00:00Z`)),
        total,
      };
    });

    const supplierLabel = (invoice) => {
      const relation = invoice.proveedor_id ?? invoice.proveedor;
      const providerId = String(relationId(relation));
      const provider = providersById.get(providerId);
      const embeddedName = relation && typeof relation === 'object'
        ? relation.nombre || relation.razon_social
        : '';
      return {
        id: providerId || embeddedName || 'sin-proveedor',
        name: provider?.nombre || embeddedName || (providerId ? `Proveedor ${providerId}` : 'Sin proveedor'),
        ruc: provider?.ruc || (relation && typeof relation === 'object' ? relation.ruc : '') || providerId,
      };
    };

    const supplierPurchases = new Map();
    monthInvoices.forEach((invoice) => {
      const supplier = supplierLabel(invoice);
      const current = supplierPurchases.get(supplier.id) || { ...supplier, total: 0, invoices: 0 };
      current.total += amount(invoice.total);
      current.invoices += 1;
      supplierPurchases.set(supplier.id, current);
    });

    const supplierBalances = new Map();
    invoicesToDate.forEach((invoice) => {
      const supplier = supplierLabel(invoice);
      const current = supplierBalances.get(supplier.id) || { ...supplier, balance: 0, total: 0, paid: 0 };
      current.balance += invoiceBalance(invoice);
      current.total += amount(invoice.total);
      current.paid += paymentsReported(invoice);
      supplierBalances.set(supplier.id, current);
    });

    const monthInvoiceIds = new Set(monthInvoices.map((invoice) => String(invoice.id)));
    const productTotals = new Map();
    details.forEach((detail) => {
      const invoiceId = String(relationId(detail.factura_id ?? detail.factura));
      if (!monthInvoiceIds.has(invoiceId)) return;

      const relation = detail.producto_id ?? detail.producto;
      const productId = String(relationId(relation));
      const product = productsById.get(productId);
      const embeddedName = relation && typeof relation === 'object'
        ? relation.nombre || relation.descripcion
        : '';
      const productName = product?.nombre || product?.descripcion || embeddedName
        || (productId ? `Producto ${productId}` : 'Producto sin código');
      const key = productId || productName;
      const quantity = amount(detail.cantidad);
      const value = amount(detail.valor) || quantity * amount(detail.costo);
      const current = productTotals.get(key) || { id: key, name: productName, quantity: 0, total: 0, lines: 0 };
      current.quantity += quantity;
      current.total += value;
      current.lines += 1;
      productTotals.set(key, current);
    });

    const periodPurchases = monthInvoices.reduce((sum, invoice) => sum + amount(invoice.total), 0);
    const periodBase = monthInvoices.reduce((sum, invoice) => sum + getInvoiceBase(invoice), 0);
    const periodPayments = monthInvoices.reduce((sum, invoice) => sum + paymentsReported(invoice), 0);
    const allPurchasesToDate = invoicesToDate.reduce((sum, invoice) => sum + amount(invoice.total), 0);
    const paymentsToDate = invoicesToDate.reduce((sum, invoice) => sum + paymentsReported(invoice), 0);
    const balanceToDate = invoicesToDate.reduce((sum, invoice) => sum + invoiceBalance(invoice), 0);

    return {
      monthInvoices,
      periodPurchases,
      periodBase,
      periodPayments,
      monthTotals,
      topSuppliers: [...supplierPurchases.values()].sort((a, b) => b.total - a.total).slice(0, 10),
      supplierBalances: [...supplierBalances.values()]
        .filter((supplier) => supplier.balance > 0)
        .sort((a, b) => b.balance - a.balance)
        .slice(0, 10),
      products: [...productTotals.values()].sort((a, b) => b.total - a.total).slice(0, 10),
      allPurchasesToDate,
      paymentsToDate,
      balanceToDate,
      debtRatio: allPurchasesToDate ? balanceToDate / allPurchasesToDate * 100 : 0,
      paymentCoverage: allPurchasesToDate ? paymentsToDate / allPurchasesToDate * 100 : 0,
      closingDate,
    };
  }, [details, period, productsById, providersById, validInvoices]);

  const monthLabel = new Intl.DateTimeFormat('es-EC', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${period}-01T00:00:00Z`));
  const maxMonthlyTotal = Math.max(...metrics.monthTotals.map((item) => item.total), 0);
  const formatQuantity = (value) => new Intl.NumberFormat('es-EC', { maximumFractionDigits: 3 }).format(value);

  return (
    <div className="app">
      <div className="container">
        <Header2
          titulo="Dashboard de compras"
          opcionesmenu={[
            { id: 'purchase-list', path: '/compras', name: 'Facturas', icono: '' },
            { id: 'providers', path: '/Proveedores', name: 'Proveedores', icono: '' },
          ]}
          customButtons={[]}
        />
        <div className="consultar-content purchase-dashboard">
          <div className="search-filtro">
            <label htmlFor="purchase-dashboard-month">Periodo</label>
            <input
              id="purchase-dashboard-month"
              type="month"
              value={period}
              onChange={(event) => setMonth(event.target.value)}
            />
            <span className="purchase-dashboard-period">{monthLabel}</span>
          </div>

          {error && <div className="error" role="alert">{error}</div>}
          {loading && <p>Cargando indicadores de compras...</p>}
          {!loading && !error && (
            <>
              {catalogWarning && <p className="tax-report-note">{catalogWarning}</p>}
              <div className="tax-summary-cards">
                <article className="tax-summary-card">
                  <span>Compras totales del mes</span>
                  <strong>{money(metrics.periodPurchases)}</strong>
                  <small>{metrics.monthInvoices.length} facturas</small>
                </article>
                <article className="tax-summary-card">
                  <span>Gasto base sin IVA</span>
                  <strong>{money(metrics.periodBase)}</strong>
                  <small>Base reportada en facturas del mes</small>
                </article>
                <article className="tax-summary-card">
                  <span>Pagos declarados del mes</span>
                  <strong>{money(metrics.periodPayments)}</strong>
                  <small>Según formas de pago de las facturas</small>
                </article>
                <article className="tax-summary-card">
                  <span>Saldo pendiente registrado</span>
                  <strong>{money(metrics.balanceToDate)}</strong>
                  <small>Facturas emitidas hasta {metrics.closingDate}</small>
                </article>
              </div>

              <section className="tax-report-section">
                <h2>Totales mensuales de compras — {period.slice(0, 4)}</h2>
                <div className="purchase-month-chart">
                  {metrics.monthTotals.map((item) => (
                    <div className="purchase-month-column" key={item.key} title={`${item.label}: ${money(item.total)}`}>
                      <strong>{money(item.total)}</strong>
                      <div className="purchase-month-bar-track">
                        <div
                          className="purchase-month-bar"
                          style={{ height: `${maxMonthlyTotal ? Math.max(item.total ? 4 : 0, item.total / maxMonthlyTotal * 100) : 0}%` }}
                        />
                      </div>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              </section>

              <div className="purchase-dashboard-grid">
                <section className="tax-report-section">
                  <h2>10 proveedores con más compras — {monthLabel}</h2>
                  <div className="table-responsive">
                    <table className="plan-table">
                      <thead><tr><th>Proveedor</th><th>RUC</th><th>Facturas</th><th>Total</th></tr></thead>
                      <tbody>
                        {metrics.topSuppliers.map((supplier) => (
                          <tr key={supplier.id}>
                            <td>{supplier.name}</td>
                            <td>{supplier.ruc || '—'}</td>
                            <td>{supplier.invoices}</td>
                            <td>{money(supplier.total)}</td>
                          </tr>
                        ))}
                        {!metrics.topSuppliers.length && <tr><td colSpan="4">No hay compras en este mes.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="tax-report-section">
                  <h2>Compras por producto — {monthLabel}</h2>
                  <div className="table-responsive">
                    <table className="plan-table">
                      <thead><tr><th>Producto</th><th>Unidades</th><th>Líneas</th><th>Total</th></tr></thead>
                      <tbody>
                        {metrics.products.map((product) => (
                          <tr key={product.id}>
                            <td>{product.name}</td>
                            <td>{formatQuantity(product.quantity)}</td>
                            <td>{product.lines}</td>
                            <td>{money(product.total)}</td>
                          </tr>
                        ))}
                        {!metrics.products.length && <tr><td colSpan="4">No hay detalles de producto para este mes.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                  <p className="purchase-dashboard-caption">Los TXT del SRI solo aportan cabeceras; no contienen productos para esta estadística.</p>
                </section>
              </div>

              <div className="purchase-dashboard-grid">
                <section className="tax-report-section">
                  <h2>Saldos registrados — facturas hasta {metrics.closingDate}</h2>
                  <div className="table-responsive">
                    <table className="plan-table">
                      <thead><tr><th>Proveedor</th><th>RUC</th><th>Comprado</th><th>Pagado</th><th>Saldo</th></tr></thead>
                      <tbody>
                        {metrics.supplierBalances.map((supplier) => (
                          <tr key={supplier.id}>
                            <td>{supplier.name}</td>
                            <td>{supplier.ruc || '—'}</td>
                            <td>{money(supplier.total)}</td>
                            <td>{money(supplier.paid)}</td>
                            <td>{money(supplier.balance)}</td>
                          </tr>
                        ))}
                        {!metrics.supplierBalances.length && <tr><td colSpan="5">No hay saldos pendientes en el periodo.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="tax-report-section">
                  <h2>Endeudamiento vs. pagos — facturas hasta {metrics.closingDate}</h2>
                  <div className="purchase-ratio-list">
                    <div>
                      <span>Índice de endeudamiento</span>
                      <strong>{metrics.debtRatio.toFixed(1)}%</strong>
                      <small>{money(metrics.balanceToDate)} de saldo / {money(metrics.allPurchasesToDate)} comprado</small>
                    </div>
                    <div>
                      <span>Cobertura de pagos</span>
                      <strong>{metrics.paymentCoverage.toFixed(1)}%</strong>
                      <small>{money(metrics.paymentsToDate)} pagado / {money(metrics.allPurchasesToDate)} comprado</small>
                    </div>
                  </div>
                  <p className="purchase-dashboard-caption">
                    Los pagos y créditos provienen de los valores registrados en cada cabecera (contado, anticipos, cheques y tarjetas). Si no hay crédito informado, calcula total menos pagos. El API disponible no entrega movimientos de pago con fecha para reconstruir saldos históricos.
                  </p>
                </section>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardCompras;
