// src/InspectionForm.jsx
import React from 'react';
import { useEffect, useState } from 'react';
import Header3 from '../componets/Header3';
import './form.css';
import { useParams, Navigate } from 'react-router-dom';
import axiosInstance from '../utils/api';

const AddcuentaForm = () => {
  const { cuenta_id, opcion } = useParams(); // Obtiene el parámetro de la URL
  const [responseMessage, setResponseMessage] = useState(''); // Estado para el mensaje de respuesta  
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  
  useEffect(() => {
    if (cuenta_id && opcion === 'editar' ||  opcion === 'copiar') {
      setLoading(true);
      
      const fetchData = async () => {
        try {
          const response = await axiosInstance.get(`/contabilidad/plan_ctas_list/${cuenta_id}/`);
          setCodigo(response.data.codigo);
          setNombre(response.data.nombre);
        } catch (error) {
          console.error('Error al obtener los datos del documento:', error);
          setError('Error al cargar los datos del documento');
        } finally {
          setLoading(false);
        }
      };
  
      fetchData();
    }
  }, [cuenta_id, opcion]);
  
  const handleSubmit = async (e) => {
    e.preventDefault();
   
    const formData = new FormData();
    formData.append('codigo', codigo);
    formData.append('nombre', nombre);
    formData.append('codigo_sri', 'N');
    formData.append('codigo_super', 'N');
    formData.append('responsable', 'ADMS');
    console.log('Datos enviados:', Object.fromEntries(formData)); // Log form data
    try {
      let response;
      if (opcion === 'editar') {
        // Realiza una solicitud PUT para editar
        response = await axiosInstance.put(`/contabilidad/plan_ctas_list/${cuenta_id}/`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      } else if (opcion === 'copiar') {
      
        const formDataCopiar = new FormData();
        formDataCopiar.append('codigo', codigo);
        formDataCopiar.append('nombre', nombre);
        formDataCopiar.append('codigo_sri', 'N');
        formDataCopiar.append('codigo_super', 'N');
        formDataCopiar.append('responsable', 'ADMS');
        formDataCopiar.append('activo', 'V');
        console.log('Datos a copiar:', Object.fromEntries(formDataCopiar));
        response = await axiosInstance.post('/contabilidad/plan_ctas_list/', formDataCopiar, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      }
  
      console.log('Respuesta del servidor:', response.data);
      setResponseMessage('Datos grabados exitosamente: ' + JSON.stringify(response.data));
    } catch (error) {
      console.error('Error al grabar los datos:', error);
      setResponseMessage('Error al grabar los datos: ' + (error.response ? error.response.data : error.message));
    }
  };

  const customButtons = [
    {
      label: 'Guardar',
      onClick: handleSubmit, 
      icono: 'FaRegSave',
    },
  ];

  if (responseMessage) {
    return <Navigate to={`/Planctas`} />;
  }
  return (
    <div className="app">
      <form onSubmit={handleSubmit}>   
        <Header3 opcionesmenu={[]} customButtons={customButtons} /> 
        <div className="form-container">
          <p className="titulo">{opcion === 'editar' ? 'Editando Cuenta contable' : 'Copiando Cuenta contable'}</p>
          <div className="form-group">
            <label htmlFor="Codigo">Codigo de cuenta</label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => {
                  setCodigo(e.target.value);
                
              }}
              disabled={opcion === 'editar'} // Deshabilitar si es editar
            />
          </div>
          <div className="form-group">
            <label htmlFor="nombre">Nombre:</label>
            <input
              type="text"
              placeholder="Nombre(s)"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>
        </div>  
      </form>
      {error && <div className="error">{error}</div>} {/* Display error if exists */}
    </div>
  );
};

export default AddcuentaForm;
