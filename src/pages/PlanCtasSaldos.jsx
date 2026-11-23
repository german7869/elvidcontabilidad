// src/components/ProductList.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../utils/api';
import { FaSearch } from 'react-icons/fa';
import Header2 from '../componets/header2';

import './page.css';
import './plan.css';
import { jsPDF } from 'jspdf'; // Asegúrate de importar jsPDF
import * as XLSX from "xlsx";
import image1 from '../assets/orohotel.jpeg';

const PlanCtasSaldos = () => {
  
  const [data, setData] = useState([]);
  const [searchCon, setSearchCon] = useState('');
  const itemsPerPage = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const [expandedRows, setExpandedRows] = useState({});
  const [fechadesde, setFechadesde] = useState(''); // Asegúrate de definir esta variable si la necesitas

  useEffect(() => {
    axiosInstance.get('/contabilidad/saldos_contable_list/')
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

  const getLevel = (cuenta) => {
    const length = cuenta.length;
    if (length === 1) return 1; 
    if (length === 3) return 2; 
    if (length === 5) return 3; 
    if (length === 7) return 4; 
    if (length === 9) return 5; 
    if (length === 12) return 6; 
    return 0; 
  };

  const currentItems = filtereddocumentos
    .filter(item => getLevel(item.cuenta) === 1) // Only show level 1 accounts
   
    .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const renderSubAccounts = (cuenta) => {
    const level = getLevel(cuenta);
    const subAccounts = data.filter(item => getLevel(item.cuenta) === level + 1 && item.cuenta.startsWith(cuenta));
    
    return (
      <>
        {subAccounts.map(sub => (
          <React.Fragment key={sub.cuenta}>
            <tr onClick={() => toggleRow(sub.cuenta)} style={{ cursor: 'pointer' }}>
              <td>{expandedRows[sub.cuenta] ? '-' : '+'}</td>
              <td>{sub.cuenta}</td>
              <td>{sub.nombre}</td>
              <td>{sub.saldo_final}</td>
            </tr>
            {expandedRows[sub.cuenta] && renderSubAccounts(sub.cuenta)}
          </React.Fragment>
        ))}
      </>
    );
  };

  const toggleRow = (cuenta) => {
    setExpandedRows(prev => ({ ...prev, [cuenta]: !prev[cuenta] }));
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

  const titulo = 'Plan de cuentas contables y sus saldos';

  const opcionesmenu = [
    { id: 1, path: '/Addcuenta', name: 'Nuevo', icono: '' },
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
 
        <div className="consultar-content"> {/* Cambiado a className */}
         <div style={{ width: '50%', display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' }}>
          <label><FaSearch /> Buscar </label> 
          <input
            className="search-input"
            type="text"
            placeholder="Buscar ..."
            value={searchCon}
            onChange={(e) => setSearchCon(e.target.value)}
          /> 
          </div>
          <table className="plan-tablesa">
            <thead>
              <tr>
                <th>+</th>
                <th>Codigo</th>
                <th>Nombre</th>
                <th>Saldo</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.map((ctas, index) => { // Corregido
                const tiporow = index % 2 === 0 ? 'row1' : 'row2';
                return (
                  <React.Fragment key={ctas.cuenta}>
                    <tr onClick={() => toggleRow(ctas.cuenta)} style={{ cursor: 'pointer' }} className={tiporow}>
                      <td>{expandedRows[ctas.cuenta] ? '-' : '+'}</td>
                      <td>{ctas.cuenta}</td>
                      <td>{ctas.nombre}</td>
                      <td>{ctas.saldo_final}</td>
                    </tr>
                    {expandedRows[ctas.cuenta] && renderSubAccounts(ctas.cuenta)}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ width: '90%', display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' }}>
          <button onClick={handlePrevious} disabled={currentPage === 1}  class="action-button button_opcion">Anterior</button>
          <span style={{ color: 'black' }}> Página {currentPage} de {totalPages} </span>
          <button onClick={handleNext} disabled={currentPage === totalPages} class="action-button button_opcion">Siguiente</button>
        </div>     
      </div>   
    </div>
  );
}

export default PlanCtasSaldos;
