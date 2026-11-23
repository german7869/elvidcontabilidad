// src/components/ProductList.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../utils/api';
import { FaSearch } from 'react-icons/fa';
import Header2 from '../componets/header2';
import './page.css';
import './formpagos.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";

const Pagosproveedor = () => {
  
  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const itemsPerPage = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [fechahasta, setFechahasta] = useState('');

  const [documento, setDocumento] = useState([]);
  useEffect(() => {
    axiosInstance.get('/contabilidad/documentos_cancelados_list/')
      .then((response) => {
        setData(response.data);
      })
      .catch((error) => {
        setError('Error fetching data');
        console.error(error);
      });
  }, []);

  const filtereddocumentos = data.filter(documentos =>
    documentos.documento.toLowerCase().includes(searchCon.toLowerCase())
  );

  const totalPages = Math.ceil(filtereddocumentos.length / itemsPerPage);
  
  const handleNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const currentItems = filtereddocumentos.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const opcionesmenu = [
    { id: 1, path: '/AddPagos', name: 'Nuevo', icono: '' },
    { id: 2, path: '/pdf', name: 'pdf', icono: '' },
  ];

  return (
    <div className="app">
      <Header2 opcionesmenu={opcionesmenu} />
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
      <div className='consultar' >

       <p className="titulo">Pagos</p> 
       <div className="search-filtro" >
       
        <label>Documento:</label>
        <select
         value={documento}
         onChange={(e) => setDocumento(e.target.value)}
         required
        >
        <option value="">Seleccione Documento</option>
        {documento.map((ins) => (
          <option key={ins.id} value={JSON.stringify({ id: ins.codigo, nombre: ins.nombre })}>
            {ins.nombre}
          </option>
        ))}
          
        </select>
         <label htmlFor="fechadesde">Fecha desde</label>
          <input
            type="date"
            value={fechadesde}
            onChange={(e) => setFechadesde(e.target.value)}
          />
          <label htmlFor="fechahasta">Fecha hasta</label>
          <input
            type="date"
            value={fechadesde}
            onChange={(e) => setFechadesde(e.target.value)}
          />

        </div>

        <div className="search-container">
          
          <label><FaSearch /> Buscar </label> 
          
          <input
            className="search-input"
            type="text"
            placeholder="Buscar ..."
            value={searchCon}
            onChange={(e) => setSearchCon(e.target.value)}
          /> 
        </div>
        </div>
 

        {currentItems.map(documento => (
          <div key={documento.id} className="document-table">
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <Link to={`/EditarCta/${documento.id}`} style={{ textDecoration: 'none' }}>
                    <button style={{ background: 'white', color: '#2d5c8c' }}>
                        <FaEdit style={{ fontSize: '20px' }} />
                    </button>
                  </Link>

                    <button style={{ background: 'white', color: '#2d5c8c' }} > 
                           <GrDocumentPdf style={{ fontSize: '20px' }} />
                           </button>
                  </div>
            <table className="my-table">
              <thead>
                <tr>
                  <th>Cuenta</th>
                  <th>Beneficiario</th>
                  <th>Debe</th>
                  <th>Haber</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan="2">{documento.fecha_emision} - {documento.documento} - {documento.numero} {documento.beneficiario}</td>
                  
                 
                </tr>
                {documento.cabecera.map(asiento => (
                  <tr key={asiento.id}>
                    <td colSpan="2">{asiento.cuenta} - {asiento.nombre_cuenta}</td>
                    <td>{asiento.valor_debe}</td>
                    <td>{asiento.valor_haber}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan="2">Concepto: {documento.concepto}</td>
                  <td style={{ background: 'white', color: '#2d5c8c' }}>{documento.total_debe}</td>
                  <td style={{ background: 'white', color: '#2d5c8c' }}>{documento.total_haber}</td>
                </tr> 
              </tbody>
            </table>
          </div>
        ))}
        
        <div>
          <button onClick={handlePrevious} disabled={currentPage === 1}>Anterior</button>
          <span> Página {currentPage} de {totalPages} </span>
          <button onClick={handleNext} disabled={currentPage === totalPages}>Siguiente</button>
        </div>     
      </div>   
    </div>  
  );
}

export default Pagosproveedor;
