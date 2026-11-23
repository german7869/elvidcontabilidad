// src/InspectionForm.jsx
import React from 'react';
import { useEffect, useLayoutEffect, useState } from 'react';

import Modal  from '../componets/Modal';
import Header3 from '../componets/Header3';

import '../componets/mensaje.css'; // Asegúrate de crear un archivo CSS para estilos
import { jsPDF } from 'jspdf';
import image1 from '../assets/orohotel.jpeg';

import './form.css'
import './tab.css'
import { useParams } from 'react-router-dom';
import axiosInstance from '../utils/api';
import { useNavigate } from 'react-router-dom';
import Asientosdiario from './Asientosdiario';
import { Navigate } from 'react-router-dom';
import AsientosDiario from './Asientosdiario';


import { FaEdit, FaSearch  ,FaRegCopy,FaTrash  } from 'react-icons/fa';

const PagosForm = () => {
  const {documento_id, opcion} = useParams(); // Obtiene el parámetro de la URL
  const [showMessage, setShowMessage] = useState(false);
  
  const [activeTab, setActiveTab] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [responseMessage, setResponseMessage] = useState(''); // Estado para el mensaje de respuesta  
  const [responseMessageD, setResponseMessageD] = useState(''); // Estado para el mensaje de respuesta  
  const [error, setError] = useState(null);
  const [error2, setError2] = useState(null);
  const [idcreado, setIdcreado] = useState('');
  const [fecha, setFecha] = useState('');
  
  const [cuentaBanco, setCuentaBanco] = useState([]);
  const [formaspago, setFormaspago] = useState([]);
  const [pendiente, setPendiente] = useState([]);
  const [numeroCheque, setNumeroCheque] = useState([]); 
  const [ fechaVencimiento, setFechaVenciemiento] = useState([]);
  const [valorCheque, setValorCheque] = useState([]);        
  
  const [documento, setDocumento] = useState([]);
  const [documentoeditado, setDocumentoE] = useState([]);
  const [selectedDocumento, setSelectedDocumento] = useState(null);

  const [Proveedor, setProveedor] = useState([]);
  const [selectedProveedor, setSelectedProveedor] = useState(null);


  const [selectedCuentaBanco, setSelectedCuentaBanco] = useState(null);
  const [departamento, setDepartamento] = useState('ADM');
  const [numero, setNumero] = useState('');
  
  const [mensajebox, setMensajeBox] = useState('');
  const [titulomensaje, setTitulomensaje] = useState('');


  const [concepto, setConcepto] = useState('');
  const [beneficiario, setBeneficiario] = useState('');
  const [nombrebeneficiario, setnombreBeneficiario] = useState('');
  const [totaldebe, setTotaldebe] = useState('0');
  
  const [totalhaber, setTotalhaber] = useState('0');
  const [anulado, setAnualdo] = useState('F');
  const [bloqueado, setBloqueado] = useState('F');
  const [responsable, setResponsable] = useState('ADM');
  
  const [selectedAccount, setSelectedAccount] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [currentRowIndex, setCurrentRowIndex] = useState(null); // Track the current row index

  const [loading, setLoading] = useState(false);
  

  const [rows, setRows] = useState([{ cuenta: '' ,nombre: 'n',debe: '0',haber: '0'}]);
  useEffect(() => {
    // Obtener la lista de inspectores desde la API
    const fetchDocumentos = async () => {
      try {
        const response = await axiosInstance.get('/configuraciones/documento_list/');
        setDocumento(response.data);

      } catch (error) {
        console.error('Error al obtener inspectores:', error);
      }
    };

    fetchDocumentos();
  }, []);

  const handledocumentoChange = async (vent) => {
    vent.preventDefault();
  setError('');
  setNumero(null);

  const selectedDocumento = JSON.parse(vent.target.value); // Obtener el documento seleccionado
  setSelectedDocumento(selectedDocumento);
  try {
    const response = await axiosInstance.post('/contabilidad/nrodocumento/', {
      fecha: fecha,
      documento: selectedDocumento.id, // Usar el documento seleccionado
    });
    setNumero(response.data.siguiente_numero);
    
  } catch (err) {
    setError('Error al obtener el siguiente número');
    console.error(err);
  }
};

  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // Formato YYYY-MM-DD
    setFecha(formattedDate);
  }, []);

  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // Formato YYYY-MM-DD
    setFechaVenciemiento(formattedDate);
  }, []);

  useEffect(() => {
    if (documento_id) {
      setLoading(true);
      
      const fetchData = async () => {
        try {
          const response = await axiosInstance.get(`/contabilidad/asiento_ctas/${documento_id}/`);
          
          // Actualizar el estado con los datos obtenidos
          setFecha(response.data.fecha_emision);
          setNumero(response.data.numero_comprobante);
          setConcepto(response.data.concepto);
          setBeneficiario(response.data.beneficiario);
          setnombreBeneficiario(response.data.nombre_beneficiario);
          setTotaldebe(response.data.total_debe.toString());
          setTotalhaber(response.data.total_haber.toString());
          setResponsable(response.data.responsable);
          setAnualdo(response.data.anulado);
          setBloqueado(response.data.bloqueado);
          setDepartamento(response.data.departamento);
          setDocumentoE(response.data.documento);
          
          // Aquí puedes agregar más lógica si es necesario para manejar los detalles de las cuentas
          
          if (Array.isArray(response.data.cabecera)) {
            setRows(response.data.cabecera.map(item => ({
              cuenta: item.cuenta || '',
              nombre: item.nombre_cuenta || '',
              debe: item.valor_debe || '0',
              haber: item.valor_haber || '0',
            })));
          }    
          console.log(rows); 

        } catch (error) {
          console.error('Error al obtener los datos del documento:', error);
          setError('Error al cargar los datos del documento');
        } finally {
          setLoading(false);
        }
      };
  
      fetchData();
    }
  }, [documento_id]);
  
  const handledproveedorChange = async (vent) => {
    vent.preventDefault();
    setError('');
    setNumero(null);
  
    const selectedProveedor = JSON.parse(vent.target.value); // Obtener el documento seleccionado
    setSelectedProveedor(selectedProveedor);
  
    // Agregar una nueva fila a rows con cuenta_id y valorCheque
    if (selectedProveedor) { // Verificar que valorCheque no esté vacío
      const newRow = {
        //mostra factura con saldo
      };
  
      
    } else {
      setError('Por favor, ingrese un valor de cheque válido antes de agregar la cuenta.');
    }
  };
  const handleformapagoChange = (event) => {
    const selectedValue = event.target.value;
    if (selectedValue) {
      setSelectedCuentaBanco(JSON.parse(selectedValue));
    } else {
      setSelectedCuentaBanco(null);
    }
  };
  

const handleCuentaBancoChange = async (vent) => {
  vent.preventDefault();
  setError('');
  setNumero(null);

  const selectedCuentaBanco = JSON.parse(vent.target.value); // Obtener el documento seleccionado
  setSelectedCuentaBanco(selectedCuentaBanco);

  // Agregar una nueva fila a rows con cuenta_id y valorCheque
  if (valorCheque) { // Verificar que valorCheque no esté vacío
    const newRow = {
      cuenta: selectedCuentaBanco.cuenta_cont, // Asignar el cuenta (código de cuenta)
      nombre: selectedCuentaBanco.nombre, // Asignar el nombre de la cuenta
      debe: '0', // Puedes establecer esto en 0 o en el valor que desees
      haber: valorCheque // Asignar el valorCheque
    };

    setRows([...rows, newRow]); // Agregar la nueva fila a rows
  } else {
    setError('Por favor, ingrese un valor de cheque válido antes de agregar la cuenta.');
  }
};

  
const handlecuentatChange = (index, event) => {
    const newRows = [...rows];
    newRows[index].cuenta = event.target.value;
    setRows(newRows);
  };
  const handlenombreChange = (index, event) => {
    const newRows = [...rows];
    newRows[index].nombre = event.target.value;
    setRows(newRows);
  };
  
  
  
  
  useEffect(() => {
    
    const fetchInspectores = async () => {
      try {
        //contabilidad/plan_ctas_list/
        const response = await axiosInstance.get('/contabilidad/plan_ctas_list/');
        setAccounts(response.data);

      } catch (error) {
        console.error('Error al obtener inspectores:', error);
      }
    };

    fetchInspectores();
  }, []);

  const handleShowMessage = () => {
    setShowMessage(true);
  };
  const handleCloseMessage = () => {
    setShowMessage(false);
  };

  useEffect(() => {
    
    const fetchproveedor = async () => {
      try {
        const response = await axiosInstance.get('/compras/Proveedor_list/');
        setProveedor(response.data);

      } catch (error) {
        console.error('Error al obtener inspectores:', error);
      }
    };

    fetchproveedor();
  }, []);

  useEffect(() => {
    
    const fetchforampago = async () => {
      try {
        const response = await axiosInstance.get('/contabilidad/formas_pago_list/');
        setFormaspago(response.data);

      } catch (error) {
        console.error('Error al obtener inspectores:', error);
      }
    };

    fetchforampago();
  }, []);



  const handleSubmit = async (e) => {
    e.preventDefault();
    if (parseFloat(totaldebe) !== parseFloat(totalhaber)) {
      setError('El total debe y el total haber deben ser iguales.');
      return; // Prevent form submission
    }
    const formData = new FormData();
    formData.append('concepto', concepto);
    formData.append('anulado', anulado);
    formData.append('bloqueado', bloqueado);
    formData.append('nombre_beneficiario', beneficiario);
    formData.append('beneficiario', beneficiario);
    formData.append('departamento', departamento);
    formData.append('documento', selectedDocumento.id);
    formData.append('fecha_emision', fecha);
    formData.append('total_debe', totaldebe);
    formData.append('total_haber', totalhaber);
    formData.append('numero_comprobante', numero);
    formData.append('responsable', responsable);
    for (let pair of formData.entries()) {
      console.log(pair[0] + ', ' + pair[1]);
    }
    try {
    if (opcion === 'editar') {

        const response = await axiosInstance.put(`/contabilidad/cuenta_bancaria_list/${ctabanco_id}/`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      } else  {
        const response = await axiosInstance.post('/contabilidad/asientos_diario_list/', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
    
        console.log('Respuesta del servidor:', response.data);
        setResponseMessage('Datos grabados exitosamente: ' + JSON.stringify(response.data));
    
        if (response.data && response.data.id) {
          setIdcreado(response.data.id);
    
          // si HAN INGRESADO CTA DE BANCO GRABA MOVIMIENTOS CHeque
          if (numeroCheque > 0 && cuentaBanco) {
            
      const formDataBco = new FormData();
      formDataBco.append('valor', valorCheque);
      formDataBco.append('fecha_vencimiento', fechaVencimiento);
      formDataBco.append('numero_cheque', numeroCheque);
      
      formDataBco.append('asiento_diario', response.data.id);
      formDataBco.append('cuenta_banco', selectedCuentaBanco.id);
      formDataBco.append('pendiente', 'F');
      
      console.log('Sending data to bancos_moviemientos_list:', {
        valor: valorCheque,
        fecha_vencimiento: fechaVencimiento,
        numero_cheque: numeroCheque,
        cuenta_banco: selectedCuentaBanco.id,
        idAsiento: response.data.id,
       });
    
            try {
                const response = await axiosInstance.post('/contabilidad/bancos_moviemientos_list/', formDataBco, {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    }
                });
                // Manejar la respuesta aquí
                console.log('Datos grabados con éxito:', response.data);
            } catch (error) {
                // Manejar el error aquí
                console.error('Error al grabar los datos:', error);
            }
        } 
      
          const detailPromises = rows.map(async (ctas) => {
            return await axiosInstance.post(`/contabilidad/asientos_detalle_list/`, {
              asientos_diario: response.data.id,
              cuenta: ctas.cuenta,
              valor_debe: ctas.debe,
              valor_haber: ctas.haber,
              secuencia: 1,
              num_referencia: 0
            });
          }
           
           );
    
          
        }
        
      
      } 
      
   
    } catch (error) {
      console.error('Error al grabar los datos:', error);
      setResponseMessage('Error al grabar los datos: ' + (error.response ? error.response.data : error.message));
    }
  };

    const addRow = () => {
        setRows([...rows, { value: '' }]);
      };
     
      const handleAccountSelect = (account, accountName) => {
        if (currentRowIndex !== null) {
          const newRows = [...rows];
          newRows[currentRowIndex].cuenta = account; // Update only the selected row
          newRows[currentRowIndex].nombre = accountName;
          setRows(newRows);
        }
        setIsModalOpen(false);
      };
    
      const openAccountModal = (index) => {
        setCurrentRowIndex(index); // Set the current row index
        setIsModalOpen(true); // Open the modal
      };
    
    const Anular = (data) => {
      if (opcion === "editar" ) {
        setAnualdo('V')
        const formData = new FormData();
        formData.append('concepto', concepto);
        formData.append('anulado', 'V');
        formData.append('bloqueado', bloqueado);
        formData.append('nombre_beneficiario', beneficiario);
        formData.append('beneficiario', beneficiario);
        formData.append('departamento', departamento);
        formData.append('documento', documentoeditado);
        formData.append('fecha_emision', fecha);
        formData.append('total_debe', totaldebe);
        formData.append('total_haber', totalhaber);
        formData.append('numero_comprobante', numero);
        formData.append('responsable', responsable);
    for (let pair of formData.entries()) {
      console.log(pair[0] + ', ' + pair[1]);
    }
        const response =  axiosInstance.put(`/contabilidad/asientos_diario_list/${documento_id}/`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        setResponseMessage('Datos grabados exitosamente: ' + JSON.stringify(response.data));
      } else {
        setTitulomensaje('Anular Asiendo de diario')
        setMensajeBox('No puede Anular, un documento aun no regsitrado  ')
        setShowMessage(true)
    }    
    };  
    const generatePDF = (data) => {
      if (opcion === "editar" ) {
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
        
      
     
      } else {
          setTitulomensaje('Imprimir Asiendo de diario')
          setMensajeBox('No puede imprimir, sin haber grabado antes el asiento ')
          setShowMessage(true)
      } 
    };
    
    
    const calculateTotals = () => {
      const totalDebe = rows.reduce((acc, row) => acc + parseFloat(row.debe || 0), 0);
      const totalHaber = rows.reduce((acc, row) => acc + parseFloat(row.haber || 0), 0);
      setTotaldebe(totalDebe.toFixed(2));
      setTotalhaber(totalHaber.toFixed(2));
    }; 

    const handledebeChange = (index, event) => {
      const inputValue = event.target.value;
  
      // Expresión regular para validar solo números y decimales con hasta 2 decimales
      const regex = /^\d*\.?\d{0,2}$/;
    
      // Verificar si el valor coincide con la expresión regular
      if (regex.test(inputValue) || inputValue === '') {
        const newRows = [...rows];
        newRows[index].debe = inputValue; // Update debe with the valid input
        newRows[index].haber = 0; // Update debe with the valid input
        setRows(newRows);
        calculateTotals();
      } else {
        // Optionally, you can show an error message or feedback to the user
        console.log('Invalid input for debe:', inputValue);
      }
    };
  
    const handlehabertChange = (index, event) => {
      const inputValue = event.target.value;
  
      // Expresión regular para validar solo números y decimales con hasta 2 decimales
      const regex = /^\d*\.?\d{0,2}$/;
    
      // Verificar si el valor coincide con la expresión regular
      if (regex.test(inputValue) || inputValue === '') {
        const newRows = [...rows];
        newRows[index].haber = inputValue; // Update debe with the valid input
        newRows[index].debe = 0; // Update debe with the valid input
        setRows(newRows);
        calculateTotals();
      } else {
        // Optionally, you can show an error message or feedback to the user
        console.log('Invalid input for debe:', inputValue);
      }
    };

    const  opcionesmenu = [
    
    ];
    
    const customButtons = [
      {
        label: 'Guardar',
        onClick: handleSubmit, 
        icono: 'FaRegSave',
      },
      {
        label: 'pdf',
        onClick: generatePDF, 
        icono: 'FaFilePdf',
      },
      {
        label: 'Copiar',
        onClick: generatePDF, 
        icono: 'LuCopyPlus',
      },
      {
        label: 'Excel',
        onClick: generatePDF, 
        icono: 'LuCopyPlus',
      },
      {
        label: 'Anular',
        onClick: Anular, 
        icono: 'LuCopyPlus',
      },
    ];
    const handleDeleteRow = (index) => {
      const newRows = rows.filter((_, rowIndex) => rowIndex !== index);
      setRows(newRows);
    };
    
    const handleTabChange = (index) => {
      setActiveTab(index);
    };
  
    const titulo = 'Agregando Asiento contable' ;
    
  

    return (
   <div  className="app">
      <Header3 opcionesmenu={opcionesmenu} customButtons={customButtons}  titulo={titulo} /> 
      {showMessage && (
      <>
        <div className="message-box">
          <div className="vertical-accent"></div>
          <div className="content">
            <div className="title">{titulomensaje}</div>
            <p className="message-text">{mensajebox}</p>
            <button className="close-btn" onClick={handleCloseMessage}>Cerrar</button>
          </div>
        </div>
        <div className="overlay"></div>
      </>
    )}

    <form onSubmit={handleSubmit}>   
   <div className="form-container">
    
      <div className="form-container">
      
          <div className="form-group" >
          <div className="form-group" >
            <label htmlFor="fecha">Fecha</label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
              />
            </div>
            <label>Documento:</label>
            <select
            value={selectedDocumento ? JSON.stringify(selectedDocumento) : ''}
                  onChange={handledocumentoChange} // Llama a la función directamente
            required
            >
            <option value="">Seleccione Documento</option>
            {documento.map((ins) => (
              <option key={ins.id} value={JSON.stringify({ id: ins.codigo, nombre: ins.nombre })}>
                {ins.nombre}
              </option>
            ))}
              
            </select>
            <label>Numero:{numero}</label>
          </div>
          
          <div className="form-group" >
          
          <label>Forma Pago:</label>
    <select
      value={selectedCuentaBanco ? selectedCuentaBanco.id : ''}
      onChange={(e) => {
        const selectedId = e.target.value;
        const selectedOption = formaspago.find(ins => ins.id === selectedId);
        console.log('Selected ID:', selectedId); // Log the selected ID
        console.log('Selected Option:', selectedOption); // Debugging line
        setSelectedCuentaBanco(selectedId || null);
      }}
      required
    >
      <option value="">Seleccione Cuenta</option>
      {formaspago.map((ins) => (
        <option key={ins.id} value={ins.id}>
          {ins.cuenta} {ins.nombre}
        </option>
      ))}

            
          </select>
          </div> 
          { selectedCuentaBanco && selectedCuentaBanco === "3" && ( 
            < >
            <div style={{ display: 'flex',flexDirection:'row' }}>
            <div className="form-group">
              <label htmlFor="valorCheque">Valor :</label>
              <input
                type="text"
                
                value={valorCheque}
                onChange={(e) => setValorCheque(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="numeroCheque">Numero de Cheque:</label>
              <input
                type="text"
                
                value={numeroCheque}
                onChange={(e) => setNumeroCheque(e.target.value)}
                required
              />
            </div>
            <div className="form-group" >
              
            <label htmlFor="fecha">Fecha Vencimiento del Cheque</label>
              <input
                type="date"
                value={fechaVencimiento}
                onChange={(e) => setFechaVenciemiento(e.target.value)}
              />
            </div>
            </div>
            </>
            
          )}
       </div>
       <div className="form-group" >
      
        <label>Beneficiario:</label>
      <select
       value={selectedProveedor ? JSON.stringify(selectedProveedor) : ''}
             onChange={handledproveedorChange} // Llama a la función directamente
       required
      >
      <option value="">Seleccione Proveedor</option>
      {Proveedor.map((reg) => (
        <option key={reg.id_proveedor} value={JSON.stringify({ id: reg.id_proveedor, nombre: reg.nombre_proveedor })}>
          {reg.nombre_proveedor}
        </option>
      ))}
        
      </select>
      
      </div>
      
        
      
         
      <div>
              <table className="my-tablead">
                <thead>
                  <tr>
                    <th>Cuenta</th>
                    <th>Nombre</th>
                    <th>Valor Debe</th>
                    <th>Valor Haber</th>


                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={index}>
                      <td style={{ display: 'flex', }}>
                        <input style={{
                          width: '95%',
                        }}
                          type="text"
                          value={selectedAccount || row.cuenta}
                          onChange={(event) => handlecuentaChange(index, event)} />

                        <button style={{
                          backgroundColor: 'white',
                          width: '8%',
                        }} type="button" onClick={() => openAccountModal(index)}>🔍</button>
                      </td>
                      <td>
                        <input style={{
                          width: '95%',
                        }}
                          type="text"
                          value={row.nombre}
                          onChange={(event) => handlenombreChange(index, event)} />
                      </td>
                      <td>
                        <input style={{
                          width: '80%',
                        }}
                          type="number"
                          value={row.debe}
                          onChange={(event) => handledebeChange(index, event)} />
                      </td>
                      <td>
                        <input style={{
                          width: '95%',
                        }}
                          type="number"
                          value={row.haber}
                          onChange={(event) => handlehabertChange(index, event)} />
                      </td>
                      <td>
                      
                        <button
                          style={{ background: 'white', color: '#2d5c8c' }}
                          type="button"
                          onClick={() => handleDeleteRow(index)} // Attach delete function
                        >
                          
                          <FaTrash />
                        </button>
      
                        </td>      
                    </tr>
                  ))}
                </tbody>
              </table>
              <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                accounts={accounts}
                onSelect={handleAccountSelect} />

              <div style={{ display: 'flex', justifyContent: 'left', marginTop: '10px' }}>
                <button
                class="action-button button_opcion"
                  type="button"
                  
                  onClick={addRow}
                >
                  + 
                </button>
              </div>
      </div>
      <div style={{
              cursor: 'pointer',
              padding: '5px 0',
              color: 'blue',
              direction: rows,
            }}>
               
               <table className="my-tabletotal" >
                <tr >
                  <td>Totales</td>
                  <td>{totaldebe}</td>
                  <td>{totalhaber} </td>
                </tr>
                </table> 

      </div> 
    
   </div>
    </form>
    {responseMessage &&  <Navigate to={`/Asientosdiario`} />}
    {error && <div className="error">{error}</div>} 
   </div>
  );
};

export default PagosForm;