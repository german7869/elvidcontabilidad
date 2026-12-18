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

const BalanceGeneral = () => {
  const [dateTime, setDateTime] = useState(new Date());  
  const [loading, setLoading] = useState(false);
  const [solicitarReporte, setsolicitarReporte] = useState(false);
  const [data, setData] = useState([]);
 
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [fechahasta, setFechahasta] = useState('');
  const [cuenta, setCuenta] = useState('');
  const [cuentasList, setCuentasList] = useState([]);

  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    setFechadesde(formattedDate);
    setFechahasta(formattedDate);
  }, []);

 
  useEffect(() => {
    axiosInstance.get('/contabilidad/asientos_detalle_list/')
      .then((response) => {
        setData(response.data);
      })
      .catch((error) => {
        setError('Error fetching data');
        console.error(error);
      });
  }, []);

  const openAccountModal = () => {
    setIsModalOpen(true);
  };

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

        const filteredData = response.data.filter(cuenta => {
            const primerDigito = cuenta.cuenta.charAt(0);
            return  primerDigito !== '7' && primerDigito !== '8';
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
    return null;
};
const getrowcss = (cuenta) => {
    
    const nivel = cuenta;
    if (nivel === 1) return 'highlight-row';
    if (nivel === 2) return 'nivel2';
    if (nivel === 3) return 'nivel3';
    if (nivel === 4) return 'nivel4';
    if (nivel === 5) return 'nivel5';
    if (nivel === 6) return 'nivel6';
    return null;
    
    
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
  const doc = new jsPDF('l'); // 'l' for landscape orientation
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
  let x = y; // Starting Y position for details
  doc.setFontSize(14);
  doc.text('ESTADO DE SITUACION FINANCIERA', 40, y);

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
  x=y;
  if (Array.isArray(data)) {
   {data.filter(ctas => (ctas.cuenta.charAt(0) === "1" ) && (ctas.saldo_final !== 0)) 
    
     .map((ctas, index) => {
    
          doc.text(`${ctas.nombre}`, 10, y);
          doc.text(`${ctas.saldo_final}`, 150, y);
          
          y += 7;
        })}
        
        {data.filter(ctas => (ctas.cuenta.charAt(0) === "2" || ctas.cuenta.charAt(0) === "3") && (ctas.saldo_final !== 0)) 
        .map((ctas, index) => {
          
               doc.text(`${ctas.nombre}`, 155, x);
               doc.text(`${ctas.saldo_final}`, 250, x);
               
               x += 7;
             })}   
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
  
  doc.save(`estadofinaciera.pdf`);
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
const titulo = 'Balacnce General' ;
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
          
          {solicitarReporte  ? (
              
          <div style={{ overflowY: 'auto', maxHeight: '60vh', display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ flex: 1, marginRight: '10px' }}>
              
              <table className="my-table">
                <thead>
                  <tr>
                    <th>cuenta</th>
                    <th>nombre</th>
                    <th>Saldo Anterior</th>
                    <th>valor</th>
                   
                  </tr>
                </thead>
                <tbody>
                  {data.filter(ctas => ctas.cuenta.charAt(0) === "1" && ctas.saldo_final !== 0)
                  .map((ctas, index) => {
                    const columnIndex = getColumnIndex(ctas.cuenta);
                    const rowClass = getrowcss(columnIndex);
                    return (
                    <tr key={index} className={rowClass}>
                      <td ><Link to= {`/MovimientosCta/${ctas.cuenta}`} >{ctas.cuenta}</Link></td>
                      <td>{ctas.nombre}</td>
                      <td>{ctas.saldo_final}</td>
                    </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ flex: 1 }}>
              
              <table className="my-table">
                <thead>
                  <tr>
                    <th>cuenta</th>
                    <th>nombre</th>
                    <th>valor</th>
                  </tr>
                </thead>
                <tbody>
                  {data.filter(ctas => (ctas.cuenta.charAt(0) === "2" || ctas.cuenta.charAt(0) === "3") && (ctas.saldo_final !== 0))
                    .map((ctas, index) => {
                       
                        const columnIndex = getColumnIndex(ctas.cuenta);
                        const rowClass = getrowcss(columnIndex);
                    return (
                      <tr key={index} className={rowClass}>
                      <td>{ctas.cuenta}</td>
                      <td ><Link to= {`/Movimientoscta/${ctas.cuenta}`} >{ctas.cuenta}</Link></td>
                      <td>{ctas.nombre}</td>
                      <td>{ctas.saldo_final}</td>
                    </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
           ) : (
            <p>use criterios  y consutar</p>
        )} 
        </div>
      </div>   
    </div>  
  );
}

export default BalanceGeneral;
