// src/components/ProductList.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../utils/api';
import { FaSearch } from 'react-icons/fa';
import Header2 from '../componets/header2';
import './page.css';
import './Asientodiario.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit,FaRegFileExcel } from "react-icons/fa";
import { jsPDF } from 'jspdf';
import image1 from '../assets/orohotel.jpeg';

import * as XLSX from "xlsx";

const AsientosDiario = () => {
  //boto edita junto pdf
	//  hace pdf de todo listado
  //	hacer filtor doucmneot desde hasta
	//  buscar 
  //	mostra pie pagina
  const [opcionE, setOpcionE] = useState('editar');
  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const itemsPerPage = 4;
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [fechahasta, setFechahasta] = useState('');
  const [documento, setDocumento] = useState([]);
  const [documentos, setDocumentos] = useState([]);

  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // Formato YYYY-MM-DD
    setFechadesde(formattedDate);
    setFechahasta(formattedDate);
  }, []);
 
  
  
  useEffect(() => {
    // Obtener la lista de inspectores desde la API
    const fetchDocumentos = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/asientos_diario_list/');
        setDocumentos(response.data);

      } catch (error) {
        console.error('Error al obtener inspectores:', error);
      }
    };

    fetchDocumentos();
  }, []);


  useEffect(() => {
    axiosInstance.get('/contabilidad/asientos_diario_list/')
      .then((response) => {
        let filteredData = response.data;
  
        // Verificar si documento está seleccionado
        if (documento && documento.id) {
          // Filtrar las cuentas que coinciden con documento.id
          filteredData = filteredData.filter(item => 
            item.documento === documento.id // Check if the documento matches
          );
        }
  
        // Filtrar por fecha si las fechas están definidas
        if (fechadesde && fechahasta) {
          filteredData = filteredData.filter(item => {
            const itemFecha = new Date(item.fecha_emision); // Asegúrate de que 'fecha' es el campo correcto
            return itemFecha >= new Date(fechadesde) && itemFecha <= new Date(fechahasta);
          });
        }
  
        setData(filteredData);
      })
      .catch((error) => { 
        setError('Error fetching data');
        console.error(error);
      });
  }, [documento, fechadesde, fechahasta]); // Asegúrate de incluir las fechas en las dependencias
    
  
  const totalPages = Math.ceil(data.length / itemsPerPage);
  const currentItems = data
      .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);




  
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

const titulo = 'Listado de documentos contables' ;

  const opcionesmenu = [
    { id: 1, path: '/Addasiento', name: 'Nuevo', icono: 'FaPlusSquare'  },
    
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
    
    <div className="app">
      <Header2 opcionesmenu={opcionesmenu} customButtons={customButtons} titulo={titulo}/>    
      {error && <div className="error">{error}</div>}
      <div className='container'>
 
         <div className="consultar-content">
          <div className="search-filtro" >
          
            <label>Documento:</label>
            <select
             value={documento}
             onChange={(e) => setDocumento(JSON.parse(e.target.value))} // Parse the selected value
             required
            >
            <option value="">Seleccione Documento</option>
            {documentos.map((ins) => (
              <option key={ins.id} value={JSON.stringify({ id: ins.codigo, nombre: ins.nombre })}>
                {ins.nombre}
              </option>
            ))}
              
            </select>
           <label htmlFor="fechadesde">Fecha desde</label>
              <input
                type="date"
                value={fechadesde}
                onChange={(e) => setFechadesde(e.target.value)}
              />
              <label htmlFor="fechahasta">Fecha hasta</label>
              <input
                type="date"
                value={ fechahasta}
                onChange={(e) => setFechadesde(e.target.value)}
              />

           </div> 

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
 
            {currentItems.map(documento => ( 
              <div key={documento.id} className="document-table">
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '2px', width: '100%' }}>
                      <Link to={`/EditarAsiento/${documento.id}/${opcionE}`} style={{ textDecoration: 'none' }}>
                        <button style={{ background: '#4CAF50', color: 'white',padding: '2px 4px' }}>
                            <FaEdit style={{ fontSize: '13px' }} />
                        </button>
                      </Link>
                        
                        <button style={{ background: '#f44336', color: 'white',padding: '2px 4px'  }} > 
                          <GrDocumentPdf style={{ fontSize: '15px' }} />
                        </button>
                        
                      </div>
                <table className="table_diario">
                  <thead>
                    <tr>
                      <th>Cuenta</th>
                      <th>Beneficiario</th>
                      <th>Debe</th>
                      <th>Haber</th>
                    </tr>
                  </thead>
                  <tbody>
      <tr className='row2'>
        <td colSpan="3">{documento.fecha_emision} - {documento.documento} - {documento.numero_comprobante} Benefciario: {documento.beneficiario}  </td>
        <td >  Anulado: {documento.anulado} </td>
      </tr>
      {documento.cabecera.map((asiento, index) => {
        // Determine the row class based on the index
        const tiporow = index % 2 === 0 ? 'row1' : 'row2'; // Alternate between 'row1' and 'row2'
        return (
          <tr key={asiento.id} className={tiporow}>
            <td colSpan="2">{asiento.cuenta} - {asiento.nombre_cuenta}</td>
            <td>{asiento.valor_debe}</td>
            <td>{asiento.valor_haber}</td>
          </tr>
        );
      })}
      <tr className='row3'>
        <td colSpan="2">Concepto: {documento.concepto} </td>
        <td>{documento.total_debe}</td>
        <td>{documento.total_haber}</td>
      </tr>
               </tbody>

                </table>
              </div>
            ))}
            
        </div> 
        <div style={{ width: '90%', display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' }}>
          <button onClick={handlePrevious} disabled={currentPage === 1} className="action-button button_opcion">Anterior</button>
          <span style={{ color: 'black' }}> Página {currentPage} de {totalPages} </span>
          <button onClick={handleNext} disabled={currentPage === totalPages} className="action-button button_opcion">Siguiente</button>
        </div>    
      </div>   
    </div>  
  );
}

export default AsientosDiario;
