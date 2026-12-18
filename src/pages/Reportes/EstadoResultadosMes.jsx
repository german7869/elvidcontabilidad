    
    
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

const EstadoResultadosmes = () => {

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
  const generatePDF = (data) => {

    const doc = new jsPDF();
    const logo = new Image();
    
    logo.src = image1; // Path to your logo image
    

        // Add logo to the PDF
      doc.addImage(logo, 'PNG', 2, 2, 40, 25); // Adjust the size and position as needed
    
        doc.setFontSize(9);
        doc.text('Oro hotel boutique', 111, 5);
        doc.text('Fecha imprwesion', 111, 9);
        doc.text(`________________________________________________________________________________`,10 , 29);

// Restablecer el color del texto a negro para el resto del documento
let y = 37; // Starting Y position for details

doc.setFontSize(14);
doc.text('COMPROBANTE DE EGRESO #', 40, y);
doc.text(`${numero}`, 120, y);

doc.setTextColor(0, 0, 0); // Color negro
doc.setFontSize(12);
    // Add content to the PDF
    
    
    // Verifica si la categoría ha cambiado
    y += 5;
    doc.setTextColor(0, 0, 0); // Color negro
    doc.setFontSize(10);
    // Imprime la descripción y el icono en la misma línea
    doc.text(`Fecha; `, 12, y);
    doc.text(`${fecha}`, 40, y);
    
    
    y += 7;
    doc.text(`Beneficiario; `, 12, y);
    doc.text(`${beneficiario}`, 40, y);
    
    y += 5; // Mueve hacia abajo para la siguiente línea
    doc.text(`Concepto; `, 12, y);
    doc.text(`${concepto}`, 30, y);

    y += 10;
    doc.setFillColor((144, 238, 144)); // Color rojo
    doc.rect(10, y,   190, 7, 'F')
    doc.setTextColor(255, 255, 255); // Color blanco
    y += 5;
    doc.text(`Cuenta`, 12, y);
    doc.text(`Nombre cuenta`, 40, y);
    doc.text(`Valor Debe`, 140, y);
    doc.text(`Valor haber`, 170, y); 
    doc.setTextColor(0, 0, 0); // Color negro
    y += 7;
    rows.map(async (ctas) => {
             
      if (ctas.debe > 0 ) {
        doc.text(`${ctas.cuenta}`, 10, y);
        doc.text(`${ctas.nombre}`, 30, y);
      }
      if (ctas.haber > 0 ) {
        doc.text(`${ctas.cuenta}`, 15, y);
        doc.text(`${ctas.nombre}`, 40, y);
      }

      doc.text(`${ctas.debe}`, 160, y);
      doc.text(`${ctas.haber}`, 180, y);
      y += 7;
    })

    
    
    doc.setFillColor((144, 238, 144)); // Color rojo
    doc.rect(10, y,   190, 7, 'F')
    doc.setTextColor(255, 255, 255); // Color blanco
    y += 5;
    doc.text(`Totales`, 120, y);
    doc.text(`${totaldebe}`, 160, y);
    doc.text(`${totalhaber}`, 180, y);
    y += 10; // Mueve hacia abajo para la siguiente línea
    if (y >= 265) { // Si la posición Y excede el límite de la página
      doc.setFontSize(9);
      
      doc.text(`(06) 2738 207`, 23, y);
      y += 10; // Mueve hacia abajo para la siguiente línea
    }
    if (y > 270) { // Si la posición Y excede el límite de la página
      doc.addPage(); // Agrega una nueva página
      y = 10; // Reinicia la posición Y
  }
 
  doc.setTextColor(0, 0, 0); // Color negro
    y += 10; 
    doc.text('Realizado' , 25, y);
          doc.text('Firma Solcitante', 100, y);
          y += 30; 
          doc.text(`____________________`, 25, y);
          doc.text(`____________________`, 100, y);
          y += 10; 
          doc.text(`Beneficiario: ${beneficiario}`, 25, y);
          
    
    doc.save(`comprobante_${numero}.pdf`);
    
  
 

};

  const generateExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(currentItems.map(item => ({
      Fecha: item.fecha_emision,
      Numero: item.numero_comprobante,
      Beneficiario: item.nombre_beneficiario,
      Concepto: item.concepto,
      Total_Debe: item.total_debe,
      Total_Haber: item.total_haber,
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Documentos");
    XLSX.writeFile(workbook, `documentos_diario_${new Date().toISOString().split('T')[0]}.xlsx`);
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
  const titulo = 'Esta de Resultados mensual' ;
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
                            <th>cuenta</th>
                            <th>nombre</th>
                            <th>Enero</th>
                            <th>Febrero</th>
                            <th>Marzo</th>
                            <th>Abril</th>
                            <th>Mayo</th>
                            <th>Junio</th>
                            <th>Julio</th>
                            <th>Agosto</th>
                            <th>Septiembre</th>
                            <th>Octubre</th>
                            <th>Noviembre</th>    
                            <th>Diciembre</th>

                        </tr>
                    </thead>
                    <tbody>
                    {data.map((ctas, index) => {
                      const tiporow = index % 2 === 0 ? 'row1' : 'row2';

                       return (
                        <tr key={index} className={tiporow} >
                        <td>{ctas.cuenta}</td>
                        <td>{ctas.nombre}</td>
                        <td>{ctas.mes === 1 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 2 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 3 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 4 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 5 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 6 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 7 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 8 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 9 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 10 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 11 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>
                        <td>{ctas.mes === 12 ? ctas.saldo_debe - ctas.saldo_haber : '0'}</td>

                      </tr>
                       );
                    })}
                    </tbody>
                </table>
            ) : (
                <p>No hay datos disponibles.</p>
            ) ) : (
              <p>use criterios  y consutar</p>
          )}
          </div>
          
        </div>
      </div>   
    </div>  
  );
}

export default EstadoResultadosmes;
