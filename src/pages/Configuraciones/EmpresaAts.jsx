import React, { useEffect, useState } from 'react';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

const API_PATHS = {
  companies: '/compras/Empresa_list/',
  establishments: '/compras/Establecimiento_list/',
};

const rowsFromResponse = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error('El API no devolvió una lista.');
};

const emptyCompany = () => ({
  ruc: '',
  razon_social: '',
  actividad_economica: '',
  tipo_contribuyente: '',
});

const emptyEstablishment = () => ({
  codigo: '',
  direccion: '',
  telefono: '',
  activo: true,
});

const relationId = (value) => {
  if (value && typeof value === 'object') return value.id ?? value.pk ?? '';
  return value ?? '';
};

const isEstablishmentActive = (value) =>
  !['0', 'false', 'f', 'no'].includes(String(value ?? true).toLowerCase());

const errorMessage = (error) => {
  const data = error.response?.data;
  if (data && typeof data === 'object') {
    return Object.entries(data)
      .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
      .join(' ');
  }
  return typeof data === 'string' ? data : error.message || 'Error desconocido.';
};

const EmpresaAts = () => {
  const [companies, setCompanies] = useState([]);
  const [establishments, setEstablishments] = useState([]);
  const [company, setCompany] = useState(emptyCompany);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [establishmentRows, setEstablishmentRows] = useState([emptyEstablishment()]);
  const [loading, setLoading] = useState(true);
  const [savingCompany, setSavingCompany] = useState(false);
  const [savingEstablishments, setSavingEstablishments] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [companyResponse, establishmentResponse] = await Promise.all([
        axiosInstance.get(API_PATHS.companies),
        axiosInstance.get(API_PATHS.establishments),
      ]);
      const companyRows = rowsFromResponse(companyResponse.data);
      setCompanies(companyRows);
      setEstablishments(rowsFromResponse(establishmentResponse.data));
      setSelectedCompany((current) => (
        companyRows.some((item) => String(item.id) === String(current))
          ? current
          : String(companyRows[0]?.id ?? '')
      ));
    } catch (requestError) {
      console.error('Error al cargar empresas y establecimientos ATS:', requestError);
      setError(`No se pudieron cargar empresas y establecimientos. ${errorMessage(requestError)}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const saveCompany = async (event) => {
    event.preventDefault();
    setSavingCompany(true);
    setError('');
    setNotice('');
    try {
      const response = await axiosInstance.post(API_PATHS.companies, {
        ruc: company.ruc.trim(),
        razon_social: company.razon_social.trim(),
        actividad_economica: company.actividad_economica.trim(),
        tipo_contribuyente: company.tipo_contribuyente.trim(),
      });
      if (!response.data?.id) {
        throw new Error('La empresa se creó, pero el API no devolvió su identificador.');
      }
      setSelectedCompany(String(response.data.id));
      setCompany(emptyCompany());
      setNotice(`Empresa ${response.data.razon_social || response.data.ruc} registrada.`);
      await loadData();
      setSelectedCompany(String(response.data.id));
    } catch (requestError) {
      console.error('Error al registrar empresa ATS:', requestError);
      setError(`No se pudo registrar la empresa. ${errorMessage(requestError)}`);
    } finally {
      setSavingCompany(false);
    }
  };

  const updateEstablishment = (index, event) => {
    const { name, value, checked, type } = event.target;
    setEstablishmentRows((current) => current.map((row, rowIndex) => (
      rowIndex === index
        ? { ...row, [name]: type === 'checkbox' ? checked : value }
        : row
    )));
  };

  const saveEstablishments = async (event) => {
    event.preventDefault();
    setSavingEstablishments(true);
    setError('');
    setNotice('');
    let saved = 0;
    try {
      const pendingRows = establishmentRows.filter((row) => row.codigo.trim());
      if (!pendingRows.length) throw new Error('Agrega al menos un código de establecimiento.');
      for (const [index, row] of pendingRows.entries()) {
        try {
          await axiosInstance.post(API_PATHS.establishments, {
            empresa_id: Number(selectedCompany),
            codigo: row.codigo.trim(),
            direccion: row.direccion.trim(),
            telefono: row.telefono.trim(),
            activo: row.activo,
          });
          saved += 1;
        } catch (requestError) {
          throw new Error(`Se registraron ${saved} establecimientos; falló el registro ${index + 1}. ${errorMessage(requestError)}`);
        }
      }
      setEstablishmentRows([emptyEstablishment()]);
      setNotice(`Se registraron ${saved} establecimiento(s) para la empresa seleccionada.`);
      await loadData();
    } catch (requestError) {
      console.error('Error al registrar establecimientos ATS:', requestError);
      setError(requestError.message || errorMessage(requestError));
    } finally {
      setSavingEstablishments(false);
    }
  };

  const selectedEstablishments = establishments.filter((item) =>
    String(relationId(item.empresa_id ?? item.empresa)) === String(selectedCompany)
  );
  const selectedCompanyRecord = companies.find((item) => String(item.id) === String(selectedCompany));

  return (
    <div className="app">
      <div className="container">
        <Header2 titulo="Empresa y establecimientos para ATS" opcionesmenu={[]} customButtons={[]} />
        {error && <div className="error" role="alert">{error}</div>}
        {notice && <div className="tax-report-note" role="status">{notice}</div>}
        {loading ? <p role="status">Cargando empresas...</p> : (
          <>
            <section className="tax-report-section">
              <h2>Registrar empresa</h2>
              <form className="purchase-form-grid" onSubmit={saveCompany}>
                <label className="form-group">
                  RUC *
                  <input
                    value={company.ruc}
                    onChange={(event) => setCompany((current) => ({ ...current, ruc: event.target.value.replace(/\D/g, '').slice(0, 13) }))}
                    inputMode="numeric"
                    maxLength={13}
                    pattern="\d{13}"
                    title="Ingresa los 13 dígitos del RUC"
                    required
                  />
                </label>
                <label className="form-group">
                  Razón social *
                  <input
                    value={company.razon_social}
                    onChange={(event) => setCompany((current) => ({ ...current, razon_social: event.target.value }))}
                    maxLength={255}
                    required
                  />
                </label>
                <label className="form-group">
                  Actividad económica
                  <input
                    value={company.actividad_economica}
                    onChange={(event) => setCompany((current) => ({ ...current, actividad_economica: event.target.value }))}
                    maxLength={255}
                  />
                </label>
                <label className="form-group">
                  Tipo de contribuyente
                  <input
                    value={company.tipo_contribuyente}
                    onChange={(event) => setCompany((current) => ({ ...current, tipo_contribuyente: event.target.value }))}
                    maxLength={100}
                  />
                </label>
                <button className="action-button button_opcion" type="submit" disabled={savingCompany}>
                  {savingCompany ? 'Guardando...' : 'Registrar empresa'}
                </button>
              </form>
            </section>

            <section className="tax-report-section">
              <h2>Establecimientos de la empresa</h2>
              <label className="form-group">
                Empresa
                <select value={selectedCompany} onChange={(event) => setSelectedCompany(event.target.value)} required>
                  <option value="">Selecciona empresa</option>
                  {companies.map((item) => (
                    <option key={item.id} value={item.id}>{item.razon_social} — {item.ruc}</option>
                  ))}
                </select>
              </label>
              {!companies.length && <p>No hay empresas registradas. Registra una para agregar establecimientos.</p>}
              {!!selectedCompany && (
                <>
                  <form onSubmit={saveEstablishments}>
                    {establishmentRows.map((row, index) => (
                      <fieldset className="purchase-detail-row" key={`establishment-${index}`}>
                        <legend>Establecimiento {index + 1}</legend>
                        <div className="purchase-form-grid">
                          <label className="form-group">
                            Código (3 dígitos) *
                            <input name="codigo" value={row.codigo} onChange={(event) => updateEstablishment(index, event)} inputMode="numeric" maxLength={3} pattern="\d{3}" required />
                          </label>
                          <label className="form-group">
                            Dirección
                            <input name="direccion" value={row.direccion} onChange={(event) => updateEstablishment(index, event)} maxLength={255} />
                          </label>
                          <label className="form-group">
                            Teléfono
                            <input name="telefono" value={row.telefono} onChange={(event) => updateEstablishment(index, event)} maxLength={20} />
                          </label>
                          <label className="form-group">
                            Activo
                            <input name="activo" type="checkbox" checked={row.activo} onChange={(event) => updateEstablishment(index, event)} />
                          </label>
                          {establishmentRows.length > 1 && (
                            <button type="button" className="action-button" onClick={() => setEstablishmentRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}>
                              Quitar
                            </button>
                          )}
                        </div>
                      </fieldset>
                    ))}
                    <div className="purchase-form-actions">
                      <button type="button" className="action-button" onClick={() => setEstablishmentRows((current) => [...current, emptyEstablishment()])}>
                        + Agregar establecimiento
                      </button>
                      <button className="action-button button_opcion" type="submit" disabled={savingEstablishments || !selectedCompany}>
                        {savingEstablishments ? 'Guardando...' : 'Guardar establecimientos'}
                      </button>
                    </div>
                  </form>
                  <h3>{selectedCompanyRecord?.razon_social || 'Empresa seleccionada'}: establecimientos registrados</h3>
                  {!selectedEstablishments.length ? <p>No hay establecimientos registrados para esta empresa.</p> : (
                    <div className="table-responsive">
                      <table className="plan-table">
                        <thead><tr><th>Código</th><th>Dirección</th><th>Teléfono</th><th>Activo</th></tr></thead>
                        <tbody>
                          {selectedEstablishments.map((item) => (
                            <tr key={item.id}>
                              <td>{item.codigo}</td>
                              <td>{item.direccion || '—'}</td>
                              <td>{item.telefono || '—'}</td>
                              <td>{isEstablishmentActive(item.activo) ? 'Sí' : 'No'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default EmpresaAts;
