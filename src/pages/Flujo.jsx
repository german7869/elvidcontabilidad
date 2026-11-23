import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import axiosInstance from '../utils/api';
import { Chart, registerables } from 'chart.js';
import './graficar.css';
// Register all necessary components
Chart.register(...registerables);

const FlujoDeCaja = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fechadesde, setFechadesde] = useState('');
    const [fechahasta, setFechahasta] = useState('');

    useEffect(() => {
        const today = new Date();
        const formattedDate = today.toISOString().split('T')[0]; // Formato YYYY-MM-DD
        setFechadesde("2025-01-01");
        setFechahasta(formattedDate);
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            if (fechadesde && fechahasta) { // Check if dates are valid
                try {
                    const response = await axiosInstance.get('/contabilidad/saldos_contable_ctas_mes/', {
                        params: {
                            fecha_inicio: fechadesde,
                            fecha_fin: fechahasta,
                        },
                    });
                    setData(response.data);
                } catch (error) {
                    console.error('Error al obtener los datos:', error);
                } finally {
                    setLoading(false);
                }
            }
        };

        fetchData();
    }, [fechadesde, fechahasta]); // Add dependencies

    const chartData = {
        labels: data.map(item => item.mes), // Asegúrate de que 'mes' sea la propiedad correcta
        datasets: [
            {
               
                data: data.map(item => item.saldo_debe - item.saldo_haber), // Asegúrate de que 'saldo_debe' y 'saldo_haber' sean las propiedades correctas
                fill: false,
                backgroundColor: 'rgba(75,192,192,0.4)',
                borderColor: 'rgba(75,192,192,1)',
            },
        ],
    };

    return (
        <div className="chart" style={{ width: '400px', height: '200px' }}>
            
               
                    {loading ? (
                        <p>Cargando...</p>
                    ) : (
                        <Line key={JSON.stringify(chartData)} data={chartData} />
                    )}
               
            </div>
        
    );
};

export default FlujoDeCaja;
