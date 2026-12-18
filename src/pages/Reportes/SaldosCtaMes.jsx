    
    
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Modal from '../../componets/Modal';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import { FaSearch } from 'react-icons/fa';

import '../../pages/page.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";
import * as XLSX from "xlsx";
import image1 from '../../assets/orohotel.jpeg';

const SaldosCtames = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const itemsPerPage = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [fechahasta, setFechahasta] = useState('');
  const [cuenta, setCuenta] = useState('');
  const [saldoanterior, setSaldoanterior] = useState(0);
  let saldo = 0;
  const [cuentasList, setCuentasList] = useState([]); // To hold the list of accounts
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
    setIsModalOpen(true); // Open the modal
  };

  const consultarReporte = async (e) => {
    e.preventDefault();
    setsolicitarReporte(true);
    try {
        const response = await axiosInstance.get('/contabilidad/asientos_detalle_list/');
        
        const datosFiltrados = response.data.filter(item => 
          item.cabecera.some(cab => cab.cuenta === cuenta)
      );
        setData(datosFiltrados);
    } catch (error) {
        setError('Error fetching data');
        console.error(error);
    }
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

  const titulo = 'Saldo de cuenta mes' ;
  return (
    <div className="app">
      <Header2 opcionesmenu={opcionesmenu} customButtons={customButtons} titulo={titulo} /> 
      
      {error && <div className="error">{error}</div>}
      
      <div className='container'>
        
        <div className="consultar-content">
          <div className="search-filtro">
            <label>Cuenta contable:</label>
            <input
              style={{ width: '95%' }}
              type="text"
              value={cuenta}
              onChange={handleChange}
              onFocus={openAccountModal} // Open modal on focus
            />
            <button
              style={{ backgroundColor: 'white', width: '8%' }}
              type="button"
              onClick={openAccountModal} // Open modal on button click
            >
              🔍
            </button>

            {isModalOpen && (
              <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                accounts={cuentasList} // Pass the list of accounts to the modal
                onSelect={handleAccountSelect} // Handle account selection
              />
            )}
            
            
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
          <div>
          {error && <p>{error}</p>}
          {solicitarReporte  ? (
            data.length > 0 ? (
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Beneficiario</th>
                            <th>concepto</th>
                            <th>Debe</th>
                            <th>Haber</th>   
                            <th>Saldo</th>
                            {/* Agrega más encabezados según la estructura de tus datos */}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((item, index) => (
                            <tr key={index}>
                                <td>{item.fecha_emision}</td>
                                <td>{item.nombre_beneficiario}</td>
                                <td>{item.concepto}</td>
                                {Array.isArray(item.cabecera) && item.cabecera.length > 0 ? (
                                  item.cabecera.map(cab => {
                                    saldo +=  
                                     (cab.valor_debe > 0 ? cab.valor_debe : 0)  
                                     - (cab.valor_haber > 0 ? cab.valor_haber : 0);
                                    
                                    return (
                                    <React.Fragment key={cab.id}>
                                      <td>{cab.valor_debe > 0 ? cab.valor_debe : 0}</td>
                                      <td>{cab.valor_haber > 0 ? cab.valor_haber : 0}</td>
                                      <td>{saldo}</td>
                                    </React.Fragment>
                                    )
                                  })
                                ) : (
                                  <>
                                    <td>0</td>
                                    <td>0</td>
                                  </>
                                )}
                                {/* Asegúrate de que estos campos existan en tus datos */}
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p>No hay datos disponibles.</p>
            )) : (
              <p>use criterios  y consutar</p>
          )}
          </div>
          
        </div>
      </div>   
    </div>  
  );
}

export default SaldosCtames;
