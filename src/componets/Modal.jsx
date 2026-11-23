import React, { useState } from 'react';
import './Modal.css'; // Asegúrate de tener estilos para el modal

const Modal = ({ isOpen, onClose, accounts, onSelect }) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  // Filtrar cuentas según el término de búsqueda
  const filteredAccounts = accounts.filter(account =>
    account.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.codigo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <button onClick={onClose}>Cerrar</button>
        <h2>Seleccionar Cuenta</h2>
        
        {/* Campo de búsqueda */}
        <input
          type="text"
          placeholder="Buscar cuenta..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '8px',
            marginBottom: '10px',
            borderRadius: '4px',
            border: '1px solid #ccc',
          }}
        />

        {/* Contenedor de la lista con scroll */}
        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
          <ul>
            {filteredAccounts.map((account, index) => (
              <li 
                key={index} 
                onClick={() => {
                  onSelect(account.codigo, account.nombre); // Selecciona la cuenta
                  onClose(); // Cierra el modal
                }} 
                style={{ 
                  cursor: 'pointer', // Cambia el cursor al pasar sobre el elemento
                  padding: '5px 0', // Espaciado para que sea más fácil de hacer clic
                  color: '#092a8b', // Cambia el color del texto si lo deseas
                  textDecoration: 'underline',  // Subraya el texto para indicar que es clickeable
                  background: 'none', 
                  border: 'none', // Elimina el borde
                }} 
              >
                {account.codigo} {account.nombre}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Modal;