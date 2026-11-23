import React from 'react';
import './mensaje.css'; // Asegúrate de crear un archivo CSS para estilos

const MessageBox = ({ message, onClose }) => {
  return (
    <div className="message-box">
      <p>{message}</p>
      <button onClick={onClose}>Cerrar</button>
    </div>
  );
};

export default MessageBox;
