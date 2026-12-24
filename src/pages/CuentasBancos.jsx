// src/components/ProductList.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../utils/api';
import { FaSearch } from 'react-icons/fa';
import Header2 from '../componets/header2';
import './page.css';
import './ctabanco.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";
import { FaListAlt } from "react-icons/fa";
import { jsPDF } from 'jspdf';
import image1 from '../assets/orohotel.jpeg';

const CtasBancariasList = () => {
  //boto edita junto pdf
	//  hace pdf de todo listado
  //	hacer filtor doucmneot desde hasta
	//  buscar 
  //	mostra pie pagina
  
  const [opcionE, setOpcionE] = useState('editar');
  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const itemsPerPage = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  
  

  
 


  useEffect(() => {
    axiosInstance.get('/contabilidad/cuenta_bancaria_list/')
      .then((response) => {
        setData(response.data);
      })
      .catch((error) => {
        setError('Error fetching data');
        console.error(error);
      });
  }, []);

  

  const totalPages = Math.ceil(data.length / itemsPerPage);
  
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

  const currentItems = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const generatePDF = (data) => {
    const doc = new jsPDF();
    const logo = new Image();
    
    logo.src = image1; // Path to your logo image
    
        // Add logo to the PDF
        doc.addImage(logo, 'PNG', 2, 2, 40, 25); // Adjust the size and position as needed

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

const titulo = 'Listado de Cuentas Bancarias' ;

  const opcionesmenu = [
    { id: 1, path: '/AddCtasBanco', name: 'Nuevo', icono: '' },
    
  ];
  const customButtons = [
    
    {
      label: 'pdf',
      onClick: generatePDF, 
      icono: 'FaFilePdf',
    },
    
  ];


  return (
    
   <div className="app">
     
     <div className='container'>
        <Header2  opcionesmenu={opcionesmenu} customButtons={customButtons} titulo={titulo}/>   
          
        {error && <div className="error">{error}</div>}
         <div className="consultar-content">
 
                <table className="table-ctabco">
                  <thead>
                    <tr>
                      <th>Codigo de Cuenta</th>
                      <th>Tipo cta</th>
                      <th>Representante</th>
                      <th>Nombre</th>
                      <th>Banco</th>
                      <th>Cuenta Contable</th>
                      <th>opciones</th>
                    </tr>
                  </thead>
                  <tbody>
      
                  
                  {currentItems.map((ctas, index) => {

                    const tiporow = index % 2 === 0 ? 'row1' : 'row2';
                     return (
                    <tr key={ctas.codigo} className={tiporow}>
                       <td >{ctas.codigo} </td>
                        <td>{ctas.tipo_cuenta}</td>
                        <td>{ctas.representante}</td>
                        <td>{ctas.nombre}</td>
                        <td>{ctas.banco}</td>
                        <td>{ctas.cuenta}</td>
                        <td>
                          <div className="ctas-bank-actions">
                            <Link to={`/EditCtasBanco/${ctas.codigo}/${opcionE}`} aria-label={`Editar ${ctas.nombre}`}>
                              <FaEdit className="ctas-bank-action-icon" aria-hidden="true" />
                            </Link>
                            <Link
                              to={`/MovimientosBanco/${encodeURIComponent(ctas.id ?? ctas.codigo)}`}
                              aria-label={`Ver movimientos de ${ctas.nombre}`}
                            >
                              <FaListAlt className="ctas-bank-action-icon" aria-hidden="true" />
                            </Link>
                          </div>
                      </td>
                    </tr>
                    );
                    })}
      
                  </tbody>

                </table>
         </div>
    </div>
         <div>
              <button onClick={handlePrevious} disabled={currentPage === 1}>Anterior</button>
              <span> Página {currentPage} de {totalPages} </span>
              <button onClick={handleNext} disabled={currentPage === totalPages}>Siguiente</button>
          </div>     
   </div>   
    
  );
}

export default CtasBancariasList;
