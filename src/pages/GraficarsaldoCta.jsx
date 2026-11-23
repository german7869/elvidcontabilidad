// src/InspectionForm.jsx
import React from 'react';
import { useEffect, useState } from 'react';
import Header2 from '../componets/header2';
import './graficar.css';
import { useParams, Navigate } from 'react-router-dom';
import axiosInstance from '../utils/api';
import { BarChart,Bar,LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';


const AddcuentaForm = () => {
  const { cuenta_id } = useParams(); // Obtiene el parámetro de la URL
  const [responseMessage, setResponseMessage] = useState(''); // Estado para el mensaje de respuesta  
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [data, setData] = useState([]);
  useEffect(() => {
    // Obtener la lista de inspectores desde la API
    const fechasis = new Date();
    const anio = fechasis.getFullYear();
    const mes = String(fechasis.getMonth() + 1).padStart(2, '0'); // Los meses son 0-indexados
    const dia = String(fechasis.getDate()).padStart(2, '0');
    const fechadesde = `${anio}-01-01`;
    const fechahasta = `${anio}-${mes}-${dia}`;
    const saldosCtas = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/saldos_contable_ctas_mes/',  {
            params: {
                fecha_inicio: fechadesde,
                fecha_fin: fechahasta,
            },
        });
         
           // Filtrar las cuentas que coinciden con cuenta_id
        const filteredData = response.data.filter(cuentas =>
            cuentas.cuenta && cuentas.cuenta.includes(cuenta_id) // Verificar que cuentas.codigo no sea undefined
          );
          
        setData(filteredData);
        console.log(response.data);     
        console.log('Saldos finales:', filteredData.map(cta => ({ mes: cta.mes, cuenta: cta.cuenta, saldo_final: cta.saldo_debe, saldo_haber: cta.saldo_haber }))); 
      } catch (error) {
        console.error('Error al obtener inspectores:', error);
      }
    };

    saldosCtas();
  }, []);

  
  
  const customButtons = [
    
  ];

  if (responseMessage) {
    return <Navigate to={`/Planctas`} />;
  }
  
  return (
    <div>
      <h2>Analiss Saldos Mensuales Cta { cuenta_id } </h2>  
    <div className="containerGraficar">
    <div >
      <LineChart width={600} height={300} data={data}>
        <XAxis dataKey="mes" />
        <YAxis />
        <Tooltip />
        <CartesianGrid strokeDasharray="3 3" />
        <Line type="monotone" dataKey="mes" stroke="#8884d8" />
        <Line type="monotone" dataKey="saldo_debe " stroke="#82ca9d" />
      </LineChart>
    </div>
    <div>
        <BarChart width={600} height={300} data={data}>
            <XAxis dataKey="mes" />
            <YAxis />
            <Tooltip />
            <CartesianGrid strokeDasharray="3 3" />
            <Bar dataKey="saldo_debe" fill="#8884d8" /> {/* Use Bar instead of Line */}
            <Bar dataKey="saldo_haber" fill="#82ca9d" /> {/* Add another Bar for saldo_haber */}
        </BarChart>
    </div>
    </div> 
    </div> 
  );
};

export default AddcuentaForm;
