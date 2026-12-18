// src/components/ProductList.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../utils/api';
import Header2 from '../componets/header2';
import { FaEdit, FaSearch  ,FaRegCopy ,FaPlusSquare } from 'react-icons/fa';
import { BsFileEarmarkBarGraph } from "react-icons/bs";
import './page.css';
import './plan.css';
import { jsPDF } from 'jspdf'; // Asegúrate de importar jsPDF
import * as XLSX from "xlsx";
import image1 from '../assets/orohotel.jpeg';

const PlanCtas = () => {
  
  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const itemsPerPage = 12;
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const opcionE = 'editar';
  const opcionC = 'copiar';

  const fechadesde = '';

  useEffect(() => {
    axiosInstance.get('/contabilidad/plan_ctas_list/')
      .then((response) => {
        setData(response.data);
      })
      .catch((error) => {
        setError('Error fetching data');
        console.error(error);
      });
  }, []);

  const filtereddocumentos = data.filter(documentos =>
    documentos.nombre.toLowerCase().includes(searchCon.toLowerCase())
  );

  const totalPages = Math.ceil(filtereddocumentos.length / itemsPerPage);
  const currentItems = filtereddocumentos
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
    
    logo.src = image1; // Asegúrate de que image1 esté definida
    
    doc.addImage(logo, 'PNG', 2, 2, 40, 25);
    doc.setFontSize(22);
    doc.text('LLISTADO DE DOCUMENTOS DE DIARIO', 70, 14);
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    
    let y = 40; 
    doc.text(`Desde:`, 12, y);
    doc.text(`${fechadesde}`, 35, y);
    y += 10;
    
    currentItems.forEach((detalle) => {
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.text(`Fecha: `, 12, y);
      doc.text(`${detalle.fecha_emision}`, 40, y);
      doc.text(`Numero: `, 70, y);
      doc.text(`${detalle.numero_comprobante}`, 100, y);
      y += 7;
      doc.text(`Beneficiario: `, 12, y);
      doc.text(`${detalle.nombre_beneficiario}`, 40, y);
      y += 10;
      doc.setFillColor(144, 238, 144);
      doc.rect(12, y, 190, 7, 'F');
      doc.setTextColor(255, 255, 255);
      y += 5;
      doc.text(`Cuenta`, 12, y);
      doc.text(`Nombre cuenta`, 40, y);
      doc.text(`Valor Debe`, 140, y);
      doc.text(`Valor haber`, 160, y); 
      doc.setTextColor(0, 0, 0);
      y += 7;
      detalle.cabecera.forEach((ctas) => {
        doc.text(`${ctas.cuenta}`, 12, y);
        doc.text(`${ctas.nombre_cuenta}`, 25, y);
        doc.text(`${ctas.valor_debe}`, 160, y);
        doc.text(`${ctas.valor_haber}`, 180, y);
        y += 7;
      });
      y += 5;
      doc.setFillColor(144, 238, 144);
      doc.rect(12, y, 190, 7, 'F');
      doc.setTextColor(255, 255, 255);
      y += 5;
      doc.text(`Concepto: `, 12, y);
      doc.text(`${detalle.concepto}`, 30, y);
      doc.text(`totales`, 120, y);
      doc.text(`${detalle.total_debe}`, 160, y);
      doc.text(`${detalle.total_haber}`, 180, y);
      y += 10;
      if (y >= 265) {
        doc.setFontSize(9);
        doc.text(`(06) 2738 207`, 23, y);
        y += 10;
      }
      if (y > 270) {
        doc.addPage();
        y = 10;
      }
    });
    doc.save(`informe_${data.numero_informe}.pdf`);
  };

  const titulo = 'Plan de cuentas contables ';

  const opcionesmenu = [
    { id: 1, path: '/Addcuenta', name: 'Nuevo', icono: 'FaPlusSquare' },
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
      <div className='container'>
        <Header2 opcionesmenu={opcionesmenu} customButtons={customButtons} titulo={titulo} /> 
      
        {error && <div className="error">{error}</div>}
 
        <div className="consultar-content plan-accounts-list">
         <div className="plan-accounts-search">
          <label><FaSearch /> Buscar </label> 
          <input
            className="search-input"
            type="text"
            placeholder="Buscar ..."
            value={searchCon}
            onChange={(e) => setSearchCon(e.target.value)}
          /> 
          </div>
          <div className="table-responsive">
            <table className="plan-table">
              <thead>
                <tr>
                  <th>Codigo</th>
                  <th>Nombre</th>
                  <th>Opciones</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((ctas, index) => {
                  const tiporow = index % 2 === 0 ? 'row1' : 'row2';
                  return (
                    <tr key={ctas.cuenta} className={tiporow}>
                      <td><Link to={`/MovimientosCta/${ctas.codigo}`}>{ctas.codigo}</Link></td>
                      <td>{ctas.nombre}</td>
                      <td>
                        <div className="button-container">
                          <Link to={`/EditarCta/${ctas.codigo}/${opcionE}`}>
                            <button className="action-button edit" aria-label={`Editar ${ctas.nombre}`}>
                              <FaEdit />
                            </button>
                          </Link>
                          <Link to={`/copiarCta/${ctas.codigo}/${opcionC}`}>
                            <button className="action-button copiar" aria-label={`Copiar ${ctas.nombre}`}>
                              <FaRegCopy />
                            </button>
                          </Link>
                          <Link to={`/graficarCta/${ctas.codigo}`}>
                            <button className="action-button view" aria-label={`Ver gráfico de ${ctas.nombre}`}>
                              <BsFileEarmarkBarGraph />
                            </button>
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
        <div className="plan-accounts-pagination">
          <button onClick={handlePrevious} disabled={currentPage === 1} className="action-button button_opcion">Anterior</button>
          <span> Página {currentPage} de {totalPages} </span>
          <button onClick={handleNext} disabled={currentPage === totalPages} className="action-button button_opcion">Siguiente</button>
        </div>     
      </div>   
    </div>
  );
}

export default PlanCtas;
