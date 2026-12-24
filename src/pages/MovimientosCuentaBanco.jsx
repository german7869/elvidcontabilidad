import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import Header2 from '../componets/header2';
import axiosInstance from '../utils/api';
import './MovimientosCuentaBanco.css';

const pageSize = 10;

const getRelatedId = (value) => {
  if (value && typeof value === 'object') return value.id ?? value.codigo ?? '';
  return value ?? '';
};

const dateValue = (value) => String(value ?? '').slice(0, 10);

const formatAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)
    : '—';
};

const MovimientosCuentaBanco = () => {
  const { cuentaBancoId } = useParams();
  const [account, setAccount] = useState(null);
  const [movements, setMovements] = useState([]);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchMovements = async () => {
      setLoading(true);
      setError('');

      try {
        const [accountsResponse, movementsResponse] = await Promise.all([
          axiosInstance.get('/contabilidad/cuenta_bancaria_list/'),
          axiosInstance.get('/contabilidad/bancos_moviemientos_list/'),
        ]);

        if (!Array.isArray(accountsResponse.data) || !Array.isArray(movementsResponse.data)) {
          throw new Error('El API devolvió un formato inesperado para cuentas o movimientos.');
        }

        const selectedAccount = accountsResponse.data.find((item) =>
          String(item.id ?? item.codigo) === String(cuentaBancoId)
        );
        const selectedMovements = movementsResponse.data.filter((item) =>
          String(getRelatedId(item.cuenta_banco)) === String(cuentaBancoId)
        );

        if (active) {
          setAccount(selectedAccount ?? null);
          setMovements(selectedMovements);
        }
      } catch (requestError) {
        console.error('Error al cargar los movimientos bancarios:', requestError);
        const responseData = requestError.response?.data;
        if (active) {
          setError(responseData
            ? typeof responseData === 'string' ? responseData : JSON.stringify(responseData)
            : requestError.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchMovements();
    return () => {
      active = false;
    };
  }, [cuentaBancoId]);

  const filteredMovements = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return movements.filter((movement) => {
      const movementDate = dateValue(movement.fecha_vencimiento);
      if (dateFrom && movementDate < dateFrom) return false;
      if (dateTo && movementDate > dateTo) return false;

      const values = [
        movement.tipo_movimiento,
        movement.documento_referencia,
        movement.numero_cheque,
        movement.numero_referencia,
        movement.nro_papeleta,
        movement.valor,
        movement.pendiente,
        getRelatedId(movement.asientos_diario),
      ];

      return values.some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch));
    });
  }, [dateFrom, dateTo, movements, search]);

  const totalPages = Math.max(1, Math.ceil(filteredMovements.length / pageSize));
  const visibleMovements = filteredMovements.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const title = account
    ? `Movimientos bancarios · ${account.nombre} (${account.codigo})`
    : `Movimientos bancarios · Cuenta ${cuentaBancoId}`;

  const options = [
    { id: 1, path: '/CuentasBancos', name: 'Volver a cuentas', icono: '' },
  ];

  return (
    <div className="app bank-movements-page">
      <Header2 opcionesmenu={options} titulo={title} />

      <main className="bank-movements-content">
        <div className="bank-movements-filters">
          <label>
            Desde
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => {
                setDateFrom(event.target.value);
                setCurrentPage(1);
              }}
            />
          </label>
          <label>
            Hasta
            <input
              type="date"
              value={dateTo}
              onChange={(event) => {
                setDateTo(event.target.value);
                setCurrentPage(1);
              }}
            />
          </label>
          <label className="bank-movements-search">
            <span><FaSearch aria-hidden="true" /> Buscar</span>
            <input
              type="search"
              placeholder="Cheque, referencia o documento"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
            />
          </label>
        </div>

        {error ? (
          <div className="error" role="alert">{error}</div>
        ) : loading ? (
          <p role="status">Cargando movimientos bancarios...</p>
        ) : (
          <>
            <div className="bank-movements-table-wrap">
              <table className="bank-movements-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Tipo</th>
                    <th>Documento</th>
                    <th>N.º cheque</th>
                    <th>N.º referencia</th>
                    <th>N.º papeleta</th>
                    <th>Valor</th>
                    <th>Pendiente</th>
                    <th>Asiento diario</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleMovements.map((movement) => (
                    <tr key={movement.id}>
                      <td>{dateValue(movement.fecha_vencimiento) || '—'}</td>
                      <td>{movement.tipo_movimiento || '—'}</td>
                      <td>{movement.documento_referencia || '—'}</td>
                      <td>{movement.numero_cheque ?? '—'}</td>
                      <td>{movement.numero_referencia ?? '—'}</td>
                      <td>{movement.nro_papeleta || '—'}</td>
                      <td className="bank-movements-amount">{formatAmount(movement.valor)}</td>
                      <td>{movement.pendiente || '—'}</td>
                      <td>{getRelatedId(movement.asientos_diario) || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filteredMovements.length && (
                <p className="bank-movements-empty">
                  {movements.length
                    ? 'No hay movimientos que coincidan con los filtros.'
                    : 'Esta cuenta todavía no tiene movimientos bancarios.'}
                </p>
              )}
            </div>

            <div className="bank-movements-pagination">
              <span>{filteredMovements.length} movimiento(s)</span>
              <div>
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={currentPage === 1}
                >
                  Anterior
                </button>
                <span>Página {currentPage} de {totalPages}</span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  disabled={currentPage >= totalPages}
                >
                  Siguiente
                </button>
              </div>
            </div>
          </>
        )}

        <Link className="bank-movements-back" to="/CuentasBancos">Volver a cuentas bancarias</Link>
      </main>
    </div>
  );
};

export default MovimientosCuentaBanco;
