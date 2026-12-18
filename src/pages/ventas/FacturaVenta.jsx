// src/components/ProductList.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../../utils/api';

import Header2 from '../../componets/header2';
import '../page.css';
import '../factura.css';
import { GrDocumentPdf } from "react-icons/gr";

import { FaEdit, FaSearch  ,FaRegCopy , FaPlusSquare  } from 'react-icons/fa';
const FacturaVenta = () => {
  
  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const itemsPerPage = 14;
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const [documento, setDocumento] = useState([]);
  const [opcionE, setOpcionE] = useState('editar');
  const [opcionC, setOpcionC] = useState('copiar');
  
  useEffect(() => {
    axiosInstance.get('/ventas/factura_venta_list/')
      .then((response) => {
        setData(response.data);
      })
      .catch((error) => {
        setError('Error fetching data');
        console.error(error);
      });
  }, []);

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

  const generatePDF = (data) => {
    const doc = new jsPDF();
    const logo = new Image();
    
    logo.src = image1; // Path to your logo image
    
        // Add logo to the PDF
      //  doc.addImage(logo, 'PNG', 2, 2, 40, 25); // Adjust the size and position as needed

        // Add content to the PDF
        
        doc.setFontSize(22);
        doc.text('LLISTADO DE DOCUMENTOS DE DIARIO', 70, 14);

// Restablecer el color del texto a negro para el resto del documento
doc.setTextColor(0, 0, 0); // Color negro
doc.setFontSize(12);
    // Add content to the PDF
    let y = 40; // Starting Y position for details
    
    doc.text(`Desdde:`, 12, y);
    doc.text(`${fechadesde}`, 35, y);
    y += 10;
    
    currentItems.forEach((detalle) => {
    // Verifica si la categoría ha cambiado
   
    doc.setTextColor(0, 0, 0); // Color negro
    doc.setFontSize(10);
    // Imprime la descripción y el icono en la misma línea
    doc.text(`Fecha; `, 12, y);
    doc.text(`${detalle.fecha_emision}`, 40, y);
    doc.text(`Numero; `, 70, y);
    doc.text(`${detalle.numero_comprobante}`, 100, y);
    y += 7;
    doc.text(`Beneficiario; `, 12, y);
    doc.text(`${detalle.nombre_beneficiario}`, 40, y);

    y += 10;
    doc.setFillColor((144, 238, 144)); // Color rojo
    doc.rect(12, y,   190, 7, 'F')
    doc.setTextColor(255, 255, 255); // Color blanco
    y += 5;
    doc.text(`Cuenta`, 12, y);
    doc.text(`Nombre cuenta`, 40, y);
    doc.text(`Valor Debe`, 140, y);
    doc.text(`Valor haber`, 160, y); 
    doc.setTextColor(0, 0, 0); // Color negro
    y += 7;
    detalle.cabecera.forEach((ctas) => {
      
      doc.text(`${ctas.cuenta}`, 12, y);
      doc.text(`${ctas.nombre_cuenta}`, 25, y);
      doc.text(`${ctas.valor_debe}`, 160, y);
      doc.text(`${ctas.valor_haber}`, 180, y);
      y += 7;
    })

    y += 5; // Mueve hacia abajo para la siguiente línea
    doc.setFillColor((144, 238, 144)); // Color rojo
    doc.rect(12, y,   190, 7, 'F')
    doc.setTextColor(255, 255, 255); // Color blanco
    y += 5; // Mueve hacia abajo para la siguiente línea
    doc.text(`Concepto; `, 12, y);
    doc.text(`${detalle.concepto}`, 30, y);
    doc.text(`totales`, 120, y);
    doc.text(`${detalle.total_debe}`, 160, y);
    doc.text(`${detalle.total_haber}`, 180, y);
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
});
    doc.save(`informe_${data.numero_informe}.pdf`);
    setRedirect(true);
};

  // Function to get the start and end dates of the current week
  const getCurrentWeekDates = () => {
    const today = new Date();
    const firstDayOfWeek = today.getDate() - today.getDay(); // Sunday
    const lastDayOfWeek = firstDayOfWeek + 6; // Saturday
    const startDate = new Date(today.setDate(firstDayOfWeek));
    const endDate = new Date(today.setDate(lastDayOfWeek));
    return { startDate, endDate };
  };

  const { startDate, endDate } = getCurrentWeekDates();

  
  const titulo = 'Listado Favturas de Venta' ;
  
  
  const handleNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  
  const filteredvtas = data.filter(documento => 
    documento.i502_numero && documento.i502_numero > 0
  );  

  const currentItems = filteredvtas.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredvtas.length / itemsPerPage);

  const opcionesmenu = [
    { id: 1, path: '/AddFactura', name: 'Nuevo', icono: 'FaPlusSquare' },
    { id: 2, path: '/pdf', name: 'pdf', icono: 'FaFilePdf' },
    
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



  return (
    <div >
      <Header2  opcionesmenu={opcionesmenu} customButtons={customButtons} titulo={titulo} />
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
       
     
          
          <div className="search-container">
            <label><FaSearch /> Buscar </label> 
            <input
              className="search-input"
              type="text"
              placeholder="Buscar ..."
              value={searchCon}
              onChange={(e) => setSearchCon(e.target.value)}
              
            /> 
          </div>
        
        <table className="factura_table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Nro</th>
                  <th>Cliente</th>
                  <th>Subtotal</th>
                  <th>Impuesto</th>
                  <th>Total</th>
                  <th>Anulado</th>
                  <th>opciones</th>
                </tr>
              </thead>
        {currentItems.map(documento => (
          
                <tr key={documento.id}>
                  <td >{documento.i502_fec_emision}  </td>            
                  <td >{documento.i502_numero}  </td>
                  <td >{documento.i502_cliente} {documento.nombre_cliente} </td> 
                  <td >{documento.i502_subtotal}  </td> 
                  <td >{documento.i502_val_impuesto_iva}  </td>
                  <td >{documento.i502_total}  </td>
                  <td >{documento.i502_anulado}  </td>
                  <td > <div className="button-container">
                       <Link to={`/EditarCta/${documento.id}/${opcionE}`} >
                          <button className="action-button edit" >
                              <FaEdit  />
                               
                          </button>
                      </Link> 

                      
                      <Link to={`/copiarCta/${documento.id}/${opcionC}`} >
                      <button className="action-button copiar">
                        <FaRegCopy  />
                        
                       </button></Link>
                      
                     
                       </div>  </td>
        
                  </tr>
                
                        
          
        ))}
        </table>
        <div style={{ width:'100%',display: 'flex', flexDirection: 'row',color: 'white' }}>
          <button onClick={handlePrevious} disabled={currentPage === 1}>Anterior</button>
          <span> Página {currentPage} de {totalPages} </span>
          <button onClick={handleNext} disabled={currentPage === totalPages}>Siguiente</button>
        </div>     
      </div>   
  
    </div>
  );
}

export default FacturaVenta;
