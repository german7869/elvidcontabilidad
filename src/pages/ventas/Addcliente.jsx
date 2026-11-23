// components/Modal.jsx
import React, { useEffect, useState } from 'react';


const Modal = ({ isOpen, onClose, accounts, onSelect }) => {
  
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Crear Cliente</h3>
          <button onClick={onClose}>Cerrar</button>
          <button onClick={onClose}>Guardar</button>
        </div>
        <div className="modal-body">
        <div className="form-group">
            <label htmlFor="Codigo">Codigo de cliente</label>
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
     
          <div className="form-group">
            <label htmlFor="Codigo">Direccion</label>
            <input
              type="text"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Modal;
