import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

const getRows = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error('El API de proveedores no devolvió una lista.');
};

const ProveedorList = () => {
  const [providers, setProviders] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pageSize = 12;

  useEffect(() => {
    const loadProviders = async () => {
      try {
        const response = await axiosInstance.get('/compras/Proveedor_list/');
        setProviders(getRows(response.data));
      } catch (requestError) {
        console.error('Error al cargar proveedores:', requestError);
        setError('No se pudo cargar el listado de proveedores.');
      } finally {
        setLoading(false);
      }
    };

    loadProviders();
  }, []);

  const filteredProviders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return providers.filter((provider) =>
      [provider.codigo, provider.nombre, provider.ruc, provider.telefono1, provider.email]
        .some((value) => String(value ?? '').toLowerCase().includes(query))
    );
  }, [providers, search]);

  const pageCount = Math.ceil(filteredProviders.length / pageSize);
  const visibleProviders = filteredProviders.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="app">
      <div className="container">
        <Header2
          titulo="Proveedores"
          opcionesmenu={[{ id: 'new-provider', path: '/Proveedores/nuevo', name: 'Nuevo', icono: 'FaPlusSquare' }]}
          customButtons={[]}
        />
        {error && <div className="error" role="alert">{error}</div>}
        <div className="consultar-content">
          <div className="search-filtro">
            <label htmlFor="providers-search">Buscar proveedor</label>
            <input
              id="providers-search"
              type="search"
              value={search}
              placeholder="Nombre, RUC, teléfono o correo..."
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          {loading ? <p>Cargando proveedores...</p> : (
            <div className="table-responsive">
              <table className="plan-table">
                <thead>
                  <tr>
                    <th>RUC</th>
                    <th>Proveedor</th>
                    <th>Teléfono</th>
                    <th>Correo</th>
                    <th>Estado</th>
                    <th>Opciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProviders.map((provider) => (
                    <tr key={provider.codigo}>
                      <td>{provider.ruc || provider.codigo}</td>
                      <td>{provider.nombre}</td>
                      <td>{provider.telefono1 || '—'}</td>
                      <td>{provider.email || '—'}</td>
                      <td>{provider.activo === 'V' ? 'Activo' : 'Inactivo'}</td>
                      <td>
                        <div className="button-container">
                          <Link className="action-button edit" to={`/Proveedores/${encodeURIComponent(provider.codigo)}/editar`}>
                            Editar
                          </Link>
                          <Link className="action-button view" to={`/Proveedores/${encodeURIComponent(provider.codigo)}/movimientos`}>
                            Movimientos
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!visibleProviders.length && (
                    <tr><td colSpan="6">No hay proveedores para mostrar.</td></tr>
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

export default ProveedorList;
