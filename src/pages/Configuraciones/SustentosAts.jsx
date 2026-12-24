import React, { useEffect, useState } from 'react';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

const SustentosAts = () => {
  const [sustentos, setSustentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    axiosInstance.get('/compras/Sustento_tributario_list/')
      .then((response) => {
        const rows = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.results)
            ? response.data.results
            : null;
        if (!rows) throw new Error('El API no devolvió una lista de sustentos.');
        if (active) setSustentos(rows);
      })
      .catch((requestError) => {
        console.error('Error al cargar sustentos ATS:', requestError);
        if (active) setError(`No se pudo cargar el catálogo de sustentos ATS. ${requestError.message || ''}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app">
      <div className="container">
        <Header2 titulo="Sustentos tributarios ATS" opcionesmenu={[]} customButtons={[]} />
        {error && <div className="error" role="alert">{error}</div>}
        {loading ? <p role="status">Cargando sustentos...</p> : (
          <div className="table-responsive">
            <table className="plan-table">
              <thead><tr><th>Código</th><th>Descripción</th></tr></thead>
              <tbody>
                {sustentos.map((sustento) => (
                  <tr key={sustento.codigo}>
                    <td>{sustento.codigo}</td>
                    <td>{sustento.descripcion}</td>
                  </tr>
                ))}
                {!sustentos.length && <tr><td colSpan="2">No hay sustentos disponibles.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default SustentosAts;
