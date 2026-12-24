import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import { documentCode, documentName, documentsFromResponse } from './purchaseDocuments';

const API_PATHS = {
  vouchers: '/compras/Retencion_list/',
  details: '/compras/Detalle_retencion_list/',
  purchases: '/compras/Factura_compra_list/',
  providers: '/compras/Proveedor_list/',
  documents: '/configuraciones/documento_list/',
  establishments: '/compras/Establecimiento_list/',
  retentionTypes: '/compras/Tipo_retencion_list/',
};

const rowsFromResponse = (data, name) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error(`El API de ${name} no devolvió una lista.`);
};

const fetchAllRows = async (path, name, normalize = (data) => rowsFromResponse(data, name)) => {
  const rows = [];
  let next = path;
  while (next) {
    const response = await axiosInstance.get(next);
    if (Array.isArray(response.data)) {
      rows.push(...normalize(response.data));
      break;
    }
    const pageRows = normalize(response.data);
    rows.push(...pageRows);
    next = response.data.next || '';
  }
  return rows;
};

const relationId = (value) => {
  if (value && typeof value === 'object') return value.id ?? value.codigo ?? value.pk ?? '';
  return value ?? '';
};

const marked = (value) => value === true || value === 1 ||
  ['1', 'true', 'si', 'sí', 'v'].includes(String(value ?? '').toLowerCase());

const dateValue = (value) => String(value ?? '').slice(0, 10);

const currency = (value) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(Number(value) || 0);

const RetencionesCompras = () => {
  const [vouchers, setVouchers] = useState([]);
  const [details, setDetails] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [providers, setProviders] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [establishments, setEstablishments] = useState([]);
  const [retentionTypes, setRetentionTypes] = useState([]);
  const [search, setSearch] = useState('');
  const [documentFilter, setDocumentFilter] = useState('');
  const [establishmentFilter, setEstablishmentFilter] = useState('');
  const [voidFilter, setVoidFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pageSize = 12;
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const [
          voucherRows,
          detailRows,
          purchaseRows,
          providerRows,
          documentRows,
          establishmentRows,
          retentionRows,
        ] = await Promise.all([
          fetchAllRows(API_PATHS.vouchers, 'comprobantes de retención'),
          fetchAllRows(API_PATHS.details, 'detalles de retención'),
          fetchAllRows(API_PATHS.purchases, 'compras'),
          fetchAllRows(API_PATHS.providers, 'proveedores'),
          fetchAllRows(API_PATHS.documents, 'documentos', documentsFromResponse),
          fetchAllRows(API_PATHS.establishments, 'establecimientos'),
          fetchAllRows(API_PATHS.retentionTypes, 'tipos de retención'),
        ]);
        if (!active) return;
        setVouchers(voucherRows);
        setDetails(detailRows);
        setPurchases(purchaseRows);
        setProviders(providerRows);
        setDocuments(documentRows);
        setEstablishments(establishmentRows);
        setRetentionTypes(retentionRows);
      } catch (requestError) {
        console.error('Error al cargar retenciones efectuadas de compras:', requestError);
        if (active) setError(`No se pudieron cargar las retenciones efectuadas. ${requestError.message || ''}`);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const data = useMemo(() => {
    const purchasesById = new Map(purchases.map((purchase) => [String(purchase.id), purchase]));
    const providersById = new Map(providers.map((provider) => [
      String(provider.codigo ?? provider.id),
      provider,
    ]));
    const documentsByCode = new Map(documents.map((document) => [String(documentCode(document)), document]));
    const retentionTypesByCode = new Map(retentionTypes.map((type) => [String(type.codigo ?? type.id), type]));
    const detailsByVoucher = new Map();
    details.forEach((detail) => {
      const voucherId = String(relationId(detail.retencion_id ?? detail.retencion));
      const rows = detailsByVoucher.get(voucherId) || [];
      rows.push(detail);
      detailsByVoucher.set(voucherId, rows);
    });

    return vouchers.map((voucher) => {
      const purchase = purchasesById.get(String(relationId(voucher.compra_id ?? voucher.compra)))
        || voucher.compra_id
        || voucher.compra
        || {};
      const documentRef = voucher.documentos_id ?? voucher.documentos;
      const code = String(documentRef && typeof documentRef === 'object'
        ? documentCode(documentRef)
        : relationId(documentRef));
      const document = documentRef && typeof documentRef === 'object'
        ? documentRef
        : documentsByCode.get(code);
      const purchaseNumber = String(purchase.numero_documento
        || [
          purchase.codigo_establecimiento,
          purchase.punto_emision,
          purchase.numero_secuencial ?? purchase.numero,
        ].filter(Boolean).join('-'));
      const receiptNumber = String(voucher.numero_documento ?? '');
      const establishment = receiptNumber.match(/^(\d{3})-/)?.[1]
        || purchaseNumber.match(/^(\d{3})-/)?.[1]
        || '';
      const voucherDetails = detailsByVoucher.get(String(voucher.id)) || [];
      const totalRetained = voucherDetails.reduce((sum, detail) => sum + (Number(detail.valor_retenido) || 0), 0);
      const detailSummaries = voucherDetails.map((detail) => {
        const typeCode = String(relationId(detail.tipo_retencion_id ?? detail.tipo_retencion));
        const retentionType = retentionTypesByCode.get(typeCode) || detail.tipo_retencion_id || {};
        const typeName = typeof retentionType === 'object'
          ? retentionType.nombre ?? retentionType.descripcion ?? retentionType.tipo_retencion ?? typeCode
          : typeCode;
        return {
          typeCode,
          typeName: String(typeName || typeCode),
          base: Number(detail.base_imponible) || 0,
          rate: Number(detail.porcentaje) || 0,
          amount: Number(detail.valor_retenido) || 0,
        };
      });
      const providerReference = purchase.proveedor_id ?? purchase.proveedor;
      const provider = providerReference && typeof providerReference === 'object'
        ? providerReference
        : providersById.get(String(relationId(providerReference)));
      const providerName = provider && typeof provider === 'object'
        ? provider.nombre ?? provider.razon_social ?? ''
        : '';
      return {
        ...voucher,
        date: dateValue(voucher.fecha_emision),
        documentCode: code,
        documentName: documentName(document) || code || 'Sin documento',
        establishment,
        receiptNumber,
        purchaseNumber,
        purchaseId: relationId(voucher.compra_id ?? voucher.compra),
        providerName: providerName || (typeof providerReference === 'string' ? providerReference : ''),
        authorization: voucher.autorizacion || '',
        isVoided: marked(voucher.anulado),
        totalRetained,
        detailSummaries,
      };
    }).sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
  }, [documents, details, providers, purchases, retentionTypes, vouchers]);

  const establishmentOptions = useMemo(() => {
    const codes = new Set(establishments.map((establishment) => String(establishment.codigo ?? '')).filter(Boolean));
    data.forEach((voucher) => {
      if (voucher.establishment) codes.add(voucher.establishment);
    });
    return [...codes].sort();
  }, [data, establishments]);

  const filteredVouchers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.filter((voucher) => {
      const matchesDocument = !documentFilter || voucher.documentCode === documentFilter;
      const matchesEstablishment = !establishmentFilter || voucher.establishment === establishmentFilter;
      const matchesVoid = voidFilter === 'all'
        || (voidFilter === 'voided' ? voucher.isVoided : !voucher.isVoided);
      const matchesDateFrom = !dateFrom || voucher.date >= dateFrom;
      const matchesDateTo = !dateTo || voucher.date <= dateTo;
      const matchesSearch = !query || [
        voucher.documentName,
        voucher.documentCode,
        voucher.establishment,
        voucher.receiptNumber,
        voucher.purchaseNumber,
        voucher.providerName,
        voucher.authorization,
        voucher.detailSummaries.map((detail) => `${detail.typeCode} ${detail.typeName}`).join(' '),
      ].some((value) => String(value ?? '').toLowerCase().includes(query));
      return matchesDocument && matchesEstablishment && matchesVoid
        && matchesDateFrom && matchesDateTo && matchesSearch;
    });
  }, [data, dateFrom, dateTo, documentFilter, establishmentFilter, search, voidFilter]);

  const pageCount = Math.ceil(filteredVouchers.length / pageSize);
  const visibleVouchers = filteredVouchers.slice((page - 1) * pageSize, page * pageSize);

  const resetPage = (update) => {
    update();
    setPage(1);
  };

  const exportExcel = () => {
    const voucherRows = filteredVouchers.map((voucher) => ({
      Fecha: voucher.date,
      Documento: voucher.documentName,
      Establecimiento: voucher.establishment,
      'Número retención': voucher.receiptNumber,
      'Compra asociada': voucher.purchaseNumber || voucher.purchaseId,
      Proveedor: voucher.providerName,
      Autorización: voucher.authorization,
      Anulada: voucher.isVoided ? 'Sí' : 'No',
      'Número de detalles': voucher.detailSummaries.length,
      'Total retenido': voucher.totalRetained,
    }));
    const detailRows = filteredVouchers.flatMap((voucher) => voucher.detailSummaries.map((detail) => ({
      'Número retención': voucher.receiptNumber,
      Documento: voucher.documentName,
      Fecha: voucher.date,
      'Tipo de retención': detail.typeCode,
      Descripción: detail.typeName,
      'Base imponible': detail.base,
      Porcentaje: detail.rate,
      'Valor retenido': detail.amount,
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(voucherRows), 'Retenciones');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(detailRows), 'Detalle retenciones');
    XLSX.writeFile(workbook, `retenciones_efectuadas_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportPdf = () => {
    const pdf = new jsPDF({ orientation: 'landscape' });
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const columns = [
      { title: 'Fecha', width: 22, value: (row) => row.date },
      { title: 'Documento', width: 40, value: (row) => row.documentName },
      { title: 'Estab.', width: 18, value: (row) => row.establishment || '—' },
      { title: 'N° retención', width: 34, value: (row) => row.receiptNumber || '—' },
      { title: 'Compra asociada', width: 34, value: (row) => row.purchaseNumber || String(row.purchaseId || '—') },
      { title: 'Autorización', width: 62, value: (row) => row.authorization || '—' },
      { title: 'Anulada', width: 20, value: (row) => row.isVoided ? 'Sí' : 'No' },
      { title: 'Total retenido', width: 34, value: (row) => currency(row.totalRetained) },
    ];
    const tableWidth = columns.reduce((sum, column) => sum + column.width, 0);
    let y = 12;
    pdf.setFontSize(15);
    pdf.text('Retenciones efectuadas en compras', margin, y);
    y += 7;
    pdf.setFontSize(8);
    pdf.text(`Generado: ${new Date().toLocaleDateString('es-EC')} | Registros: ${filteredVouchers.length}`, margin, y);
    y += 7;

    const drawHeader = () => {
      pdf.setFillColor(29, 78, 64);
      pdf.rect(margin, y, tableWidth, 8, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(7);
      let x = margin;
      columns.forEach((column) => {
        pdf.text(column.title, x + 1, y + 5.5);
        x += column.width;
      });
      pdf.setTextColor(0, 0, 0);
      y += 8;
    };
    drawHeader();

    if (!filteredVouchers.length) {
      pdf.text('No hay retenciones para los filtros seleccionados.', margin, y + 6);
    }

    filteredVouchers.forEach((voucher, rowIndex) => {
      const cells = columns.map((column) =>
        pdf.splitTextToSize(String(column.value(voucher) ?? ''), column.width - 2)
      );
      const rowHeight = Math.max(8, ...cells.map((lines) => lines.length * 3.5 + 3));
      if (y + rowHeight > pageHeight - margin) {
        pdf.addPage();
        y = 12;
        drawHeader();
      }
      if (rowIndex % 2 === 1) {
        pdf.setFillColor(242, 247, 244);
        pdf.rect(margin, y, tableWidth, rowHeight, 'F');
      }
      pdf.setDrawColor(210, 220, 214);
      pdf.rect(margin, y, tableWidth, rowHeight);
      let x = margin;
      cells.forEach((lines, index) => {
        pdf.rect(x, y, columns[index].width, rowHeight);
        pdf.text(lines, x + 1, y + 4.5);
        x += columns[index].width;
      });
      y += rowHeight;
    });

    pdf.save(`retenciones_efectuadas_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const customButtons = [
    { label: 'PDF', onClick: exportPdf, icono: 'FaFilePdf' },
    { label: 'Excel', onClick: exportExcel, icono: 'FaRegFileExcel' },
  ];

  return (
    <div className="app">
      <div className="container">
        <Header2 titulo="Retenciones efectuadas en compras" opcionesmenu={[]} customButtons={customButtons} />
        {error && <div className="error" role="alert">{error}</div>}
        <div className="search-filtro">
          <label htmlFor="retention-search">Buscar</label>
          <input
            id="retention-search"
            type="search"
            value={search}
            placeholder="Documento, número, compra o autorización..."
            onChange={(event) => resetPage(() => setSearch(event.target.value))}
          />
          <label htmlFor="retention-document-filter">Documento</label>
          <select
            id="retention-document-filter"
            value={documentFilter}
            onChange={(event) => resetPage(() => setDocumentFilter(event.target.value))}
          >
            <option value="">Todos</option>
            {documents.map((document) => (
              <option key={documentCode(document)} value={String(documentCode(document))}>
                {documentName(document)}
              </option>
            ))}
          </select>
          <label htmlFor="retention-establishment-filter">Establecimiento</label>
          <select
            id="retention-establishment-filter"
            value={establishmentFilter}
            onChange={(event) => resetPage(() => setEstablishmentFilter(event.target.value))}
          >
            <option value="">Todos</option>
            {establishmentOptions.map((code) => <option key={code} value={code}>{code}</option>)}
          </select>
          <label htmlFor="retention-void-filter">Anuladas</label>
          <select
            id="retention-void-filter"
            value={voidFilter}
            onChange={(event) => resetPage(() => setVoidFilter(event.target.value))}
          >
            <option value="all">Todas</option>
            <option value="voided">Solo anuladas</option>
            <option value="active">No anuladas</option>
          </select>
          <label htmlFor="retention-date-from">Desde</label>
          <input
            id="retention-date-from"
            type="date"
            value={dateFrom}
            onChange={(event) => resetPage(() => setDateFrom(event.target.value))}
          />
          <label htmlFor="retention-date-to">Hasta</label>
          <input
            id="retention-date-to"
            type="date"
            value={dateTo}
            onChange={(event) => resetPage(() => setDateTo(event.target.value))}
          />
        </div>

        {loading ? <p role="status">Cargando retenciones efectuadas...</p> : (
          <div className="table-responsive">
            <table className="plan-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Documento</th>
                  <th>Establecimiento</th>
                  <th>Número retención</th>
                  <th>Compra asociada</th>
                  <th>Proveedor</th>
                  <th>Autorización</th>
                  <th>Detalles</th>
                  <th>Total retenido</th>
                  <th>Anulada</th>
                  <th>Revisar</th>
                </tr>
              </thead>
              <tbody>
                {visibleVouchers.map((voucher) => (
                  <React.Fragment key={voucher.id}>
                    <tr>
                      <td>{voucher.date || '—'}</td>
                      <td>{voucher.documentName}</td>
                      <td>{voucher.establishment || '—'}</td>
                      <td>{voucher.receiptNumber || '—'}</td>
                      <td>{voucher.purchaseNumber || voucher.purchaseId || '—'}</td>
                      <td>{voucher.providerName || '—'}</td>
                      <td>{voucher.authorization || '—'}</td>
                      <td>{voucher.detailSummaries.length}</td>
                      <td>{currency(voucher.totalRetained)}</td>
                      <td>{voucher.isVoided ? 'Sí' : 'No'}</td>
                      <td>
                        <button
                          className="action-button"
                          type="button"
                          aria-expanded={Boolean(expanded[voucher.id])}
                          onClick={() => setExpanded((current) => ({ ...current, [voucher.id]: !current[voucher.id] }))}
                        >
                          {expanded[voucher.id] ? 'Ocultar' : 'Ver detalle'}
                        </button>
                      </td>
                    </tr>
                    {expanded[voucher.id] && (
                      <tr>
                        <td colSpan="11">
                          {!voucher.detailSummaries.length ? 'El comprobante no tiene detalles registrados.' : (
                            <table className="plan-table">
                              <thead>
                                <tr><th>Tipo</th><th>Descripción</th><th>Base imponible</th><th>Porcentaje</th><th>Valor retenido</th></tr>
                              </thead>
                              <tbody>
                                {voucher.detailSummaries.map((detail, index) => (
                                  <tr key={`${detail.typeCode}-${detail.rate}-${index}`}>
                                    <td>{detail.typeCode}</td>
                                    <td>{detail.typeName}</td>
                                    <td>{currency(detail.base)}</td>
                                    <td>{detail.rate}%</td>
                                    <td>{currency(detail.amount)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
                {!visibleVouchers.length && (
                  <tr><td colSpan="11">No hay retenciones para los filtros seleccionados.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="list-pagination">
          <button onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
            Anterior
          </button>
          <span>Página {pageCount ? page : 0} de {pageCount} · {filteredVouchers.length} comprobante(s)</span>
          <button onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={!pageCount || page >= pageCount}>
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
};

export default RetencionesCompras;
