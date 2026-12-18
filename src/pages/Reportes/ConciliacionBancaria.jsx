    
    
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import { FaSearch } from 'react-icons/fa';

import '../../pages/page.css';
import '../../pages/estadof.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";
import { jsPDF } from 'jspdf'; // Asegúrate de importar jsPDF
import image1 from '../../assets/orohotel.jpeg';

const ConciliacionBancaria = () => {

  const [loading, setLoading] = useState(false);
  const [solicitarReporte, setsolicitarReporte] = useState(false);
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [fechahasta, setFechahasta] = useState('');
  const [cuenta, setCuenta] = useState('');
  const [searchCon, setSearchCon] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [cuentasList, setCuentasList] = useState([]); // To hold the list of accounts

  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // Formato YYYY-MM-DD
    setFechadesde(formattedDate);
    setFechahasta(formattedDate);
  }, []);

 
  
  useEffect(() => {
    axiosInstance.get('/contabilidad/asientos_detalle_list/')
      .then((response) => {
        setData(response.data);
        setCurrentPage(1);
      })
      .catch((error) => {
        setError('Error fetching data');
        console.error(error);
      });
  }, []);

  const consultarReporte = async (e) => {
    e.preventDefault();
    setsolicitarReporte(true);
    try {
        const response = await axiosInstance.get('/contabilidad/bancos_moviemientos_list/',  {
            params: {
                fecha_inicio: fechadesde,
                fecha_fin: fechahasta,
            },
        });

        
        setData(response.data);
        setCurrentPage(1);


        
    } catch (err) {
        setError('Error al cargar los saldos');
    } finally {
        setLoading(false);
    }
};

const getColumnIndex = (cuenta) => {
    const length = cuenta.length;
    if (length === 1) return 1;
    if (length === 3) return 2;
    if (length === 5) return 3;
    if (length === 7) return 4;
    if (length === 9) return 5;
    return null; // Si no coincide con ninguna longitud
  };

  const normalizedSearch = searchCon.trim().toLowerCase();
  const filteredData = data.filter((item) =>
    item.saldo_final !== 0 &&
    [item.cuenta, item.nombre].some((value) =>
      String(value ?? '').toLowerCase().includes(normalizedSearch)
    )
  );
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const currentItems = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const opcionesmenu = [
    { id: 1, path: '/pdf', name: 'pdf', icono: '' },
  ];

  return (
    <div className="app">
      <Header2 opcionesmenu={opcionesmenu} titulo="Conciliación bancaria" />
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
        
        <div className="consultar-content">
          <div className="search-filtro">
            
            
            <label htmlFor="fechadesde">Fecha desde</label>
            <input
              id="fechadesde"
              type="date"
              value={fechadesde}
              onChange={(e) => setFechadesde(e.target.value)}
            />
            <label htmlFor="fechahasta">Fecha hasta</label>
            <input
              id="fechahasta"
              type="date"
              value={fechahasta}
              onChange={(e) => setFechahasta(e.target.value)}
            />
            <label htmlFor="conciliacion-search"><FaSearch /> Buscar</label>
            <input
              id="conciliacion-search"
              type="search"
              placeholder="Buscar por cuenta o nombre..."
              value={searchCon}
              onChange={(e) => {
                setSearchCon(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          <div >
          <button  onClick={consultarReporte}  className="action-button button_opcion"  >CONSULTAR</button>
          </div>
          <div>
          {error && <p>{error}</p>}
            {currentItems.length > 0 ? (
                <table className="my-table">
                    <thead>
                        <tr>
                            <th>cuenta</th>
                            <th>nombre</th>
                            
                            {/* Agrega más encabezados según la estructura de tus datos */}
                        </tr>
                    </thead>
                    <tbody>
                    {currentItems.map((ctas, index) => {
                      const columnIndex = getColumnIndex(ctas.cuenta);
                      let rowClass;
                      switch (columnIndex) {
                        case 1:
                            rowClass = 'highlight-row';
                            break;    
                            
                        case 2:
                            rowClass = 'nivel2';
                            break;
                        case 3:
                                rowClass = 'nivel3';
                                break;
                        case 4:
                            rowClass = 'nivel4';
                            break;
                        case 5:
                            rowClass = 'nivel5';
                            break;
                        case 6:
                            rowClass = 'nivel6';
                            break;
                        default:
                            rowClass = '';
                    }
                       return (
                        <tr key={index} className={rowClass}>
                        <td>{ctas.cuenta}</td>
                        
                        <td>
                                {(columnIndex === 5 || columnIndex === 6) 
                                ? <span style={{ marginLeft: '3em' }}>{ctas.nombre}</span>
                                : (columnIndex === 2 
                                    ? ctas.nombre.toUpperCase() 
                                    : ctas.nombre)
                                }
                            </td>
                      
                        <td>{columnIndex === 6 || columnIndex === 5 || columnIndex === 4 ? ctas.saldo_final : ''}</td>
                        
                        <td>{columnIndex === 3 || columnIndex === 2 ? ctas.saldo_final : ''}</td>
                        
                        <td>{columnIndex === 1 ? ctas.saldo_final : ''}</td>
                                              
                      </tr>
                       );
                    })}
                    </tbody>
                </table>
            ) : (
                <p>{normalizedSearch ? 'No se encontraron resultados.' : 'No hay datos disponibles.'}</p>
            )}
          </div>
          
        </div>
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

export default ConciliacionBancaria;
