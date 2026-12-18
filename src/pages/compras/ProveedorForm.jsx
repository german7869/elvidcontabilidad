import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

const emptyProvider = {
  codigo: '',
  nombre: '',
  ruc: '',
  direccion: '',
  telefono1: '',
  email: '',
  ciudad: '',
  responsable: 'ADMS',
  activo: 'V',
};

const ProveedorForm = ({ editing = false }) => {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState(emptyProvider);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editing) return undefined;
    const loadProvider = async () => {
      try {
        const response = await axiosInstance.get(`/compras/Proveedor_list/${encodeURIComponent(codigo)}/`);
        const record = response.data;
        setProvider({
          ...emptyProvider,
          ...record,
          codigo: record.codigo || codigo,
          ciudad: record.ciudad?.codigo || record.ciudad?.id || record.ciudad || '',
        });
      } catch (requestError) {
        console.error('Error al cargar proveedor:', requestError);
        setError('No se pudieron cargar los datos del proveedor.');
      } finally {
        setLoading(false);
      }
    };
    loadProvider();
  }, [codigo, editing]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setProvider((current) => ({ ...current, [name]: value }));
  };

  const saveProvider = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...provider,
        ciudad: provider.ciudad.trim(),
      };
      if (editing) {
        await axiosInstance.put(`/compras/Proveedor_list/${encodeURIComponent(codigo)}/`, payload);
      } else {
        await axiosInstance.post('/compras/Proveedor_list/', payload);
      }
      navigate('/Proveedores');
    } catch (requestError) {
      console.error('Error al guardar proveedor:', requestError);
      setError('No se pudo guardar el proveedor. Verifica los datos y la ciudad seleccionada.');
    } finally {
      setSaving(false);
    }
  };

  const title = editing ? 'Editar proveedor' : 'Nuevo proveedor';
  const fields = [
    { name: 'codigo', label: 'Código', required: true, maxLength: 13, disabled: editing },
    { name: 'ruc', label: 'RUC', required: true, maxLength: 13 },
    { name: 'nombre', label: 'Nombre o razón social', required: true, maxLength: 250 },
    { name: 'direccion', label: 'Dirección', maxLength: 250 },
    { name: 'telefono1', label: 'Teléfono', maxLength: 12 },
    { name: 'email', label: 'Correo', type: 'email', maxLength: 150 },
    { name: 'ciudad', label: 'Código de ciudad', required: true, maxLength: 3 },
  ];

  return (
    <div className="app">
      <div className="container">
        <Header2
          titulo={title}
          opcionesmenu={[{ id: 'providers', path: '/Proveedores', name: 'Volver', icono: '' }]}
          customButtons={[]}
        />
        {error && <div className="error" role="alert">{error}</div>}
        {loading ? <p>Cargando proveedor...</p> : (
          <form className="form-container" onSubmit={saveProvider}>
            {fields.map((field) => (
              <div className="form-group" key={field.name}>
                <label htmlFor={`provider-${field.name}`}>{field.label}</label>
                <input
                  id={`provider-${field.name}`}
                  name={field.name}
                  type={field.type || 'text'}
                  value={provider[field.name] ?? ''}
                  onChange={updateField}
                  required={field.required}
                  maxLength={field.maxLength}
                  disabled={field.disabled}
                />
              </div>
            ))}
            <div className="form-group">
              <label htmlFor="provider-activo">Estado</label>
              <select id="provider-activo" name="activo" value={provider.activo} onChange={updateField}>
                <option value="V">Activo</option>
                <option value="F">Inactivo</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="provider-responsable">Responsable</label>
              <input
                id="provider-responsable"
                name="responsable"
                value={provider.responsable}
                onChange={updateField}
                maxLength={4}
                required
              />
            </div>
            <button className="action-button button_opcion" type="submit" disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar proveedor'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ProveedorForm;
