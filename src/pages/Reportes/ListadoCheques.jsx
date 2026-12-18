    
    
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';


import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import { FaSearch } from 'react-icons/fa';

import '../../pages/page.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";
import * as XLSX from "xlsx";
import image1 from '../../assets/orohotel.jpeg';

const ListadoCheques = () => {
  
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [fechahasta, setFechahasta] = useState('');
  const [cuentabanco, setCuentaBanco] = useState([]);
  const [selectedCuentaBanco, setSelectedCuentaBanco] = useState(null);
  const [solicitarReporte, setsolicitarReporte] = useState(false);

  let saldo = 0;
  const [cuentasList, setCuentasList] = useState([]); // To hold the list of accounts

  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // Formato YYYY-MM-DD
    setFechadesde(formattedDate);
    setFechahasta(formattedDate);
  }, []);

  useEffect(() => {
    
    const fetchCtaBco = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/cuenta_bancaria_list/');
        setCuentaBanco(response.data);

      } catch (error) {
        console.error('Error al obtener inspectores:', error);
      }
    };

    fetchCtaBco();
  }, []);
  

const handleCuentaBancoChange = async (vent) => {
  vent.preventDefault();
  setError('');
  

  const selectedCuentaBanco = JSON.parse(vent.target.value); // Obtener el documento seleccionado
      setSelectedCuentaBanco(selectedCuentaBanco);


};

    
  
  const consultarReporte = async (e) => {
    e.preventDefault();
    
    console.log('cuentabanco:', cuentabanco);
    console.log('fechadesde:', fechadesde);
    console.log('fechahasta:', fechahasta);
    setsolicitarReporte(true);
    try {
        const response = await axiosInstance.get('/contabilidad/bancos_moviemientos_list/');
        
        const datosFiltrados = response.data.filter(item => 
            item.cuenta_banco === selectedCuentaBanco.id && 
            item.numero_cheque > 0 &&
            new Date(item.fecha_vencimiento) >= new Date(fechadesde) &&
            new Date(item.fecha_vencimiento) <= new Date(fechahasta)
        );
        setData(datosFiltrados);
    } catch (error) {
        setError('Error fetching data');
        console.error(error);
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
  const titulo = 'Listado de cheques' ;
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

  return (
    <div className="app">
      <Header2 opcionesmenu={opcionesmenu}  customButtons={customButtons}  titulo={titulo}/>
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
    
        <div className="consultar-content">
          <div className="search-filtro">
            
          <div className="form-group" >
      
      <label>Cuenta Bancaria:</label>
      <select
       value={selectedCuentaBanco ? JSON.stringify(selectedCuentaBanco) : ''}
             onChange={handleCuentaBancoChange} // Llama a la función directamente
       required
      >
      <option value="">Seleccione Cuenta</option>
      {cuentabanco.map((ins) => (
        <option key={ins.id} value={JSON.stringify({ id: ins.codigo, nombre: ins.nombre,cuenta: ins.cuenta_id })}>
          {ins.nombre}
        </option>
      ))}
        
      </select>
      
       </div>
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
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Nro Cheque</th>
                            <th>Valor</th>
                            <th>pendiente</th>
                            
                            {/* Agrega más encabezados según la estructura de tus datos */}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((item, index) => (
                            <tr key={index}>
                                <td>{item.fecha_vencimiento}</td>
                                <td>{item.numero_cheque}</td>
                                <td>{item.valor}</td>
                                <td>{item.pendiente}</td>
                                
                            </tr>
                        ))}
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

export default ListadoCheques;
