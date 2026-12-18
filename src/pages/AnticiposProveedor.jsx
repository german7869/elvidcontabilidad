// src/components/ProductList.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../utils/api';
import { FaSearch } from 'react-icons/fa';
import Header from '../componets/Header';
import './page.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";
import { jsPDF } from 'jspdf';
import image1 from '../assets/logo.jpeg';

const AnticipoProveedor = () => {
  //boto edita junto pdf
	//  hace pdf de todo listado
  //	hacer filtor doucmneot desde hasta
	//  buscar 
  //	mostra pie pagina

  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const itemsPerPage = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [fechahasta, setFechahasta] = useState('');
  const [proveedores, setProveedores] = useState([]);
  const [proveedorSeleccionado, setProveedorSeleccionado] = useState('');

  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // Formato YYYY-MM-DD
    setFechadesde(formattedDate);
    setFechahasta(formattedDate);
  }, []);

  useEffect(() => {
    axiosInstance.get('/contabilidad/asientos_diario_list/')
      .then((response) => {
        setData(response.data);
      })
      .catch((error) => {
        setError('Error fetching data');
        console.error(error);
      });
  }, []);

  useEffect(() => {
    axiosInstance.get('/compras/Proveedor_list/')
      .then((response) => {
        setProveedores(response.data);
      })
      .catch((error) => {
        setError('No se pudieron cargar los proveedores.');
        console.error('Error al cargar proveedores:', error);
      });
  }, []);

  const getBeneficiaryName = (entry) =>
    entry.nombre_beneficiario ||
    proveedores.find((proveedor) => String(proveedor.codigo) === String(entry.beneficiario))?.nombre ||
    entry.beneficiario ||
    '';

  const filtereddocumentos = data.filter((entry) => {
    const searchText = `${entry.documento ?? ''} ${getBeneficiaryName(entry)}`.toLowerCase();
    const matchesSearch = searchText.includes(searchCon.toLowerCase());
    const matchesProvider = !proveedorSeleccionado ||
      String(entry.beneficiario) === proveedorSeleccionado;
    return matchesSearch && matchesProvider;
  });

  const totalPages = Math.ceil(filtereddocumentos.length / itemsPerPage);
  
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

  const currentItems = filtereddocumentos.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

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


  const opcionesmenu = [
    { id: 1, path: '/AgregarCta', name: 'Nuevo', icono: '' },
    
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
      <Header opcionesmenu={opcionesmenu} customButtons={customButtons} titulo="Anticipos a proveedores" />
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
    <div className="consultar-content">
       <div className="search-filtro" >
       
        <label>Proveedor:</label>
        <select
         value={proveedorSeleccionado}
         onChange={(e) => {
           setProveedorSeleccionado(e.target.value);
           setCurrentPage(1);
         }}
        >
        <option value="">Todos los proveedores</option>
        {proveedores.map((proveedor) => (
          <option key={proveedor.codigo} value={proveedor.codigo}>
            {proveedor.nombre}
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
            value={fechahasta}
            onChange={(e) => setFechahasta(e.target.value)}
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
        </div>
 

        {currentItems.map(documento => (
          <div key={documento.id} className="document-table">
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', width: '100%' }}>
                  <Link to={`/EditarCta/${documento.id}`} style={{ textDecoration: 'none' }}>
                    <button style={{ background: 'white', color: '#2d5c8c' }}>
                        <FaEdit style={{ fontSize: '20px' }} />
                    </button>
                  </Link>
                    
                    <button style={{ background: 'white', color: '#2d5c8c' }} > 
                       <GrDocumentPdf style={{ fontSize: '20px' }} />
                    </button>
                    
                  </div>
            <table className="my-table">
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
    <td colSpan="4">{documento.fecha_emision} - {documento.documento} - {documento.numero} {getBeneficiaryName(documento)}</td>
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
        
        <div>
          <button onClick={handlePrevious} disabled={currentPage === 1}>Anterior</button>
          <span> Página {currentPage} de {totalPages} </span>
          <button onClick={handleNext} disabled={currentPage === totalPages}>Siguiente</button>
        </div>     
      </div>   
    </div>  
  );
}

export default AnticipoProveedor;
