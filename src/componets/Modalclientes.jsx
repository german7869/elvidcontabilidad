// components/Modal.jsx
import React from 'react';
import './ModalC.css'; // Add CSS for styling (e.g., overlay, list).

const Modal = ({ isOpen, onClose, accounts, onSelect }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Seleccionar Cliente</h3>
          <button onClick={onClose}>Cerrar</button>
        </div>
        <div className="modal-body">
          {accounts.length > 0 ? (
            <ul>
              {accounts.map((account) => (
                <li key={account.i501_codigo} onClick={() => onSelect(account)}>
                  {account.i501_codigo} - {account.i501_nombre}
                </li>
              ))}
            </ul>
          ) : (
            <p>No hay clientes disponibles.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Modal;
