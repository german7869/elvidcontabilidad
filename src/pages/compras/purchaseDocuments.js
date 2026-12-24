export const documentCode = (document) => {
  if (document && typeof document === 'object') {
    return document.codigo ?? document.id ?? document.pk ?? '';
  }
  return document ?? '';
};

export const documentName = (document) => {
  if (!document || typeof document !== 'object') return String(document ?? '');
  return document.nombre || document.descripcion || String(document.codigo ?? '');
};

export const documentsFromResponse = (data) => {
  const documents = Array.isArray(data)
    ? data
    : Array.isArray(data?.results)
      ? data.results
      : null;
  if (!documents) throw new Error('El API de documentos no devolvió una lista.');
  return documents.filter((document) =>
    document && typeof document === 'object' && document.codigo !== undefined
  );
};

export const invoiceDocumentCode = (invoice) =>
  documentCode(invoice?.documentos ?? invoice?.documentos_id ?? '');

export const documentSriType = (document) => {
  if (!document || typeof document !== 'object') return '';
  const configuredType = document.tipo_comprobante_sri
    ?? document.tipo_comprobante
    ?? document.codigo_sri
    ?? document.cod_sri;
  const normalizedType = String(configuredType ?? '').trim();
  if (/^\d{2}$/.test(normalizedType)) {
    return normalizedType;
  }
  const code = String(document.codigo ?? '').trim();
  return /^\d{2}$/.test(code) ? code : '';
};
