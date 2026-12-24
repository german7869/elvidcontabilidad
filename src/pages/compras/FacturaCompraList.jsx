import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import * as XLSX from 'xlsx';
import {
  documentCode,
  documentName,
  documentsFromResponse,
  invoiceDocumentCode,
} from './purchaseDocuments';

const DOCUMENTS_API_PATH = '/configuraciones/documento_list/';

const rowsFromResponse = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error('El API de facturas de compra no devolvió una lista.');
};

const textValue = (value) => {
  if (value && typeof value === 'object') {
    return value.nombre || value.codigo || value.ruc || value.id || '';
  }
  return value ?? '';
};

const currency = (value) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(Number(value) || 0);

const invoiceDate = (invoice) => invoice.fecha_compra ?? invoice.fecha_emision ?? '';
const invoiceTotal = (invoice) => invoice.total_compra ?? invoice.total;
const isMarked = (value) => value === true || value === 1 ||
  ['1', 'true', 'si', 'sí', 'v'].includes(String(value ?? '').toLowerCase());
const invoiceNumber = (invoice) =>
  invoice.numero_documento
  || [
    invoice.codigo_establecimiento,
    invoice.punto_emision,
    invoice.numero_secuencial || invoice.numero,
  ].filter(Boolean).join('-')
  || invoice.numero
  || invoice.id;
const statusLabel = (value, fallback) => {
  const status = String(value || '').trim().toLowerCase();
  if (status === 'grabado') return 'Grabado';
  if (status === 'borrador') return 'Borrador';
  if (status.includes('autoriz')) return 'Autorizada por SRI';
  if (status.includes('enviad')) return 'Enviada al SRI';
  return value || fallback;
};

const FacturaCompraList = () => {
  const [invoices, setInvoices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pageSize = 12;

  useEffect(() => {
    const loadInvoices = async () => {
      try {
        const [invoiceResponse, providerResponse, documentResponse] = await Promise.all([
          axiosInstance.get('/compras/Factura_compra_list/'),
          axiosInstance.get('/compras/Proveedor_list/'),
          axiosInstance.get(DOCUMENTS_API_PATH),
        ]);
        setInvoices(rowsFromResponse(invoiceResponse.data));
        setProviders(rowsFromResponse(providerResponse.data));
        setDocuments(documentsFromResponse(documentResponse.data));
      } catch (requestError) {
        console.error('Error al cargar facturas de compra:', requestError);
        setError('No se pudieron cargar las facturas, proveedores o el catálogo de documentos.');
      } finally {
        setLoading(false);
      }
    };

    loadInvoices();
  }, []);

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();
    const providersById = new Map(providers.map((provider) => [String(provider.codigo || provider.id), provider]));
    const documentsByCode = new Map(documents.map((document) => [String(documentCode(document)), document]));
    return invoices.filter((invoice) => {
      const invoiceMonth = String(invoiceDate(invoice)).slice(0, 7);
      const matchesMonth = !month || invoiceMonth === month;
      const providerId = textValue(invoice.proveedor_id ?? invoice.proveedor);
      const provider = providersById.get(String(providerId)) || invoice.proveedor;
      const documentReference = invoice.documentos ?? invoice.documentos_id;
      const document = documentReference && typeof documentReference === 'object'
        ? documentReference
        : documentsByCode.get(String(invoiceDocumentCode(invoice)));
      const selectedDocumentName = documentName(document) || String(invoiceDocumentCode(invoice));
      const matchesSearch = !query || [
        invoiceNumber(invoice),
        selectedDocumentName,
        provider?.nombre,
        provider?.ruc,
        invoice.observaciones ?? invoice.observacion,
        invoice.estado_compra,
        invoice.estado_retencion,
      ].some((value) => String(textValue(value)).toLowerCase().includes(query));
      return matchesMonth && matchesSearch;
    });
  }, [documents, invoices, month, providers, search]);

  const documentsByCode = new Map(documents.map((document) => [String(documentCode(document)), document]));
  const getDocumentName = (invoice) => {
    const reference = invoice.documentos ?? invoice.documentos_id;
    const document = reference && typeof reference === 'object'
      ? reference
      : documentsByCode.get(String(invoiceDocumentCode(invoice)));
    return documentName(document) || String(invoiceDocumentCode(invoice)) || '—';
  };

  const pageCount = Math.ceil(filteredInvoices.length / pageSize);
  const visibleInvoices = filteredInvoices.slice((page - 1) * pageSize, page * pageSize);

  const exportExcel = () => {
    const reportRows = filteredInvoices.map((invoice) => ({
      Fecha: invoiceDate(invoice),
      Proveedor: textValue(invoice.proveedor),
      RUC: invoice.proveedor?.ruc || invoice.proveedor_id || '',
      Numero: invoiceNumber(invoice),
      Documento: getDocumentName(invoice),
      BaseCero: Number(invoice.subtotal_cer) || 0,
      BaseGravada: Number(invoice.subtotal_imp) || Number(invoice.subtotal) || 0,
      IVA: Number(invoice.iva) || Number(invoice.val_impuesto_iva) || 0,
      Total: Number(invoiceTotal(invoice)) || 0,
      EstadoCompra: statusLabel(invoice.estado_compra, '—'),
      EstadoRetencion: statusLabel(invoice.estado_retencion, 'Pendiente de envío'),
      Anulada: isMarked(invoice.anulado) ? 'Sí' : 'No',
    }));
    const sheet = XLSX.utils.json_to_sheet(reportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Facturas de compra');
    XLSX.writeFile(workbook, `facturas_compra_${month || 'periodo'}.xlsx`);
  };

  const title = 'Facturas de compra';
  const opcionesmenu = [
    { id: 'new-purchase', path: '/compras/nuevo', name: 'Nuevo', icono: 'FaPlusSquare' },
    { id: 'import-sri', path: '/compras/importar-sri', name: 'Importar TXT SRI', icono: 'FaFileImport' },
  ];
  const customButtons = [
    { label: 'Excel', onClick: exportExcel, icono: 'FaRegFileExcel' },
  ];

  return (
    <div className="app">
      <div className="container">
        <Header2 opcionesmenu={opcionesmenu} customButtons={customButtons} titulo={title} />
        {error && <div className="error" role="alert">{error}</div>}

        <div className="consultar-content">
          <div className="search-filtro">
            <label htmlFor="compras-month">Mes</label>
            <input
              id="compras-month"
              type="month"
              value={month}
              onChange={(event) => {
                setMonth(event.target.value);
                setPage(1);
              }}
            />
            <label htmlFor="compras-search">Buscar</label>
            <input
              id="compras-search"
              type="search"
              value={search}
              placeholder="Documento, número o proveedor..."
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          {loading ? <p>Cargando facturas...</p> : (
            <div className="table-responsive">
              <table className="plan-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Documento</th>
                    <th>Número de documento</th>
                    <th>Proveedor</th>
                    <th>Base 0%</th>
                    <th>Base gravada</th>
                    <th>IVA</th>
                    <th>Total</th>
                    <th>Estado compra</th>
                    <th>Retención SRI</th>
                    <th>Anulada</th>
                    <th>Opciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleInvoices.map((invoice) => {
                    const providerId = textValue(invoice.proveedor_id ?? invoice.proveedor);
                    const provider = providers.find((item) => String(item.codigo || item.id) === String(providerId))
                      || invoice.proveedor;
                    const number = invoiceNumber(invoice);
                    return (
                      <tr key={invoice.id || number}>
                        <td>{String(invoiceDate(invoice)).slice(0, 10)}</td>
                        <td>{getDocumentName(invoice)}</td>
                        <td>{number}</td>
                        <td>{provider?.nombre || textValue(provider) || providerId || '—'}</td>
                        <td>{currency(invoice.subtotal_cer)}</td>
                        <td>{currency(invoice.subtotal_imp ?? invoice.subtotal)}</td>
                        <td>{currency(invoice.iva ?? invoice.val_impuesto_iva)}</td>
                        <td>{currency(invoiceTotal(invoice))}</td>
                        <td>{statusLabel(invoice.estado_compra, '—')}</td>
                        <td>{statusLabel(invoice.estado_retencion, 'Pendiente de envío')}</td>
                        <td>{isMarked(invoice.anulado) ? 'Sí' : 'No'}</td>
                        <td>
                          <Link className="action-button edit" to={`/compras/${encodeURIComponent(invoice.id)}/editar`}>
                            Editar
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                  {!visibleInvoices.length && (
                    <tr><td colSpan="12">No hay facturas para este mes o criterio de búsqueda.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="list-pagination">
          <button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>
            Anterior
          </button>
          <span>Página {pageCount ? page : 0} de {pageCount}</span>
          <button
            onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
            disabled={!pageCount || page >= pageCount}
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
};

export default FacturaCompraList;
