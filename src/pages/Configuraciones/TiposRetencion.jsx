    
    
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useParams } from 'react-router-dom';

import Header from '../../componets/Header';
import axiosInstance from '../../utils/api';
import { FaSearch } from 'react-icons/fa';


import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";

const FormasPagoList = () => {
  const {cuenta_id} = useParams(); // Obtiene el parámetro de la URL  
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const [searchCon, setSearchCon] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [fechadesde, setFechadesde] = useState('');
  const [cuenta, setCuenta] = useState('');
  const [saldoanterior, setSaldoanterior] = useState(0);
  let saldo = 0;
  const [cuentasList, setCuentasList] = useState([]); // To hold the list of accounts

  useEffect(() => {
    const fetchctas = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/formas_pago_list/');
    
        setData(response.data);
      } catch (error) {
        console.error('Error al obtener cuentas:', error);
      }
    };

    fetchctas();
  }, []);

  const normalizedSearch = searchCon.trim().toLowerCase();
  const filteredData = data.filter((item) =>
    [item.codigo, item.nombre, item.codigo_sri, item.cuenta].some((value) =>
      String(value ?? '').toLowerCase().includes(normalizedSearch)
    )
  );
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const currentItems = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const opcionesmenu = [
    { id: 1, path: '/Addasiento', name: 'Nuevo', icono: '' },
    
  ];
  const customButtons = [
    
    
  ];



  return (
    <div className="app">
      <Header opcionesmenu={opcionesmenu} titulo="Tipos de retención" />
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
        <div className="search-filtro">
          <label htmlFor="retenciones-search"><FaSearch /> Buscar</label>
          <input
            id="retenciones-search"
            type="search"
            placeholder="Buscar por código o nombre..."
            value={searchCon}
            onChange={(event) => {
              setSearchCon(event.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        
          {error && <p>{error}</p>}
            {currentItems.length > 0 ? (
                <table>
                    <thead>
                        <tr>
                            <th>Codigo</th>
                            <th>Nombre</th>
                            <th>codigoSri</th>
                            <th>Cuentacontable</th>
                            
                            {/* Agrega más encabezados según la estructura de tus datos */}
                        </tr>
                    </thead>
                    <tbody>
                        {currentItems.map((item, index) => (
                            <tr key={index}>
                                <td>{item.codigo}</td>
                                <td>{item.nombre}</td>
                                <td>{item.codigo_sri}</td>
                                <td>{item.cuenta}</td>
                            
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p>{normalizedSearch ? 'No se encontraron tipos de retención.' : 'No hay datos disponibles.'}</p>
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
}

export default FormasPagoList;
