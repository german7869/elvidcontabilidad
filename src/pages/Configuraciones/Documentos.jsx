    
    
import React, { useEffect, useState } from 'react';
import Header from '../../componets/Header';
import axiosInstance from '../../utils/api';
import { FaSearch } from 'react-icons/fa';

const DocumentoList = () => {
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const [searchCon, setSearchCon] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const opcionesmenu = [
    { id: 1, path: '/Addasiento', name: 'Nuevo', icono: '' },
  ];

  useEffect(() => {
    const fetchctas = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/asientos_diario_list/');
        setData(response.data);
      } catch (error) {
        console.error('Error al obtener cuentas:', error);
        setError('Error al cargar los documentos.');
      }
    };

    fetchctas();
  }, []);

  const normalizedSearch = searchCon.trim().toLowerCase();
  const filteredData = data.filter((item) =>
    [item.codigo, item.nombre].some((value) =>
      String(value ?? '').toLowerCase().includes(normalizedSearch)
    )
  );
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const currentItems = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSearchChange = (event) => {
    setSearchCon(event.target.value);
    setCurrentPage(1);
  };

  return (
    <div className="app">
      <Header opcionesmenu={opcionesmenu} titulo="Documentos" />
      {error && <div className="error">{error}</div>}
      <div className="container">
        <div className="search-filtro">
          <label htmlFor="documentos-search"><FaSearch /> Buscar</label>
          <input
            id="documentos-search"
            type="search"
            placeholder="Buscar por código o nombre..."
            value={searchCon}
            onChange={handleSearchChange}
          />
        </div>
        {currentItems.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.map((item, index) => (
                <tr key={item.codigo ?? index}>
                  <td>{item.codigo}</td>
                  <td>{item.nombre}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>{normalizedSearch ? 'No se encontraron documentos.' : 'No hay datos disponibles.'}</p>
        )}
        <div className="list-pagination">
          <button
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={currentPage <= 1}
          >
            Anterior
          </button>
          <span>Página {totalPages ? currentPage : 0} de {totalPages}</span>
          <button
            onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
            disabled={!totalPages || currentPage >= totalPages}
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
};

export default DocumentoList;
