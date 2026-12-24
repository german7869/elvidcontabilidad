import React, { useEffect, useState } from 'react';
import Header3 from '../componets/Header3';
import './form.css';
import { useParams, Navigate } from 'react-router-dom';
import axiosInstance from '../utils/api';
import Modal from '../componets/Modal';

const relationValue = (value) => {
  if (value && typeof value === 'object') return value.codigo ?? value.id ?? '';
  return value ?? '';
};

const AddcuentaBancoForm = () => {
  const { ctabanco_id, opcion} = useParams();
  const [responseMessage, setResponseMessage] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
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
        setCuentasList(response.data);
      } catch (requestError) {
        console.error('Error al obtener cuentas:', requestError);
        setError('No se pudo cargar el catálogo de cuentas contables.');
      }
    };

    fetchctas();
  }, []);

  useEffect(() => {
    const fetchbancos = async () => {
      try {
        const response = await axiosInstance.get('/configuraciones/bancos_list/');
        setBancosList(response.data);
      } catch (requestError) {
        console.error('Error al obtener bancos:', requestError);
        setError('No se pudo cargar el catálogo de bancos.');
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
          setTipo(String(relationValue(response.data.tipo_cuenta)));
          setRepresentante(response.data.representante);
          setBanco(String(relationValue(response.data.banco)));
          setCuenta(String(relationValue(response.data.cuenta)));

        } catch (requestError) {
          console.error('Error al cargar la cuenta bancaria:', requestError);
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
    setError(null);
    if (saving) return;
    if (!codigo.trim() || !tipo || !representante.trim() || !nombre.trim() || !banco || !cuenta.trim()) {
      setError('Completa código, tipo, representante, nombre, banco y cuenta contable.');
      return;
    }

    setSaving(true);
    const payload = {
      codigo: codigo.trim(),
      tipo_cuenta: tipo,
      representante: representante.trim(),
      responsable: 'ADM',
      nombre: nombre.trim(),
      banco,
      cuenta,
    };

    try {
      if (opcion === 'editar') {
        await axiosInstance.put(`/contabilidad/cuenta_bancaria_list/${encodeURIComponent(ctabanco_id)}/`, payload);
      } else {
        await axiosInstance.post('/contabilidad/cuenta_bancaria_list/', payload);
      }
      setResponseMessage('Cuenta bancaria guardada correctamente.');
    } catch (requestError) {
      console.error('Error al guardar la cuenta bancaria:', requestError);
      const responseData = requestError.response?.data;
      setError(responseData
        ? typeof responseData === 'string' ? responseData : JSON.stringify(responseData)
        : requestError.message);
    } finally {
      setSaving(false);
    }
  };
  const tiposCta = [
    { id: '1', descripcion: 'Ahorros' },
    { id: '2', descripcion: 'Cta corriente' },
    { id: '3', descripcion: 'Poliza' },
  ];

  const handleAccountSelect = (selectedAccount) => {
    setCuenta(String(selectedAccount));
    setIsModalOpen(false);
  };
  const openAccountModal = () => {
    setIsModalOpen(true);
  };

  const handleChange = (e) => {
    const selectedValue = e.target.value;
    setCuenta(selectedValue);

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
          <p className="titulo">{opcion === 'editar' ? 'Editando cuenta bancaria' : 'Agregando cuenta bancaria'}</p>
          <div className="form-group">
            <label htmlFor="Codigo">Codigo de cuenta</label>
            <input
              id="Codigo"
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              required
              disabled={opcion === 'editar'}
            />
          </div>
          <div className="form-group">
            <label htmlFor="nombre">Nombre:</label>
            <input
              id="nombre"
              type="text"
              placeholder="Nombre(s)"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>
          <div  className="form-group" >
            <label htmlFor="tipo-cuenta">Tipo de cuenta:</label>
            <select
              id="tipo-cuenta"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              required
            >
              <option value="">Seleccione un tipo de cuenta</option>
              {tiposCta.map((ins) => (
                <option key={ins.id} value={ins.id}>{ins.descripcion}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="representante">Representante</label>
            <input
              id="representante"
              type="text"
              value={representante}
              onChange={(e) => setRepresentante(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
              <label htmlFor="banco">Banco:</label>
          <select
            id="banco"
            value={banco}
            onChange={(e) => setBanco(e.target.value)}
            required
          >
            <option value="">Seleccione un Banco</option>
            {bancosList.map((ins) => (
              <option key={ins.codigo} value={ins.codigo}>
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
                  id="cuenta-contable"
                  type="text"
                  value={cuenta}
                  onChange={handleChange}
                  required
                />
                <button
                  style={{ backgroundColor: 'white', width: '8%' }}
                  type="button"
                  onClick={openAccountModal}
                >
                  🔍
                </button>

                {isModalOpen && (
                  <Modal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    accounts={cuentasList}
                    onSelect={handleAccountSelect}
                  />
                )}
              </div>
            </div>  
        </div>  
      </form>
      {loading && <p role="status">Cargando cuenta bancaria...</p>}
      {saving && <p role="status">Guardando cuenta bancaria...</p>}
      {error && <div className="error" role="alert">{error}</div>}
    </div>
  );
};

export default AddcuentaBancoForm;
