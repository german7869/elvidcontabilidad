    
    
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';


import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import { FaSearch } from 'react-icons/fa';

import '../../pages/page.css';
import '../../pages/estadof.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";
import * as XLSX from "xlsx";
import { jsPDF } from 'jspdf'; // Asegúrate de importar jsPDF
import image1 from '../../assets/orohotel.jpeg';

const EstadoResultados = () => {
  const [dateTime, setDateTime] = useState(new Date());  
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [fechahasta, setFechahasta] = useState('');
  const [solicitarReporte, setsolicitarReporte] = useState(false);

  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // Formato YYYY-MM-DD
    setFechadesde(formattedDate);
    setFechahasta(formattedDate);
  }, []);


  

  useEffect(() => {
    const fetchctas = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/plan_ctas_list/');
        setCuentasList(response.data); // Store the fetched accounts
      } catch (error) {
        console.error('Error al obtener cuentas:', error);
      }
    };

    fetchctas();
  }, []);

  
  
  
  const consultarReporte = async (e) => {
    e.preventDefault();
    setsolicitarReporte(true);
    try {
        const response = await axiosInstance.get('/contabilidad/saldos_contable_hasta_list/',  {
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


        
    } catch (err) {
        setError('Error al cargar los saldos');
    } finally {
        setLoading(false);
    }
};

const getColumnIndex = (cuenta) => {
    const length = cuenta.length;
    if (length === 1) return 1;
    if (length === 3) return 2;
    if (length === 5) return 3;
    if (length === 7) return 4;
    if (length === 9) return 5;
    return null; // Si no coincide con ninguna longitud
  };

  const handleAccountSelect = (selectedAccount) => {
    setCuenta(selectedAccount); // Set the selected account
    setIsModalOpen(false); // Close the modal
  };

  const handleChange = (e) => {
    const selectedValue = e.target.value;
    setCuenta(selectedValue);

    // Open modal if the input is empty or if you want to allow selection
    if (selectedValue === '') {
      openAccountModal();
    }
  };
  const generateExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(data.map(item => ({
      Cuenta: item.cuenta,
      Nombre: item.nombre,
      SaldoAnterior: item.saldo_anterior,
      Valor: item.saldo_final,
      
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Documentos");
    XLSX.writeFile(workbook, `estadofinanciero_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

   
  
  const generatePDF = () => {
    const doc = new jsPDF();
    const logo = new Image();
    
    logo.src = image1; // Path to your logo image

    // Add logo to the PDF
    doc.addImage(logo, 'PNG', 2, 2, 40, 25); // Adjust the size and position as needed

    doc.setFontSize(9);
    doc.text('Oro hotel boutique', 111, 5);
    doc.text('Fecha impresión', 80, 9);
    doc.text(`${dateTime.toLocaleString()}`, 115, 9);
    
    doc.text(`________________________________________________________________________________`, 10, 29);

    let y = 37; // Starting Y position for details
    doc.setFontSize(14);
    doc.text('ESTADO DE RESULTADOS', 40, y);

    doc.setTextColor(0, 0, 0); // Color negro
    doc.setFontSize(12);
    
    // Add content to the PDF
    y += 5;
    doc.setTextColor(0, 0, 0); // Color negro
    doc.setFontSize(10);
    doc.text(`Fecha desde: `, 12, y);
    doc.text(`${fechadesde}`, 40, y);
    doc.text(`Fecha hasta: `, 70, y);
    doc.text(`${fechahasta}`, 90, y);
    
    y += 10;
    doc.setFillColor(0, 0, 128); // Color verde claro
    doc.rect(10, y, 190, 7, 'F');
    doc.setTextColor(255, 255, 255); // Color blanco
    y += 5;
    doc.text(`Cuenta`, 12, y);
    doc.text(`Nombre cuenta`, 40, y);
    doc.text(`Saldo Anterior`, 120, y);
    doc.text(`Valor Debe`, 150, y); 
    doc.text(`Valor Haber`, 180, y); 
    doc.setTextColor(0, 0, 0); // Color negro
    y += 7;

    if (Array.isArray(data)) {
        data.forEach((ctas) => {
            doc.text(`${ctas.cuenta}`, 12, y);
            doc.text(`${ctas.nombre}`, 40, y);
            doc.text(`${ctas.saldo_final}`, 190, y);
            
            y += 7;
        });
    }

    // Add totals row
    doc.setFillColor(0, 0, 128); // Color verde claro
    doc.rect(10, y, 190, 7, 'F');
    doc.setTextColor(255, 255, 255); // Color blanco
    y += 5;
    doc.text(`Totales`, 120, y);
    doc.text(`${0}`, 160, y); // Replace with actual total values
    doc.text(`${0}`, 180, y); // Replace with actual total values
    y += 10; // Move down for the next line

    // Add signature section
    doc.setTextColor(0, 0, 0); // Color negro
    y += 10; 
    doc.text('Realizado', 25, y);
    doc.text('Firma Solicitante', 100, y);
    y += 30; 
    doc.text(`____________________`, 25, y);
    doc.text(`____________________`, 100, y);
    
    doc.save(`estadoresultados.pdf`);
};

  const opcionesmenu = [
    
  ];

  const customButtons = [
    {
      label: 'pdf',
      onClick: generatePDF, 
      icono: 'FaFilePdf',
    },
    {
      label: 'Ecxel',
      onClick: generateExcel, 
      icono: 'FaRegFileExcel',
    },

  ];
  const titulo = 'Estado de Resultados ' ;
  return (
    <div className="app">
      <Header2 opcionesmenu={opcionesmenu} customButtons={customButtons} titulo={titulo} /> 
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
        
        <div className="consultar-content">
          <div className="search-filtro">
            
            
            <label htmlFor="fechadesde">Fecha desde</label>
            <input
              type="date"
              value={fechadesde}
              onChange={(e) => setFechadesde(e.target.value)}
            />
            <label htmlFor="fechahasta">Fecha hasta</label>
            <input
              type="date"
              value={fechahasta}
              onChange={(e) => setFechahasta(e.target.value)}
            />
          </div>
          <div >
          <button  onClick={consultarReporte}  className="action-button button_opcion"  >CONSULTAR</button>
          </div>
          <div style={{ overflowY: 'auto', maxHeight: '60vh' }}>
          {error && <p>{error}</p>}
          {solicitarReporte  ? (
            data.length > 0 ? (
              
                <table className="my-tableef">
                    <thead>
                        <tr>
                            

                            
                            {/* Agrega más encabezados según la estructura de tus datos */}
                        </tr>
                    </thead>
                    <tbody>
                    {data.filter(ctas => ctas.saldo_final !== 0)
                    .map((ctas, index) => {
                      const columnIndex = getColumnIndex(ctas.cuenta);
                      let rowClass;
                      switch (columnIndex) {
                        case 1:
                            rowClass = 'highlight-row';
                            break;    
                            
                        case 2:
                            rowClass = 'nivel2';
                            break;
                        case 3:
                                rowClass = 'nivel3';
                                break;
                        case 4:
                            rowClass = 'nivel4';
                            break;
                        case 5:
                            rowClass = 'nivel5';
                            break;
                        case 6:
                            rowClass = 'nivel6';
                            break;
                        default:
                            rowClass = '';
                    }
                       return (
                        <tr key={index} className={rowClass}>
                        <td>{ctas.cuenta}</td>
                        
                        <td>
                                {(columnIndex === 5 || columnIndex === 6) 
                                ? <span style={{ marginLeft: '3em' }}>{ctas.nombre}</span>
                                : (columnIndex === 2 
                                    ? ctas.nombre.toUpperCase() 
                                    : ctas.nombre)
                                }
                            </td>
                      
                        <td>{columnIndex === 6 || columnIndex === 5 || columnIndex === 4 ? ctas.saldo_final : ''}</td>
                        
                        <td>{columnIndex === 3 || columnIndex === 2 ? ctas.saldo_final : ''}</td>
                        
                        <td>{columnIndex === 1 ? ctas.saldo_final : ''}</td>
                                              
                      </tr>
                       );
                    })}
                    </tbody>
                </table>
            ) : (
                <p>No hay datos disponibles.</p>
            )  ) : (
              <p>use criterios  y consutar</p>
          )}
          </div>
          
        </div>
      </div>   
    </div>  
  );
}

export default EstadoResultados;
