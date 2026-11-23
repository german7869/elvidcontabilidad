// src/InspectionForm.jsx
import React from 'react';
import { useEffect, useState } from 'react';
import Header3 from '../componets/Header3';
import './form.css';
import { useParams, Navigate } from 'react-router-dom';
import axiosInstance from '../utils/api';
import { LuBrainCog } from 'react-icons/lu';
import Modal from '../componets/Modal';

const AddcuentaBancoForm = () => {
  const { ctabanco_id, opcion} = useParams(); // Obtiene el parámetro de la URL
  const [responseMessage, setResponseMessage] = useState(''); // Estado para el mensaje de respuesta  
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [representante, setRepresentante] = useState('');
  const [cuenta, setCuenta] = useState('');
  const [banco, setBanco] = useState('');
  const [tipo, setTipo] = useState('');
  const [cuentasList, setCuentasList] = useState([]); // To hold the list of accounts
  const [bancosList, setBancosList] = useState([]); // To hold the list of accounts
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  useEffect(() => {
    const fetchctas = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/plan_ctas_list/');
        setCuentasList(response.data); // Store the fetched accounts
      } catch (error) {
        console.error('Error al obtener cuentas:', error);
      }
    };

    fetchctas();
  }, []);

  useEffect(() => {
    const fetchbancos = async () => {
      try {
        const response = await axiosInstance.get('/configuraciones/bancos_list/');
        setBancosList(response.data); // Store the fetched accounts
      } catch (error) {
        console.error('Error al obtener cuentas:', error);
      }
    };

    fetchbancos();
  }, []);
  
  useEffect(() => {
    if (ctabanco_id) {
      setLoading(true);
      
      const fetchData = async () => {
        try {
          const response = await axiosInstance.get(`/contabilidad/cuenta_bancaria_list/${ctabanco_id}/`);
    
          setCodigo(response.data.codigo);
          setNombre(response.data.nombre);
          setTipo(response.data.tipo_cuenta);
          setRepresentante(response.data.representante);
          setBanco(response.data.banco);
          setCuenta(response.data.cuenta);

        } catch (error) {
          console.error('Error al obtener los datos del documento:', error);
          setError('Error al cargar los datos del documento');
        } finally {
          setLoading(false);
        }
      };
  
      fetchData();
    }
  }, [ctabanco_id]);
  
  const handleSubmit = async (e) => {
    e.preventDefault();
   
    const formData = new FormData();
    formData.append('codigo', codigo);
    formData.append('tipo_cuenta', tipo.id);
    formData.append('representante', representante);
    formData.append('responsable', 'ADM');
    formData.append('nombre', nombre);
    formData.append('banco', banco.id);
    formData.append('cuenta', cuenta);
    

    console.log('Sending data to bancos_moviemientos_list:', {
      codigo: codigo,
      tipo_cuenta: tipo.id,
      representante: representante,
      nombre: nombre,
      banco: banco.id,
      cuenta: cuenta
     });
    
    try {
      if (opcion === 'editar') {

      const response = await axiosInstance.put(`/contabilidad/cuenta_bancaria_list/${ctabanco_id}/`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    
      console.log('Respuesta del servidor:', response.data);
      setResponseMessage('Datos grabados exitosamente: ' + JSON.stringify(response.data));
    } else if (opcion === 'copiar') {
      const response = await axiosInstance.post('/contabilidad/cuenta_bancaria_list/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    
      console.log('Respuesta del servidor:', response.data);
    }  
    } catch (error) {
      console.error('Error al grabar los datos:', error);
      setResponseMessage('Error al grabar los datos: ' + (error.response ? error.response.data : error.message));
    }
  };
  const [tiposCta, setTiposCta] = useState([
    { id: 1, descripcion: 'Ahorros' },
    { id: 2, descripcion: 'Cta corriente' },
    { id: 3, descripcion: 'Poliza' },
    
  ]);const handleAccountSelect = (selectedAccount) => {
    setCuenta(selectedAccount); // Set the selected account
    setIsModalOpen(false); // Close the modal
  };
  const openAccountModal = () => {
    setIsModalOpen(true); // Open the modal
  };

  const handleChange = (e) => {
    const selectedValue = e.target.value;
    setCuenta(selectedValue);

    // Open modal if the input is empty or if you want to allow selection
    if (selectedValue === '') {
      openAccountModal();
    }
  };
  const  opcionesmenu = [
    
  ];
  const customButtons = [
    {
      label: 'Guardar',
      onClick: handleSubmit, 
      icono: 'FaRegSave',
    },
  ];

  if (responseMessage) {
    return <Navigate to={`/CuentasBancos`} />;
  }
  const titulo = 'Agregar cuentas bancarias' ;

     return (
    <div className="app">
      <form onSubmit={handleSubmit}>   
      < Header3 opcionesmenu={opcionesmenu} customButtons={customButtons}   titulo={titulo} /> 
        <div className="form-container">
          <p className="titulo">Agregando Cuenta Bancarias</p>
          <div className="form-group">
            <label htmlFor="Codigo">Codigo de cuenta</label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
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
          <div  className="form-group" >
            <label>Tipo de cuenta:</label>
            <select
            
              value={JSON.stringify(tipo)}
              onChange={(e) => {
                const selectedTipo = JSON.parse(e.target.value);
                setTipo(selectedTipo);
              }}
              
                required
              >
              <option value="">Seleccione un tipo de cuenta</option>
              {tiposCta.map((ins) => (
                <option key={ins.id} value={JSON.stringify({ id: ins.id, nombre: ins.descripcion })}>
                {ins.descripcion}
              </option>
            ))}
              
             </select>
          </div>
          <div className="form-group">
            <label htmlFor="Codigo">Representante</label>
            <input
              type="text"
              value={representante}
              onChange={(e) => setRepresentante(e.target.value)}
            />
          </div>
          <div className="form-group">
              <label>Banco:</label>
          <select
            value={JSON.stringify(banco)}
            onChange={(e) => {
              const selectedbanco = JSON.parse(e.target.value);
              setBanco(selectedbanco);
            }}
            required
          >
            <option value="">Seleccione un Banco</option>
            {bancosList.map((ins) => (
              <option key={ins.id} value={JSON.stringify({ id: ins.codigo, nombre: ins.nombre })}>
                {ins.nombre}
              </option>
            ))}
              </select>
            </div>
            <div>
              <div className="form-group">
              <label>Cuenta contable:</label>
                <input
                  style={{ width: '95%' }}
                  type="text"
                  value={cuenta}
                  onChange={handleChange}
                  onFocus={openAccountModal} // Open modal on focus
                />
                <button
                  style={{ backgroundColor: 'white', width: '8%' }}
                  type="button"
                  onClick={openAccountModal} // Open modal on button click
                >
                  🔍
                </button>

                {isModalOpen && (
                  <Modal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    accounts={cuentasList} // Pass the list of accounts to the modal
                    onSelect={handleAccountSelect} // Handle account selection
                  />
                )}
              </div>
            </div>  
        </div>  
      </form>
      {error && <div className="error">{error}</div>} {/* Display error if exists */}
    </div>
  );
};

export default AddcuentaBancoForm;
