    
    
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useParams } from 'react-router-dom';

import Header2 from '../componets/header2';
import axiosInstance from '../utils/api';
import { FaSearch } from 'react-icons/fa';

import '../pages/page.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";
import { jsPDF } from 'jspdf'; // Asegúrate de importar jsPDF
const MovimientoCta = () => {
  const {cuenta_id} = useParams(); // Obtiene el parámetro de la URL  
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const [searchCon, setSearchCon] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [fechadesde, setFechadesde] = useState('');
  const [cuenta, setCuenta] = useState('');
  const [saldoanterior, setSaldoanterior] = useState(0);
  const [cuentasList, setCuentasList] = useState([]); // To hold the list of accounts

  useEffect(() => {
    const fetchctas = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/asientos_detalle_list/');
        const datosFiltrados = response.data.filter(item => 
        item.cabecera.some(cab => cab.cuenta === cuenta_id)
        );
        setData(datosFiltrados);
      } catch (error) {
        console.error('Error al obtener cuentas:', error);
      }
    };

    fetchctas();
  }, []);

  let runningBalance = 0;
  const rowsWithBalances = data.map((item) => ({
    ...item,
    movimientosConSaldo: Array.isArray(item.cabecera)
      ? item.cabecera.map((cab) => {
          runningBalance += (cab.valor_debe > 0 ? cab.valor_debe : 0)
            - (cab.valor_haber > 0 ? cab.valor_haber : 0);
          return { ...cab, saldoCalculado: runningBalance };
        })
      : [],
  }));
  const normalizedSearch = searchCon.trim().toLowerCase();
  const filteredData = rowsWithBalances.filter((item) =>
    JSON.stringify([
      item.fecha_emision,
      item.nombre_beneficiario,
      item.concepto,
      item.movimientosConSaldo,
    ]).toLowerCase().includes(normalizedSearch)
  );
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const currentItems = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );


  const opcionesmenu = [
    
    
  ];
  const customButtons = [
    {
      label: 'pdf',
      onClick: generatePDF, 
      icono: 'FaFilePdf',
    },
    {
      label: 'Ecxel',
      onClick: generateExcel, 
      icono: 'FaRegFileExcel',
    },

    
  ];



  return (
    <div className="app">
      <Header2 opcionesmenu={opcionesmenu} titulo="Movimientos de cuenta" />
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
        <div className="search-filtro">
          <label htmlFor="movimientos-search"><FaSearch /> Buscar</label>
          <input
            id="movimientos-search"
            type="search"
            placeholder="Buscar por fecha, beneficiario o concepto..."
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
                            <th>Fecha</th>
                            <th>Beneficiario</th>
                            <th>concepto</th>
                            <th>Debe</th>
                            <th>Haber</th>   
                            <th>Saldo</th>
                            {/* Agrega más encabezados según la estructura de tus datos */}
                        </tr>
                    </thead>
                    <tbody>
                        {currentItems.map((item, index) => (
                            <tr key={index}>
                                <td>{item.fecha_emision}</td>
                                <td>{item.nombre_beneficiario}</td>
                                <td>{item.concepto}</td>
                                {item.movimientosConSaldo.length > 0 ? (
                                  item.movimientosConSaldo.map(cab => (
                                    <React.Fragment key={cab.id}>
                                      <td>{cab.valor_debe > 0 ? cab.valor_debe : 0}</td>
                                      <td>{cab.valor_haber > 0 ? cab.valor_haber : 0}</td>
                                      <td>{cab.saldoCalculado}</td>
                                    </React.Fragment>
                                  ))
                                ) : (
                                  <>
                                    <td>0</td>
                                    <td>0</td>
                                  </>
                                )}
                                {/* Asegúrate de que estos campos existan en tus datos */}
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p>{normalizedSearch ? 'No se encontraron movimientos.' : 'No hay datos disponibles.'}</p>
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

export default MovimientoCta;
