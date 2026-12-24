import React, { useEffect, useMemo, useState } from 'react';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import { documentCode, documentName, documentsFromResponse } from './purchaseDocuments';

const invoicePath = '/compras/Factura_compra_list/';
const providerPath = '/compras/Proveedor_list/';
const documentsPath = '/configuraciones/documento_list/';
const sustentoPath = '/compras/Sustento_tributario_list/';

const rowsFromResponse = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error('El API no devolvió una lista.');
};

const parseNumber = (value, label, line) => {
  const normalized = String(value ?? '').trim().replace(',', '.');
  const parsed = Number(normalized);
  if (!normalized || !Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`Línea ${line}: el valor de ${label} no es válido.`);
  }
  return parsed;
};

const parseSRIFile = (text) => {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) throw new Error('El TXT no contiene comprobantes.');

  const headers = lines[0].split('\t').map((header) => header.trim().toUpperCase());
  const requiredHeaders = [
    'RUC_EMISOR',
    'RAZON_SOCIAL_EMISOR',
    'TIPO_COMPROBANTE',
    'SERIE_COMPROBANTE',
    'CLAVE_ACCESO',
    'FECHA_AUTORIZACION',
    'FECHA_EMISION',
    'IDENTIFICACION_RECEPTOR',
    'VALOR_SIN_IMPUESTOS',
    'IVA',
    'IMPORTE_TOTAL',
  ];
  const missingHeaders = requiredHeaders.filter((header) => !headers.includes(header));
  if (missingHeaders.length) {
    throw new Error(`El TXT no tiene las columnas esperadas: ${missingHeaders.join(', ')}.`);
  }

  const column = Object.fromEntries(headers.map((header, index) => [header, index]));
  return lines.slice(1).map((line, index) => {
    const lineNumber = index + 2;
    const cells = line.split('\t');
    const value = (name) => String(cells[column[name]] || '').trim();
    const dateParts = value('FECHA_EMISION').split('/');
    if (dateParts.length !== 3 || !dateParts.every((part) => /^\d+$/.test(part))) {
      throw new Error(`Línea ${lineNumber}: fecha de emisión inválida.`);
    }

    const [day, month, year] = dateParts;
    const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (
      Number.isNaN(parsedDate.getTime())
      || parsedDate.getUTCFullYear() !== Number(year)
      || parsedDate.getUTCMonth() + 1 !== Number(month)
      || parsedDate.getUTCDate() !== Number(day)
    ) {
      throw new Error(`Línea ${lineNumber}: fecha de emisión inválida.`);
    }
    const series = value('SERIE_COMPROBANTE').split('-');
    if (series.length !== 3 || series.some((part) => !/^\d+$/.test(part))) {
      throw new Error(`Línea ${lineNumber}: serie de comprobante inválida.`);
    }

    const kind = value('TIPO_COMPROBANTE');
    const record = {
      line: lineNumber,
      ruc: value('RUC_EMISOR'),
      supplierName: value('RAZON_SOCIAL_EMISOR'),
      type: kind,
      claveAcceso: value('CLAVE_ACCESO'),
      authorizationDate: value('FECHA_AUTORIZACION'),
      date,
      recipientId: value('IDENTIFICACION_RECEPTOR'),
      series,
      base: parseNumber(value('VALOR_SIN_IMPUESTOS'), 'VALOR_SIN_IMPUESTOS', lineNumber),
      vat: parseNumber(value('IVA'), 'IVA', lineNumber),
      total: parseNumber(value('IMPORTE_TOTAL'), 'IMPORTE_TOTAL', lineNumber),
    };

    if (!record.ruc || !record.supplierName || !record.claveAcceso) {
      throw new Error(`Línea ${lineNumber}: faltan datos del emisor o la clave de acceso.`);
    }
    if (!/^factura$/i.test(kind)) {
      record.validationError = `Tipo de comprobante no importable: ${kind}.`;
    }
    return record;
  });
};

const relationValue = (value) => {
  if (value && typeof value === 'object') return value.codigo || value.ruc || value.id || '';
  return value ?? '';
};

const fileText = async (file) => {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const hasUtf8Bom = bytes.slice(0, 3).join(',') === '239,187,191';
  if (hasUtf8Bom) return new TextDecoder('utf-8').decode(buffer);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
};

const dateToday = () => new Date().toISOString().slice(0, 10);
const makeDuplicateKey = (ruc, date, series) => `${ruc}|${date}|${series.join('-')}`;
const getApiErrorMessage = (requestError) => {
  const responseData = requestError.response?.data;
  if (typeof responseData === 'string') return responseData;
  if (responseData?.detail) return responseData.detail;
  if (responseData) return JSON.stringify(responseData);
  return requestError.message || 'Error desconocido del backend.';
};

const ImportarComprasSRI = () => {
  const [providers, setProviders] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [sustentos, setSustentos] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [rows, setRows] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState('');
  const [selectedSustento, setSelectedSustento] = useState('');
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [referenceDataError, setReferenceDataError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadReferenceData = async () => {
      try {
        const [providerResponse, invoiceResponse, documentResponse, sustentoResponse] = await Promise.all([
          axiosInstance.get(providerPath),
          axiosInstance.get(invoicePath),
          axiosInstance.get(documentsPath),
          axiosInstance.get(sustentoPath),
        ]);
        const documentRecords = documentsFromResponse(documentResponse.data);
        if (!documentRecords.length) {
          throw new Error('No hay documentos configurados disponibles para seleccionar.');
        }
        setProviders(rowsFromResponse(providerResponse.data));
        setInvoices(rowsFromResponse(invoiceResponse.data));
        setDocuments(documentRecords);
        setSustentos(rowsFromResponse(sustentoResponse.data));
      } catch (requestError) {
        console.error('Error al preparar importación SRI:', requestError);
        setReferenceDataError(`No se pudieron cargar proveedores, documentos o compras existentes para validar el TXT. ${getApiErrorMessage(requestError)}`);
      } finally {
        setLoading(false);
      }
    };
    loadReferenceData();
  }, []);

  const providersByRuc = useMemo(() => new Map(
    providers.flatMap((provider) => [
      [String(provider.ruc || ''), provider],
      [String(provider.codigo || ''), provider],
    ])
  ), [providers]);

  const existingKeys = useMemo(() => {
    const providerCodeToRuc = new Map(
      providers.map((provider) => [String(provider.codigo), String(provider.ruc || provider.codigo)])
    );
    return new Set(invoices.map((invoice) => {
      const providerId = String(relationValue(invoice.proveedor_id ?? invoice.proveedor));
      const ruc = providerCodeToRuc.get(providerId) || providerId;
      const savedSeries = String(invoice.numero_documento || '').split('-');
      const series = savedSeries.length === 3 && savedSeries.every(Boolean)
        ? savedSeries
        : [
          invoice.codigo_establecimiento,
          invoice.punto_emision,
          invoice.numero_secuencial || String(invoice.numero || '').padStart(9, '0'),
        ];
      return makeDuplicateKey(
        ruc,
        String(invoice.fecha_compra ?? invoice.fecha_emision ?? '').slice(0, 10),
        series
      );
    }));
  }, [invoices, providers]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setError('');
    setSuccess('');
    setRows([]);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.txt')) {
      setError('Selecciona el archivo TXT descargado del SRI.');
      return;
    }
    try {
      setRows(parseSRIFile(await fileText(file)).map((row) => ({ ...row, status: 'Pendiente' })));
    } catch (parseError) {
      setError(parseError.message || 'No se pudo leer el archivo TXT.');
    }
  };

  const importInvoices = async () => {
    setError('');
    setSuccess('');
    if (!selectedDocument || !selectedSustento) {
      setError('Selecciona el documento y el sustento tributario configurados.');
      return;
    }

    setImporting(true);
    let importedCount = 0;
    try {
      for (let index = 0; index < rows.length; index += 1) {
        const row = rows[index];
        if (row.status !== 'Pendiente') continue;
        const provider = providersByRuc.get(row.ruc);
        const duplicateKey = makeDuplicateKey(row.ruc, row.date, row.series);
        let rowError = row.validationError;
        if (!rowError && !provider) rowError = `Proveedor ${row.ruc} no registrado.`;
        if (!rowError && existingKeys.has(duplicateKey)) rowError = 'La factura ya está registrada.';

        if (rowError) {
          setRows((current) => current.map((item, rowIndex) =>
            rowIndex === index ? { ...item, status: rowError } : item
          ));
          continue;
        }

        const payload = {
          fecha_compra: row.date,
          fecha_registro: dateToday(),
          usuario: 'ADMS',
          documentos: selectedDocument,
          cod_sustento: selectedSustento,
          numero_documento: row.series.join('-'),
          autorizacion: row.claveAcceso,
          proveedor: provider.codigo,
          subtotal: row.base,
          descuentos: 0,
          iva: row.vat,
          total_compra: row.total,
          observaciones: `Importada SRI. Clave: ${row.claveAcceso}. Autorización: ${row.authorizationDate}`.slice(0, 150),
          retencion_fuente: 0,
          retencion_iva: 0,
          pagos_registrados: 0,
          neto_luego_retenciones: row.total,
          saldo_por_pagar: row.total,
          estado_compra: 'borrador',
          estado_retencion: '',
          anulado: false,
        };

        try {
          const response = await axiosInstance.post(invoicePath, payload);
          importedCount += 1;
          existingKeys.add(duplicateKey);
          setRows((current) => current.map((item, rowIndex) =>
            rowIndex === index ? { ...item, status: `Registrada (#${response.data?.id || 'OK'})` } : item
          ));
        } catch (requestError) {
          console.error(`Error al importar comprobante de la línea ${row.line}:`, requestError);
          setRows((current) => current.map((item, rowIndex) =>
            rowIndex === index ? { ...item, status: `Error: ${getApiErrorMessage(requestError)}` } : item
          ));
        }
      }
      setSuccess(`Importación terminada: ${importedCount} de ${rows.length} facturas registradas.`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="app">
      <div className="container">
        <Header2
          titulo="Importar compras desde el SRI"
          opcionesmenu={[
            { id: 'new-purchase', path: '/compras/nuevo', name: 'Nueva factura', icono: 'FaPlusSquare' },
            { id: 'purchase-list', path: '/compras', name: 'Volver a compras', icono: '' },
          ]}
          customButtons={[]}
        />
        {error && <div className="error" role="alert">{error}</div>}
        {referenceDataError && <div className="error" role="alert">{referenceDataError}</div>}
        {success && <div className="tax-report-note" role="status">{success}</div>}

        <div className="consultar-content sri-import">
          <p>Selecciona el TXT de comprobantes recibidos descargado del SRI. Se registrará una cabecera por cada factura; este archivo no contiene líneas de productos.</p>
          <div className="search-filtro">
            <label htmlFor="sri-file">Archivo TXT</label>
            <input id="sri-file" type="file" accept=".txt,text/plain" onChange={handleFile} />
          </div>
          <div className="purchase-form-grid">
            <div className="form-group">
              <label htmlFor="sri-purchase-document">Documento *</label>
              <select
                id="sri-purchase-document"
                value={selectedDocument}
                onChange={(event) => setSelectedDocument(event.target.value)}
                required
              >
                <option value="">Selecciona documento</option>
                {documents.map((document) => {
                  const value = documentCode(document);
                  return <option key={value} value={value}>{documentName(document) || value}</option>;
                })}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="sri-purchase-sustento">Sustento tributario *</label>
              <select
                id="sri-purchase-sustento"
                value={selectedSustento}
                onChange={(event) => setSelectedSustento(event.target.value)}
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
          </div>

          <p className="tax-report-note">
            Para importarlas, el proveedor debe existir. Si el registro solo trae IVA mayor a cero, la base completa se asigna a base gravada; si el IVA es cero, se asigna a base 0%. El archivo no permite separar bases mixtas.
          </p>

          {loading && <p>Cargando proveedores y facturas existentes...</p>}
          {!!rows.length && (
            <>
              <div className="table-responsive">
                <table className="plan-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>RUC / proveedor</th>
                      <th>Comprobante</th>
                      <th>Base</th>
                      <th>IVA</th>
                      <th>Total</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.claveAcceso}>
                        <td>{row.date}</td>
                        <td>{row.ruc} — {row.supplierName}</td>
                        <td>{row.series.join('-')}</td>
                        <td>{row.base.toFixed(2)}</td>
                        <td>{row.vat.toFixed(2)}</td>
                        <td>{row.total.toFixed(2)}</td>
                        <td>{row.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                className="action-button button_opcion"
                type="button"
                onClick={importInvoices}
                disabled={loading || importing || !!referenceDataError || !providers.length || !selectedDocument || !selectedSustento || !rows.some((row) => row.status === 'Pendiente')}
              >
                {importing ? 'Registrando facturas...' : 'Registrar cabeceras de compra'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImportarComprasSRI;
