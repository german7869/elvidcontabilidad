    
    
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
  const [fechadesde, setFechadesde] = useState('');
  const [cuenta, setCuenta] = useState('');
  const [saldoanterior, setSaldoanterior] = useState(0);
  let saldo = 0;
  const [cuentasList, setCuentasList] = useState([]); // To hold the list of accounts

  useEffect(() => {
    const fetchctas = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/asiento_ctas/');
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
      <Header2 opcionesmenu={opcionesmenu} />
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
        <div className="consultar-header">
         Movientos de cuenta 
        </div>
        
          {error && <p>{error}</p>}
            {data.length > 0 ? (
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
                        {data.map((item, index) => (
                            <tr key={index}>
                                <td>{item.fecha_emision}</td>
                                <td>{item.nombre_beneficiario}</td>
                                <td>{item.concepto}</td>
                                {Array.isArray(item.cabecera) && item.cabecera.length > 0 ? (
                                  item.cabecera.map(cab => {
                                    saldo += 
                                     (cab.valor_debe > 0 ? cab.valor_debe : 0)  
                                     - (cab.valor_haber > 0 ? cab.valor_haber : 0);
                                    
                                    return (
                                    <React.Fragment key={cab.id}>
                                      <td>{cab.valor_debe > 0 ? cab.valor_debe : 0}</td>
                                      <td>{cab.valor_haber > 0 ? cab.valor_haber : 0}</td>
                                      <td>{saldo}</td>
                                    </React.Fragment>
                                    )
                                  })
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
                <p>No hay datos disponibles.</p>
            )}
      </div>
          
     </div>
  
  );
}

export default MovimientoCta;
