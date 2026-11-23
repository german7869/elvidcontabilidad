/*
I. Indicadores de Liquidez

Liquidez Corriente:

Fórmula: Activo Corriente / Pasivo Corriente
Interpretación: Un valor mayor a 1 indica que la empresa puede cubrir sus obligaciones a corto plazo.
Prueba Ácida:

Fórmula: (Activo Corriente - Inventarios) / Pasivo Corriente
Interpretación: Un valor mayor a 1 sugiere que la empresa tiene suficiente liquidez para cubrir sus deudas sin depender de la venta de inventarios.
Fondo de Maniobra:

Fórmula: Activo Corriente - Pasivo Corriente

Interpretación: Un fondo de maniobra positivo indica equilibrio financiero.

II. Indicadores de Solvencia

Endeudamiento Total:

Fórmula: Pasivo Total / Activo Total
Interpretación: Un valor superior a 1 indica que las deudas superan los activos.
Endeudamiento Patrimonial:

Fórmula: Pasivo Total / Patrimonio
Interpretación: Un valor alto puede indicar un alto riesgo financiero.
Apalancamiento:

Fórmula: Activo Total / Patrimonio
Interpretación: Un valor mayor a 1 sugiere que la empresa está utilizando más deuda que capital propio.
III. Indicadores de Gestión

Rotación de Cartera:

Fórmula: Ventas / Cuentas por Cobrar
Interpretación: Indica la eficiencia en la recuperación de cuentas por cobrar.
Rotación de Inventario:

Fórmula: Costo de Ventas / Inventario Promedio
Interpretación: Un valor alto indica una buena gestión del inventario.
Período Medio de Cobranza:

Fórmula: (Cuentas por Cobrar * 365) / Ventas
Interpretación: Mide el tiempo promedio que tarda la empresa en cobrar sus cuentas.
IV. Indicadores de Rentabilidad

Rentabilidad Neta de Ventas:

Fórmula: Utilidad Neta / Ventas
Interpretación: Un valor mayor a 0 indica que la empresa genera ganancias.
Margen Bruto:

Fórmula: (Ventas - Costo de Ventas) / Ventas
Interpretación: Mide la eficiencia en la producción y venta de productos.
Rentabilidad sobre el Patrimonio (ROE):

Fórmula: Utilidad Neta / Patrimonio
Interpretación: Indica el retorno que obtienen los accionistas sobre su inversión.

Bookmark message
Copy message
Export

Notifications
*/

// src/ExpenseCard.jsx
import React, { useState } from 'react';
import './card.css'; // Importa el archivo CSS
import { FaSearch,FaHandHoldingUsd } from 'react-icons/fa';
import { FcSalesPerformance } from "react-icons/fc";
import { MdOutlineStackedLineChart } from "react-icons/md";
import { RiSketching } from "react-icons/ri";
import { BiSolidUserDetail } from "react-icons/bi";

const IndiceCard = ({ titulo,valores,color,icono }) => {
    const [currentMonth, setCurrentMonth] = useState('Mes actual');
    const [expenses] = useState(12450.00);
    const iconMap = {
        FaHandHoldingUsd: FaHandHoldingUsd,
        MdOutlineStackedLineChart: MdOutlineStackedLineChart,
        RiSketching :  RiSketching ,
        BiSolidUserDetail:  BiSolidUserDetail,
        FcSalesPerformance:  FcSalesPerformance,
        
    };
    const IconComponent = iconMap[icono]; // Ensure iconMap is accessible her
    const formatCurrency = (value) => {
        return new Intl.NumberFormat('es-ES', {
            style: 'currency',
            currency: 'USD'
        }).format(value);
    };

    const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo'];

    return (
        <div className="accounting-cardif">
            <div className="headerif">
            <div className="tituloiconif">
                <h2 className="titleif">{titulo}</h2>
                  <div style={{ marginLeft: '25px' }}>
                       
                        {IconComponent && <IconComponent style={{ backgroundColor: color }} className="icon-if"/>}
                       
                    </div>
                
            </div>   
                <div className="amountif">
                <h1>{valores}</h1>
                
            </div>    
            </div>
            
        </div>
    );
};

export default IndiceCard;
