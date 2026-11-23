    
    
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


  const opcionesmenu = [
    { id: 1, path: '/Addasiento', name: 'Nuevo', icono: '' },
    
  ];
  const customButtons = [
    
    
  ];



  return (
    <div className="app">
      <Header opcionesmenu={opcionesmenu} />
      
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
                            <th>Codigo</th>
                            <th>Nombre</th>
                            <th>codigoSri</th>
                            <th>Cuentacontable</th>
                            
                            {/* Agrega más encabezados según la estructura de tus datos */}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((item, index) => (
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
                <p>No hay datos disponibles.</p>
            )}
      </div>
          
     </div>
  
  );
}

export default FormasPagoList;
