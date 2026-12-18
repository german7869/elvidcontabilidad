// components/Modal.jsx
import React from 'react';
import './ModalC.css'; // Add CSS for styling (e.g., overlay, list).

const productCode = (product) => product.codigo ?? product.i301_codigo ?? product.id ?? '';
const productName = (product) => product.nombre ?? product.Nombre ?? product.i301_nombre ?? '';

const Modal = ({ isOpen, onClose, accounts, onSelect }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Seleccionar Producto</h3>
          <button onClick={onClose}>Cerrar</button>
        </div>
        <div className="modal-body">
          {accounts.length > 0 ? (
            <ul>
              {accounts.map((product) => (
                <li key={productCode(product)} onClick={() => onSelect(product)}>
                  {productCode(product)} - {productName(product)}
                </li>
              ))}
            </ul>
          ) : (
            <p>No hay Productos disponibles.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Modal;
