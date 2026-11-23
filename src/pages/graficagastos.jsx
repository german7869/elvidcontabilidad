import React, { useEffect, useState } from 'react';
import axios from 'axios';
import axiosInstance from '../utils/api';
import { Pie } from 'react-chartjs-2';
import './graficar.css';

const PieChartComponent = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        axiosInstance.get('/contabilidad/saldos_contable_list/')
          .then((response) => {
            setData(response.data);
            console.log(response.data); // Check the fetched data
            setLoading(false);
          })
          .catch((error) => {
            setError('Error fetching data');
            console.error(error);
            setLoading(false);
          });
    }, []);

    const getLevel = (cuenta) => {
        const length = cuenta.length;
        if (length === 1) return 1; 
        if (length === 3) return 2; 
        if (length === 5) return 3; 
        if (length === 7) return 4; 
        if (length === 9) return 5; 
        if (length === 12) return 6; 
        return 0; 
    };

    const filteredData = data.filter(cuenta => {
        const primerDigito = cuenta.cuenta.charAt(0); // Asumiendo que 'codigo' es la propiedad que contiene el número de cuenta
        return primerDigito !== '1' && primerDigito !== '2' && primerDigito !== '3' && primerDigito !== '7' && primerDigito !== '8' && primerDigito !== '4';
    });
    
    const currentItems = filteredData.filter(item => getLevel(item.cuenta) === 3);

    const chartData = {
        labels: currentItems.map(ctas => ctas.cuenta + ctas.nombre ), // Add labels for the chart
        datasets: [
            {
                data: currentItems.map(ctas => ctas.saldo_final),
                backgroundColor: [
                    '#FF6384',
                    '#36A2EB',
                    '#FFCE56',
                    '#4BC0C0',
                    '#9966FF',
                    '#FF9F40',
                ],
            },
        ],
    };

    const options = {
        plugins: {
            legend: {
                display: true,
                position: 'bottom', // Position the legend at the bottom
                labels: {
                    font: {
                        size: 8, // Set the font size for the labels
                    },
                },
            },
            tooltip: {
                callbacks: {
                    label: function(tooltipItem) {
                        return tooltipItem.label + ': ' + tooltipItem.raw; // Show label and value in tooltip
                    },
                },
            },
        },
    };

    return (
        <div className="chart" style={{ width: '180px', height: '200px' }}>
            {loading ? (
                <p>Cargando...</p>
            ) : error ? (
                <p>{error}</p>
            ) : (
                currentItems.length > 0 ? <Pie data={chartData} options={options} /> : <p>No data available</p>
            )}
        </div>
    );
};

export default PieChartComponent;
