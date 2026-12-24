import React, { useEffect, useState } from 'react';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import { documentsFromResponse } from '../compras/purchaseDocuments';

const DOCUMENTS_PATH = '/configuraciones/documento_list/';

const fields = [
  { name: 'codigo', label: 'Código', maxLength: 5 },
  { name: 'nombre', label: 'Nombre', maxLength: 50 },
  { name: 'numero', label: 'Número', type: 'number' },
  { name: 'formato', label: 'Formato', maxLength: 20 },
  { name: 'modulo', label: 'Módulo', maxLength: 3 },
  { name: 'cheque', label: 'Cheque', maxLength: 1 },
  { name: 'mov_proveedor', label: 'Movimiento proveedor', maxLength: 1 },
  { name: 'mov_cliente', label: 'Movimiento cliente', maxLength: 1 },
  { name: 'mov_producto', label: 'Movimiento producto', maxLength: 1 },
  { name: 'mov_banco', label: 'Movimiento banco', maxLength: 1 },
  { name: 'doc_referencia', label: 'Documento referencia', maxLength: 5 },
  { name: 'cod_establecimiento', label: 'Código establecimiento', maxLength: 3 },
  { name: 'pun_emision', label: 'Punto de emisión', maxLength: 3 },
  { name: 'num_lineas', label: 'Número de líneas', type: 'number' },
];

const emptyDocument = () => ({
  ...Object.fromEntries(fields.map(({ name }) => [name, ''])),
  documento_con: '',
});

const errorMessage = (error) => {
  const data = error.response?.data;
  if (data && typeof data === 'object') {
    return Object.entries(data).map(([field, messages]) =>
      `${field}: ${Array.isArray(messages) ? messages.join(', ') : String(messages)}`
    ).join(' ');
  }
  return typeof data === 'string' && !data.includes('<html')
    ? data
    : error.message || 'Error desconocido.';
};

const Documentos = () => {
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState(null);
  const [editingCode, setEditingCode] = useState(null);
  const pageSize = 10;

  useEffect(() => {
    let active = true;
    axiosInstance.get(DOCUMENTS_PATH)
      .then((response) => {
        const rows = documentsFromResponse(response.data);
        if (active) setDocuments(rows);
      })
      .catch((requestError) => {
        console.error('Error al cargar documentos:', requestError);
        if (active) setError(`No se pudieron cargar los documentos. ${errorMessage(requestError)}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filteredDocuments = documents.filter((document) =>
    [document.codigo, document.nombre, document.documento_con].some((value) =>
      String(value ?? '').toLowerCase().includes(search.trim().toLowerCase())
    )
  );
  const pageCount = Math.ceil(filteredDocuments.length / pageSize);
  const visibleDocuments = filteredDocuments.slice((page - 1) * pageSize, page * pageSize);

  const openForm = (document) => {
    setError('');
    setNotice('');
    setEditingCode(document ? String(document.codigo) : null);
    setDraft(document
      ? Object.fromEntries(Object.keys(emptyDocument()).map((key) => [key, String(document[key] ?? '')]))
      : emptyDocument());
  };

  const saveDocument = async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(
      Object.entries(draft).map(([key, value]) => [key, value.trim()])
    );
    if (Object.values(payload).some((value) => !value)) {
      setError('Completa todos los campos del documento.');
      return;
    }
    const existing = documents.find((document) => String(document.codigo) === editingCode);
    const preservesExistingReference = editingCode !== null
      && payload.documento_con === String(existing?.documento_con ?? '');
    if (!preservesExistingReference && payload.documento_con !== payload.codigo &&
      !documents.some((document) => String(document.codigo) === payload.documento_con)) {
      setError('El documento contable debe ser un código de documento existente o el mismo código del documento.');
      return;
    }
    for (const key of ['numero', 'num_lineas']) {
      const value = Number(payload[key]);
      if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647) {
        setError('Número y número de líneas deben ser enteros válidos.');
        return;
      }
      payload[key] = value;
    }

    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (editingCode !== null) {
        await axiosInstance.patch(`${DOCUMENTS_PATH}${encodeURIComponent(editingCode)}/`, payload);
      } else {
        await axiosInstance.post(DOCUMENTS_PATH, payload);
      }
    } catch (requestError) {
      console.error('Error al guardar documento:', requestError);
      setError(`No se pudo guardar el documento. ${errorMessage(requestError)}`);
      setSaving(false);
      return;
    }

    setDraft(null);
    setNotice('Documento guardado.');
    try {
      const response = await axiosInstance.get(DOCUMENTS_PATH);
      setDocuments(documentsFromResponse(response.data));
      setPage(1);
    } catch (requestError) {
      console.error('Error al actualizar documentos:', requestError);
      setError(`El documento se guardó, pero no se pudo actualizar la lista. ${errorMessage(requestError)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="app">
      <div className="container">
        <Header2
          titulo="Documentos"
          opcionesmenu={[]}
          customButtons={saving ? [] : [{ label: 'Nuevo', icono: 'FaPlusSquare', onClick: () => openForm(null) }]}
        />
        {error && <div className="error" role="alert">{error}</div>}
        {notice && <div className="tax-report-note" role="status">{notice}</div>}

        {draft && (
          <form className="form-container" onSubmit={saveDocument}>
            <h2>{editingCode === null ? 'Nuevo documento' : `Editar documento ${editingCode}`}</h2>
            <div className="purchase-form-grid">
              {fields.map((field) => (
                <div className="form-group" key={field.name}>
                  <label htmlFor={`document-${field.name}`}>{field.label} *</label>
                  <input
                    id={`document-${field.name}`}
                    type={field.type || 'text'}
                    value={draft[field.name]}
                    maxLength={field.maxLength}
                    step={field.type === 'number' ? '1' : undefined}
                    min={field.type === 'number' ? '-2147483648' : undefined}
                    max={field.type === 'number' ? '2147483647' : undefined}
                    disabled={saving || (field.name === 'codigo' && editingCode !== null)}
                    required
                    onChange={(event) => setDraft((current) => ({ ...current, [field.name]: event.target.value }))}
                  />
                </div>
              ))}
              <div className="form-group">
                <label htmlFor="document-documento_con">Documento contable *</label>
                <input
                  id="document-documento_con"
                  list="document-accounting-options"
                  value={draft.documento_con}
                  maxLength={5}
                  disabled={saving}
                  required
                  onChange={(event) => setDraft((current) => ({ ...current, documento_con: event.target.value }))}
                />
                <datalist id="document-accounting-options">
                  {documents.map((document) => (
                    <option key={document.codigo} value={document.codigo}>{document.nombre}</option>
                  ))}
                </datalist>
                <small>Código del documento que se usará para generar el asiento contable.</small>
              </div>
            </div>
            <div className="purchase-form-actions">
              <button type="button" className="action-button" disabled={saving} onClick={() => setDraft(null)}>
                Cancelar
              </button>
              <button type="submit" className="action-button button_opcion" disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar documento'}
              </button>
            </div>
          </form>
        )}

        <div className="consultar-content">
          <div className="search-filtro">
            <label htmlFor="document-search">Buscar</label>
            <input
              id="document-search"
              type="search"
              value={search}
              placeholder="Código, nombre o documento contable..."
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          {loading ? <p role="status">Cargando documentos...</p> : (
            <div className="table-responsive">
              <table className="plan-table">
                <thead>
                  <tr><th>Código</th><th>Nombre</th><th>Documento contable</th><th>Opciones</th></tr>
                </thead>
                <tbody>
                  {visibleDocuments.map((document) => (
                    <tr key={document.codigo}>
                      <td>{document.codigo}</td>
                      <td>{document.nombre}</td>
                      <td>{document.documento_con || '—'}</td>
                      <td>
                        <button type="button" className="action-button edit" disabled={saving} onClick={() => openForm(document)}>
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!visibleDocuments.length && (
                    <tr><td colSpan="4">No hay documentos para mostrar.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="list-pagination">
          <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>
            Anterior
          </button>
          <span>Página {pageCount ? page : 0} de {pageCount}</span>
          <button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={!pageCount || page >= pageCount}>
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
};

export default Documentos;
