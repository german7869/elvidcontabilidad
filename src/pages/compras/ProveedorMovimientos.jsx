import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

const rowsFromResponse = (data, name) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error(`El API de ${name} no devolvió una lista.`);
};

const relationId = (value) => {
  if (value && typeof value === 'object') return value.codigo || value.id || '';
  return value ?? '';
};

const money = (value) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(Number(value) || 0);

const ProveedorMovimientos = () => {
  const { codigo } = useParams();
  const [provider, setProvider] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadMovements = async () => {
      try {
        const [providerResponse, invoiceResponse] = await Promise.all([
          axiosInstance.get(`/compras/Proveedor_list/${encodeURIComponent(codigo)}/`),
          axiosInstance.get('/compras/Factura_compra_list/'),
        ]);
        setProvider(providerResponse.data);
        setInvoices(rowsFromResponse(invoiceResponse.data, 'facturas de compra'));
      } catch (requestError) {
        console.error('Error al cargar movimientos del proveedor:', requestError);
        setError('No se pudieron cargar los movimientos del proveedor.');
      }
    };
    loadMovements();
  }, [codigo]);

  const providerInvoices = useMemo(() => invoices.filter((invoice) =>
    String(relationId(invoice.proveedor_id ?? invoice.proveedor)) === String(codigo)
  ), [codigo, invoices]);

  return (
    <div className="app">
      <div className="container">
        <Header2
          titulo={`Movimientos de ${provider?.nombre || codigo}`}
          opcionesmenu={[{ id: 'providers', path: '/Proveedores', name: 'Volver', icono: '' }]}
          customButtons={[]}
        />
        {error && <div className="error" role="alert">{error}</div>}
        {!error && (
          <div className="consultar-content">
            <p>RUC: {provider?.ruc || codigo}</p>
            <div className="table-responsive">
              <table className="plan-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Comprobante</th>
                    <th>Base 0%</th>
                    <th>Base gravada</th>
                    <th>IVA</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {providerInvoices.map((invoice) => (
                    <tr key={invoice.id}>
                      <td>{String(invoice.fecha_emision || '').slice(0, 10)}</td>
                      <td>{[
                        invoice.codigo_establecimiento,
                        invoice.punto_emision,
                        invoice.numero_secuencial || invoice.numero,
                      ].filter(Boolean).join('-')}</td>
                      <td>{money(invoice.subtotal_cer)}</td>
                      <td>{money(invoice.subtotal_imp)}</td>
                      <td>{money(invoice.val_impuesto_iva)}</td>
                      <td>{money(invoice.total)}</td>
                    </tr>
                  ))}
                  {!providerInvoices.length && (
                    <tr><td colSpan="6">No hay facturas de compra registradas para este proveedor.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <Link to={`/Proveedores/${encodeURIComponent(codigo)}/editar`}>Editar datos del proveedor</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProveedorMovimientos;
