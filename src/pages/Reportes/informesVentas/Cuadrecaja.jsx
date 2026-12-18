    
    
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Modal from '../../componets/Modal';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';
import { FaSearch } from 'react-icons/fa';

import '../../pages/page.css';
import '../../pages/mg.css';
import { GrDocumentPdf } from "react-icons/gr";
import { FaEdit } from "react-icons/fa";
import * as XLSX from "xlsx";
import { jsPDF } from 'jspdf'; // Asegúrate de importar jsPDF
import image1 from '../../assets/orohotel.jpeg';

const MayorContable = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const itemsPerPage = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const [fechadesde, setFechadesde] = useState('');
  const [fechahasta, setFechahasta] = useState('');
  const [solicitarReporte, setsolicitarReporte] = useState(false);
  const [dateTime, setDateTime] = useState(new Date());  
  const [saldoanterior, setSaldoanterior] = useState(0);
  let saldo = 0;
  const [cuenta, setCuenta] = useState('');
  const [cuentasList, setCuentasList] = useState([]); // To hold the list of accounts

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
  const generateExcel = () => {
    // Create an array to hold the formatted data
    const formattedData = [];
    // Iterate through the data to extract the necessary information
    data.forEach(item => {
        if (Array.isArray(item.cabecera) && item.cabecera.length > 0) {
            item.cabecera.forEach(cab => {
                // Only include rows where the account matches
                if (cab.cuenta === cuenta) {
                    formattedData.push({
                        fecha: item.fecha_emision,
                        beneficiario: item.nombre_beneficiario,
                        conepto:  item.concepto,
                        SaldoAnterior: item.saldo_anterior,
                        Valor: cab.valor_debe > 0 ? cab.valor_debe : 0, // Use valor_debe if it's greater than 0
                        ValorHaber: cab.valor_haber > 0 ? cab.valor_haber : 0, // Use valor_haber if it's greater than 0
                        Saldo: cab.valor_debe - cab.valor_haber // Calculate saldo
                    });
                }
            });
        }
    });
    // Create a worksheet from the formatted data
    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Documentos");
    // Write the file
    XLSX.writeFile(workbook, `estadofinanciero_${new Date().toISOString().split('T')[0]}.xlsx`);
};

   
  
  const generatePDF = () => {
    const doc = new jsPDF();
    const logo = new Image();
    let saldo = 0; // Reset saldo for each row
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
    doc.text(`Cuenta: `, 70, y);
    doc.text(`${cuenta}`, 90, y);

    y += 10;
    doc.setFillColor(0, 0, 128); // Color verde claro
    doc.rect(10, y, 190, 7, 'F');
    doc.setTextColor(255, 255, 255); // Color blanco
    y += 5;
    doc.text(`Fecha`, 12, y);
    doc.text(`Beneficiario`, 30, y);
    doc.text(`Concepto`, 90, y);
    doc.text(`Debe`, 112, y);
    doc.text(`Haber`, 150, y); 
    doc.text(`Saldo`, 180, y); 
    doc.setTextColor(0, 0, 0); // Color negro
    y += 7;

    if (Array.isArray(data)) {
        data.forEach((ctas) => {
            y += 7; // Move down for each row
            doc.text(`${ctas.fecha_emision}`, 12, y);
            doc.text(`${ctas.nombre_beneficiario}`, 30, y);
            doc.text(`${ctas.concepto}`, 90, y);
            
            let saldo = 0; // Reset saldo for each row
            if (Array.isArray(ctas.cabecera) && ctas.cabecera.length > 0) {
                ctas.cabecera.forEach(cab => {
                  if (cab.cuenta === cuenta) { 
                  if (cab.valor_debe > 0) {         
                    doc.text(`${cab.valor_debe}`, 150, y);
                  }  
                  if (cab.valor_haber > 0) {   
                    doc.text(`${cab.valor_haber}`, 170, y);
                  } 
                    saldo += (cab.valor_debe > 0 ? cab.valor_debe : 0) - (cab.valor_haber > 0 ? cab.valor_haber : 0);
                    doc.text(`${saldo}`, 190, y);
                  }});
            } else {
                doc.text(`0`, 150, y); // Default value for debe
                doc.text(`0`, 170, y); // Default value for haber
            }
           
        });
    }

    // Add signature section
    doc.setTextColor(0, 0, 0); // Color negro
    y += 10; 
    doc.text('Realizado', 25, y);
    doc.text('Firma Solicitante', 100, y);
    y += 30; 
    doc.text(`____________________`, 25, y);
    doc.text(`____________________`, 100, y);
    
    doc.save(`mayorcta.pdf`);
};


  const opcionesmenu = [
    
   
  ];
  const titulo = 'Mayor de cuenta contable' ;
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
          <div style={{ overflowY: 'auto', maxHeight: '60vh' }}>
          {error && <p>{error}</p>}
          {solicitarReporte  ? (
            data.length > 0 ? (
                <table className="my-tablemg">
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
  {data.map((item, index) => {
    const tiporow = index % 2 === 0 ? 'row1' : 'row2';


    return (
      <tr key={index} className={tiporow}>
        <td>{item.fecha_emision}</td>
        <td>{item.nombre_beneficiario}</td>
        <td>{item.concepto}</td>

        {Array.isArray(item.cabecera) && item.cabecera.length > 0 ? (
          item.cabecera.map(cab => {
            if (cab.cuenta === cuenta) {
              saldo += ( cab.valor_debe  -  cab.valor_haber );
              
              return (
                <React.Fragment key={cab.id}>
                  <td>{cab.valor_debe > 0 ? cab.valor_debe : 0}</td>
                  <td>{cab.valor_haber > 0 ? cab.valor_haber : 0}</td>
                  <td>{saldo}</td>
                </React.Fragment>
              );
            }
            return null; // Return null if the condition is not met
          })
        ) : (
          <>
            <td>0</td>
            <td>0</td>
            <td>0</td>
          </>
        )}
      </tr>
    );
  })}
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

export default MayorContable;
