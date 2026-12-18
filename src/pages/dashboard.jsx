import React, { useState } from 'react';
import './dashboard.css';
import FinancieroIndices from './FinancieroIndices';
import GastosCard from './Gastoscard';
import  Flujo from './flujo'
import  Graficopastel from './graficopastel'
import  Grafigastos from './graficagastos'
import { FcSalesPerformance } from "react-icons/fc";
import { MdOutlineStackedLineChart } from "react-icons/md";
import { RiSketching } from "react-icons/ri";
import { BiSolidUserDetail } from "react-icons/bi";

const Dashboard = () => {
    const consultarReporte = async (e) => {
        e.preventDefault();
        setsolicitarReporte(true);
        try {
            const response = await axiosInstance.get('/contabilidad/saldos_contable_ctas_mes/',  {
                params: {
                    fecha_inicio: fechadesde,
                    fecha_fin: fechahasta,
                },
            });
    
            // Filtrar las cuentas que no comienzan con 4 o 5
            const filteredData = response.data.filter(cuenta => {
                const primerDigito = cuenta.cuenta.charAt(0); // Asumiendo que 'codigo' es la propiedad que contiene el número de cuenta
                return primerDigito !== '1' && primerDigito !== '2' && primerDigito !== '3' && primerDigito !== '7' && primerDigito !== '8';
            });
            setData(filteredData);
    
            console.log('Saldos finales:', filteredData.map(cta => ({ mes: cta.mes, cuenta: cta.cuenta, saldo_final: cta.saldo_debe, saldo_haber: cta.saldo_haber }))); 
            
        } catch (err) {
            setError('Error al cargar los saldos');
        } finally {
            setLoading(false);
        }
    };
    const data = [
        { name: 'Enero', ingresos: 4000, gastos: 2400 },
        { name: 'Febrero', ingresos: 3000, gastos: 1398 },
        { name: 'Marzo', ingresos: 2000, gastos: 9800 },
    ];

    const handleCardClick = (title) => {
        alert(`Has seleccionado: ${title}`);
    };

    const cards = [
        { title: 'Gastos', amount: '$12,331', color: 'red' },
        { title: 'Ingresos', amount: '$95,444', color: 'green' },
        { title: 'Utilidad', amount: '$95,444', color: 'green' },
      
    ];
    const indicesfin = [
      
        { title: 'Liquidez Corriente', amount: '$95,444', color: 'red',icono: 'FaHandHoldingUsd' },
        { title: 'Equilibrio financiero', amount: '$95,444', color: 'blue',icono: 'FcSalesPerformance' },
        { title: 'Rotación de Cartera:', amount: '$95,444', color: 'purple' ,icono: 'BiSolidUserDetail'},
        { title: 'Utilidad', amount: '$4,244', color: 'green',icono: 'MdOutlineStackedLineChart' },
        { title: 'Riesgo financiero', amount: '$4,244', color: 'orange' ,icono: 'RiSketching'},
    ];
    const [recentTransactions, setRecentTransactions] = useState([
        { id: 1, date: '2023-06-15', description: 'Factura de venta #001', amount: 1250.00, type: 'income', status: 'paid' },
        { id: 2, date: '2023-06-14', description: 'Pago a proveedor ACME', amount: 850.50, type: 'expense', status: 'paid' },
        { id: 3, date: '2023-06-13', description: 'Factura de venta #002', amount: 2100.00, type: 'income', status: 'pending' },
        { id: 4, date: '2023-06-12', description: 'Gastos de oficina', amount: 320.75, type: 'expense', status: 'paid' },
        { id: 5, date: '2023-06-11', description: 'Servicio de consultoría', amount: 1500.00, type: 'income', status: 'paid' },
    ]);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(amount);
    };

    return (
        <div className="dashboard-container">
            <div className="dashboard-heading">
                <span>Inicio</span>
                <h1>Panel principal</h1>
            </div>
           
            <div className="contenido-cards">
            
                {cards.map((card, index) => (
                    <div
                        key={index}
                        className={`gastos-card ${card.color}`}
                        onClick={() => handleCardClick(card.title)}
                    >
                        <GastosCard titulo={card.title} valores={card.amount} />
                    </div>
                ))}
            
            </div>
            <div className="cards-indices">
                {indicesfin.map((card, index) => (
                    <div
                        key={index}
                        className={`gastos-card ${card.color}`}
                        onClick={() => handleCardClick(card.title)}
                    >
                        <FinancieroIndices titulo={card.title} valores={card.amount} color={card.color} icono={card.icono}  />
                    </div>
                ))}
            </div>
           
            <div className="charts-container">
            <div style={{ display: 'flex', flexDirection: 'row',width:'100%' }}>    
                <div className="chart">
                   <h2 className="chart-title">Flujo de Caja</h2>
                    <Flujo />
                </div>    
                
                        <div className="chart">
                        <h2 className="chart-title">Distribución de Cuentas</h2>
                   
                    <Graficopastel />
                    
                </div>
                <div className="chart">
                    <h2 className="chart-title">Distribución de gastos</h2>
                   
                    
                    <Grafigastos />
                    
                </div>
                
                </div>
            </div>
            
                     
        </div>
    );
}

export default Dashboard;
