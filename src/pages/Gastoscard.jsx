// src/ExpenseCard.jsx
import React, { useState } from 'react';
import './card.css'; // Importa el archivo CSS

const ExpenseCard = ({ titulo,valores }) => {
    const [currentMonth, setCurrentMonth] = useState('Mes actual');
    const [expenses] = useState(12450.00);

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('es-ES', {
            style: 'currency',
            currency: 'USD'
        }).format(value);
    };

    const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo'];

    return (
       
        <div className="accounting-card">
          <div className="headerc">
            <h2 className="amount">{valores}</h2>
                <div className="dropdown">
                    <button className="dropbtn" onClick={() => setCurrentMonth(currentMonth === 'Mes actual' ? 'Enero' : 'Mes actual')}>
                        {currentMonth} <i className="fas fa-chevron-down"></i>
                    </button>
                    <div className="dropdown-content">
                        {months.map((month) => (
                            <a key={month} href="#" onClick={() => setCurrentMonth(month)}>{month}</a>
                        ))}
                    </div>
                </div>
          </div>                
            <div className="titlec">
                <h3>{titulo}</h3>
                <p className="mesanterior">
                    <i > 5% vs mes anterior</i>
                </p>
            </div>
        
        </div>
       
    );
};

export default ExpenseCard;
