    
    
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useParams } from 'react-router-dom';

import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

import { FaEdit, FaSearch  ,FaRegCopy ,FaPlusSquare } from 'react-icons/fa';

import { GrDocumentPdf } from "react-icons/gr";


const FormasPagoList = () => {
  const {cuenta_id} = useParams(); // Obtiene el parámetro de la URL  
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [cuenta, setCuenta] = useState('');
  const [saldoanterior, setSaldoanterior] = useState(0);
  let saldo = 0;
  const [cuentasList, setCuentasList] = useState([]); // To hold the list of accounts
  const [opcionE, setOpcionE] = useState('editar');
  const [opcionC, setOpcionC] = useState('copiar');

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
    { id: 1, path: '/Addforma', name: 'Nuevo', icono: '' },
    
  ];
  const customButtons = [
    
    
  ];

  const titulo = 'Forma de pago ';

  return (
    <div className="app">
      <div className='container'>
        <Header2 opcionesmenu={opcionesmenu} customButtons={customButtons} titulo={titulo} /> 
      
        
 
        <div className="consultar-content"> {/* Cambiado a className */}
          {error && <p>{error}</p>}
            {data.length > 0 ? (
                <table>
                    <thead>
                        <tr>
                            <th>id</th>
                            <th>Nombre</th>
                            <th>codigoSri</th>
                            <th>Cuentacontable</th>
                            
                            {/* Agrega más encabezados según la estructura de tus datos */}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((item, index) => {
                        const tiporow = index % 2 === 0 ? 'row1' : 'row2';
                        return (
                        <React.Fragment key={item.id}>
                        <tr  className={tiporow}>
                          <td>item.id</td>
                          <td>{item.nombre}</td>
                          <td>{item.codigo_sri}</td>
                                <td>{item.cuenta}</td>
                          <td >
                          <div className="button-container">
                           <Link to={`/EditarCta/${item.id}/${opcionE}`} >
                              <button className="action-button edit" >
                                  <FaEdit  />
                                  
                              </button>
                          </Link> 
    
                          
                          <Link to={`/copiarCta/${item.id}/${opcionC}`} >
                          <button className="action-button copiar">
                            <FaRegCopy  />
                            
                           </button></Link>
                          
                           </div>
                          </td>
                          
                        </tr>
                        
                      </React.Fragment>
                      );
                    })}
                    </tbody>
                </table>
            ) : (
                <p>No hay datos disponibles.</p>
            )}
      </div>
          
     </div>
     </div>
  );
}

export default FormasPagoList;
