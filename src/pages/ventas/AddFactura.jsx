// src/InspectionForm.jsx
import React from 'react';
import { useEffect, useLayoutEffect,Alert, useState,FlatList } from 'react';

import { FaUserTie } from 'react-icons/fa';
import Modal  from '../../componets/Modal';
import ModalClientes  from '../../componets/Modalclientes';
import Modalproductos  from '../../componets/Modalproductos';
import Addcliente  from './Addcliente';
import Addproductos  from './Addproductos';

import Header3 from '../../componets/Header3';
import '../tab.css'
import { jsPDF } from 'jspdf';
import { FaUser , FaSearch } from 'react-icons/fa';
import { ImUserPlus } from "react-icons/im";
import '../formfactura.css'
import { useParams } from 'react-router-dom';
import axiosInstance from '../../utils/api';
import { useNavigate } from 'react-router-dom';

import { Navigate } from 'react-router-dom';

const productCode = (product) => product.codigo ?? product.i301_codigo ?? product.id ?? '';
const productName = (product) => product.nombre ?? product.Nombre ?? product.i301_nombre ?? '';
const productPrice = (product) => product.pre_lista ?? product.Precio ?? product.i301_pre_lista ?? '';

const FacturaForm = () => {
  const {documento_id} = useParams(); // Obtiene el parámetro de la URL
  const [activeTab, setActiveTab] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [IsCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
  const [isClientModalOpen, setIsClientModalOpen] = useState(false); // NEW: State for client modal
  const [clienteNombre, setClientenombre] = useState('');
  const [clientes, setClientes] = useState([]);
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [filteredClientes, setFilteredClientes] = useState([]); // Estado para productos filtrados

  const [isProductoModalOpen, setIsProductoModalOpen] = useState(false); // NEW: State for client modal
  const [productoNombre, setProductonombre] = useState('');
  const [productos, setProductos] = useState([]);
  const [prodcutoSeleccionado, setProductoSeleccionado] = useState(null);
  const [filteredproductos, setFilteredProducto] = useState([]); // Estado para productos filtrados
  
  const [responseMessage, setResponseMessage] = useState(''); // Estado para el mensaje de respuesta  
  
  
  
  const [responseMessageD, setResponseMessageD] = useState(''); // Estado para el mensaje de respuesta  
  const [error, setError] = useState(null);
  const [error2, setError2] = useState(null);
  const [idcreado, setIdcreado] = useState('');
  const [fecha, setFecha] = useState('');
  const [fecha_actual, setFechaActual] = useState('');
  const [documento, setDocumento] = useState([]);
  const [selectedDocumento, setSelectedDocumento] = useState(null);
  const [departamento, setDepartamento] = useState('ADM');
  const [numero, setNumero] = useState('');
  const [concepto, setConcepto] = useState('');
  
  

  const [vendedorNombre, setVendedornombre] = useState('');
  const [vendedores, setVendedores] = useState([]);
  const [vendedorSeleccionado, setVendedorSeleccionado] = useState(null);
  const [filteredVendedor, setFilteredVendedor] = useState([]); // Estado para productos filtrados
  
  const [vendedor, setVendedor] = useState('');

  const [totals, setTotals] = useState({ subtotal: 0,subtotalexc: 0,subtotalimp: 0, iva: 0, total: 0 });
  
  const [PorImpuestoIva, setPorimpustoIva] = useState('0');
  
  const [pagacon, setPagacon] = useState('0');
  
  const [anulado, setAnualdo] = useState('F');
  const [bloqueado, setBloqueado] = useState('F');
  const [responsable, setResponsable] = useState('ADM');
  
  const [codigoImpuestos, setCodigoImpuestos] = useState([]);
  const [codigoImpuesto, setCodigoImpuesto] = useState([]);
  const [codImpuestoSeleccionado, setcodImpustoSeleccionado] = useState(null);
  
  const [searchTerm, setSearchTerm] = useState(''); // Estado para el término de búsqueda
  const [searchTermv, setSearchTermv] = useState(''); // Estado para el término de búsqueda
  const [filteredProducts, setFilteredProducts] = useState([]); // Estado para productos filtrados
  
  const [currentRowIndex, setCurrentRowIndex] = useState(null); // Track the current row index
  const [loading, setLoading] = useState(false);
  
  
  const [rows, setRows] = useState([{ cantidad: '', producto: '', precio: '', valor: '', porimpuesto: '',searchTerm: '', filteredProducts: [] }],
  [{ cantidad: '', producto: '', precio: '', valor: '', porimpuesto: '',searchTerm: '', filteredProducts: [] }],
  [{ cantidad: '', producto: '', precio: '', valor: '', porimpuesto: '',searchTerm: '', filteredProducts: [] }]
  );
 
useEffect(() => {
  const clienteslist = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/ventas/cliente_list/');
      setClientes(response.data);
      console.log('Respuesta del servidor:', response.data);
    } catch (error) {
      console.error('Error al obtener clientes:', error);
      Alert.alert('Error', 'No se pudieron cargar los clientes. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  clienteslist();
}, []);

useEffect(() => {
  const productolist = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/productos/Producto_list/');
      const productRows = Array.isArray(response.data) ? response.data : response.data?.results;
      if (!Array.isArray(productRows)) {
        throw new Error('El API de productos no devolvió una lista.');
      }
      setProductos(productRows);
    } catch (error) {
      console.error('Error al obtener productos:', error);
      Alert.alert('Error', 'No se pudieron cargar los productos. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  productolist();
}, []);


useEffect(() => {
  const codigoimpuestolist = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/contabilidad/codigo_impuesto_list/');
      setCodigoImpuestos(response.data);
    } catch (error) {
      console.error('Error al obtener productos:', error);
      Alert.alert('Error', 'No se pudieron cargar los productos. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  codigoimpuestolist();
}, []);
  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // Formato YYYY-MM-DD
    setFecha(formattedDate);
    setFechaActual(formattedDate);
  }, []);

const handleInputChange = (index, field, value) => {
  const newRows = [...rows];
  newRows[index][field] = value || ''; // Ensure value is never undefined
  setRows(newRows);
  
  // Additional logic for filtering products
  if (field === 'producto') {
    
    newRows[index].producto = value;
    newRows[index].searchTerm = value; // Actualiza searchTerm para esta fila
    // Filtra productos para esta fila
    newRows[index].filteredProducts = productos.filter(item =>
      String(productName(item)).toLowerCase().includes(value.toLowerCase())
    );
  
  
  }
  if (field === 'cliente') {
    setSearchTerm(value);
    const filtered = clientes.filter(producto =>
      cliente.i501_nombre.toLowerCase().includes(value.toLowerCase())
    );
    setFilteredClientes(filtered);
  }
  
   if (field === 'precio' || field === 'cantidad' ) {
    
    const valor = newRows[index].cantidad  * newRows[index].precio
    newRows[index].valor = valor
    calculateTotals();
  }

};
    
const handleInput2Change = ( field, value) => {
  
  
  // Additional logic for filtering products
  
  if (field === 'cliente') {
    setSearchTerm(value);
    const filtered = clientes.filter(cliente =>
      cliente.i501_nombre.toLowerCase().includes(value.toLowerCase())
    );
    setFilteredClientes(filtered);
  }
  
};
 
const handleSubmit = async (e) => {
  e.preventDefault();
  
  const formData = new FormData();
  

  formData.append('concepto', "Aceintos de pruebas");
  formData.append('fecha', "2025-07-27");

  formData.append('beneficiario', "GERMAN");
  
  formData.append('cuentagasto', "50201");
  formData.append('cuentagasto', "50202");
  formData.append('valorctagasto', 100);
  formData.append('valorctagasto', 300);
  formData.append('cuentaiva', "1010104");
  formData.append('valorctaiva', 44);
  formData.append('ctapago', "2010101");
  formData.append('valorctapago', 444);
  
  
  for (let pair of formData.entries()) {
    console.log(pair[0] + ', ' + pair[1]);
  }
  try {
    const response = await axiosInstance.post('/contabilidad/asiento_automatico/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    console.log('Respuesta del servidor:', response.data);
    setResponseMessage('Datos grabados exitosamente: ' + JSON.stringify(response.data));

    
  } catch (error) {
    console.error('Error al grabar los datos:', error);
    setResponseMessage('Error al grabar los datos: ' + (error.response ? error.response.data : error.message));
  }
};
 
  const handleSubmitfactura = async (e) => {
    e.preventDefault();
    if (parseFloat(totaldebe) !== parseFloat(totalhaber)) {
      setError('El total debe y el total haber deben ser iguales.');
      return; // Prevent form submission
    }
    const formData = new FormData();
    formData.append('concepto', concepto);
    formData.append('anulado', anulado);
    formData.append('bloqueado', bloqueado);
    formData.append('cliente', cliente);
    formData.append('departamento', departamento);
    formData.append('documento', documento);
    formData.append('fecha_emision', fecha);
    formData.append('totalfactura', totalfactura);
    formData.append('Subtotal', Sutotal);
    formData.append('SubtotalExc', SutotalExc);
    formData.append('SubtotalImp', SutotalImp);
    formData.append('PorImpuestoIva', Porimpuestoiva);
    formData.append('ValImpuestoIva',Valimpuestoiva);

    formData.append('numero', numero);
    formData.append('responsable', responsable);
    for (let pair of formData.entries()) {
      console.log(pair[0] + ', ' + pair[1]);
    }
    try {
      const response = await axiosInstance.post('/ventas/factura_venta_list/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
  
      console.log('Respuesta del servidor:', response.data);
      setResponseMessage('Datos grabados exitosamente: ' + JSON.stringify(response.data));
  
      if (response.data && response.data.id) {
        setIdcreado(response.data.id);
        const detailPromises = rows.map(async (ctas) => {
          return await axiosInstance.post(`/ventas/detalle_venta_list/`, {
            factura_id : response.data.id,
            producto_id : ctas.producto,
            valor: ctas.valor,
            precio: ctas.precio,
            cantidad: ctas.cantidad,
            porimpuesto: ctas.porImpuesto,
            secuencia: 1,
            
          });
        });
        await Promise.all(detailPromises); // Esperar a que todas las promesas se resuelvan
      }
      
    } catch (error) {
      console.error('Error al grabar los datos:', error);
      setResponseMessage('Error al grabar los datos: ' + (error.response ? error.response.data : error.message));
    }
  };

    const addRow = () => {
        setRows([...rows, { value: '' }]);
      };
     
      const handleAccountSelect = (producto, productoname) => {
        if (currentRowIndex !== null) {
          const newRows = [...rows];
          newRows[currentRowIndex].producto = producto; // Update only the selected row
          newRows[currentRowIndex].nombre = productoname;
          setRows(newRows);
        }
        setIsModalOpen(false);
      };
      const handleClienteSelect = (cedula, clientenombre) => {
        
          setCliente(  cedula); // Update only the selected row
          setClientenombre(clientenombre)
          setIsModalOpen(false);
      };
    
     
    

      const generatePDF = (data) => {
        const doc = new jsPDF();
        const logo = new Image();
        const visto = new Image();
        const icotele = new Image();
        const icoemail = new Image();
        const icodirec = new Image();
        const novisto = new Image();
        
        logo.src = image1; // Path to your logo image
        visto.src = imagevisto; // Path to your logo image
        icotele.src = imatele; 
        novisto.src = imagenocumple; // Path to your logo image
        
            // Add logo to the PDF
            doc.addImage(logo, 'PNG', 2, 2, 40, 25); // Adjust the size and position as needed
    
            // Add content to the PDF
            doc.setFillColor(255, 0, 0); // Color rojo
            doc.rect(45, 5, 145, 22, 'F')
            doc.setTextColor(255, 255, 255); // Color blanco
            doc.setFontSize(22);
            doc.text('Cuerpo de Bomberos Quinide', 70, 14);
    
    // Restablecer el color del texto a negro para el resto del documento
    doc.setTextColor(0, 0, 0); // Color negro
    doc.setFontSize(12);
        // Add content to the PDF
       
        doc.text('Informe de Inspeccion Locales comerciales', 10, 40);
        doc.text(`Número de Informe: ${numero}`, 15, 50);
        
        doc.text(`RUC/CI:`, 12, 60);
        doc.text(`${EstaCont.contribuyente.ruc_cont}`, 35, 60);
        doc.text(`Razon social:`, 12, 65);
        doc.text(`${razon}`, 50, 65);
        doc.text(`Nombre Comercial:`, 12, 70);
        doc.text(`${nombre}`, 50, 70);
        doc.text(`Direccion:`, 12, 75);
        doc.text(`${direccion}`, 50, 75);
        doc.text(`Telefono:`, 12, 80);
        doc.text(`${telefono}`, 50, 80);
        doc.text(`Email:`, 12, 85);
        doc.text(`${correo}`, 50, 85);
        doc.text(`Representante:`, 12, 90);
        doc.text(`${representante}`, 50, 90);
        doc.text(`Fecha:`, 12, 95);
        doc.text(`${fecha}`, 50, 95);
        doc.text(`Categoria:`, 12, 100);
        doc.text(`${tamano.descripcion}`, 50, 100);
    
        doc.setFillColor(255, 0, 0); // Color rojo
        doc.rect(10, 98, 150, 1, 'F')
        
        let y = 105; // Starting Y position for details
        
        
        doc.setFontSize(10);
            // Imprime la encabezado extintor
            
            doc.setFillColor(255, 0, 0); // Color rojo
            doc.roundedRect(15, y-5, 180, 9, 3,3, 'F'); // Dibuja un rectángulo redondeado
            doc.setTextColor(255, 255, 255); // Color blanco
            doc.text(`Tipo`, 18, y);
            doc.text(`Esado`, 58, y);
            doc.text(`Cantidad`, 88, y);
            doc.text(`Capacidad`, 118, y);
            doc.text(`Caduca`, 158, y);
    
            y += 10; // Mueve hacia abajo para la siguiente línea
         
            doc.setTextColor(0, 0, 0); // Color negro
              for (const Ext of rows) {
            
              doc.text(`${Ext.value}`, 18, y);
              doc.text(`${Ext.estado}`, 58, y);
              doc.text(`${Ext.cantidad}`, 88, y);
              doc.text(`${Ext.capacidad}`, 118, y);
              doc.text(`${Ext.caducidad}`, 158, y);
            
              
              y += 10; // Mueve hacia abajo para la siguiente línea
            
              if (y > 270) { // Si la posición Y excede el límite de la página
                doc.addPage(); // Agrega una nueva página
                y = 10; // Reinicia la posición Y
              }
            };
          
    
        y += 15; // Mueve hacia abajo para la siguiente línea
        let previousCategory = ''; // Variable para almacenar la categoría anterior
        doc.setFontSize(10);
        detalleinforme.forEach((detalle) => {
        // Verifica si la categoría ha cambiado
        if (detalle.categoria !== previousCategory) {
            // Imprime la nueva categoría
            doc.setFontSize(12);
            doc.setFillColor(255, 0, 0); // Color rojo
            doc.roundedRect(15, y-5, 150, 9, 2,2, 'F'); // Dibuja un rectángulo redondeado
            doc.setTextColor(255, 255, 255); // Color blanco
            doc.text(`${detalle.categoria}`, 18, y);
            y += 10; // Mueve hacia abajo para la siguiente línea
            previousCategory = detalle.categoria; // Actualiza la categoría anterior
        }
        doc.setTextColor(0, 0, 0); // Color negro
        doc.setFontSize(10);
        // Imprime la descripción y el icono en la misma línea
        doc.text(`${detalle.descripcion}`, 12, y);
        doc.addImage(detalle.valor ? visto : novisto, 'PNG', 100, y - 5, 7, 3); // Ajusta la posición vertical del icono
    
        y += 10; // Mueve hacia abajo para la siguiente línea
        if (y >= 265) { // Si la posición Y excede el límite de la página
          doc.setFontSize(9);
          doc.addImage(icotele, 'PNG', 15, y , 7, 3); // Ajusta la posición vertical del icono
          doc.text(`(06) 2738 207`, 23, y);
          y += 10; // Mueve hacia abajo para la siguiente línea
        }
        if (y > 270) { // Si la posición Y excede el límite de la página
          doc.addPage(); // Agrega una nueva página
          y = 10; // Reinicia la posición Y
      }
    });
    
    doc.setFontSize(12);
        // Save the PDF
        y += 10; 
        doc.text(`Resultado: ${resultado}`, 10, y);
        
        y += 5; 
    
        const lineHeight = 5; // Altura de cada línea
        const maxWidth = 190; // Ancho máximo del texto (ajusta según sea necesario)
        
        const observacionesLines = doc.splitTextToSize(`Observaciones: ${observacion}`, maxWidth);
    doc.text(observacionesLines, 10, y);
    y += observacionesLines.length * lineHeight; // Aumentar `y` según el número de líneas
    
     const recomendacionesLines = doc.splitTextToSize(`Recomendaciones: ${recomendaciones}`, maxWidth);
     doc.text(recomendacionesLines, 10, y);
     y += recomendacionesLines.length * lineHeight; // Aumentar `y` según el número de líneas
        
        
        y += 10; 
        doc.text('Firma Inspector' , 25, y);
              doc.text('Firma Solcitante', 100, y);
              y += 30; 
              doc.text(`____________________`, 25, y);
              doc.text(`____________________`, 100, y);
              y += 10; 
              doc.text(`Inspector: ${inspector.nombre}`, 25, y);
              doc.text(`${razon}`, 100, y);
        
        doc.save(`informe_${data.numero_informe}.pdf`);
        setRedirect(true);
    };
    

    const calculateTotals = () => {
      const subtotal = rows.reduce((acc, row) => acc + (parseFloat(row.precio) * parseFloat(row.cantidad) || 0), 0);
      const iva = subtotal * (parseFloat(PorImpuestoIva) / 100); // Assuming PorImpuestoIva is the tax percentage
      const total = subtotal + iva;
      
      setTotals({ subtotal: subtotal.toFixed(2),subtotalexc: 0,subtotalimp: 0, iva: iva.toFixed(2), total: total.toFixed(2) });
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
    
    const handledocumentoChange = async (vent) => {
      vent.preventDefault();
    setError('');
    setNumero(null);
  
    const selectedDocumento = JSON.parse(vent.target.value); // Obtener el documento seleccionado
    setSelectedDocumento(selectedDocumento);
    try {
      const response = await axiosInstance.post('/ventas/nrofactura/', {
        documento: selectedDocumento.id, // Usar el documento seleccionado
      });
      setNumero(response.data.siguiente_numero);
      
    } catch (err) {
      setError('Error al obtener el siguiente número');
      console.error(err);
    }
  };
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
        label: 'Anular',
        onClick: generatePDF, 
        icono: 'LuCopyPlus',
      },
    ];
  
  

    const titulo = 'Total $ 00' ;
    const opcion= '02' ;

    const openAccountModal = () => {
     
      setIsModalOpen(true); // Open the modal
    };
    const openClienteModal = () => {
     
      setIsClientModalOpen(true); // Open the modal
    };

    const openProdcutoModal = () => {
     
      setIsProductoModalOpen(true); // Open the modal
    };
    const openCreateClienteModal = () => {
     
      setIsCreateModalOpen(true); // Open the modal
    };
    const openCreateProductoModal = () => {
     
      setIsCreateModalOpen(true); // Open the modal
    };

    // NEW: Handler for selecting a client from the modal
  const handleClienteSelectM = (client) => {
    setClienteSeleccionado(client.i501_codigo); // Set client code/ID
    setClientenombre(client.i501_nombre); // Set client name
    setSearchTerm(''); // Clear search term
    setFilteredClientes([]); // Clear filtered list
    setIsClientModalOpen(false); // Close modal
  };
  const handleProductoSelectM = (product) => {
    setProductoSeleccionado(productCode(product));
    setProductonombre(productName(product));
    setSearchTerm(''); // Clear search term
    setFilteredproductos([]); // Clear filtered list
    setIsProductoModalOpen(false); // Close modal
  };
  
  useEffect(() => {
    if (searchTerm) {
      const filtered = clientes
        .filter(cliente =>
          cliente.i501_nombre.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .slice(0, 10); // Limita a 10 resultados para mantenerla pequeña
      setFilteredClientes(filtered);
    } else {
      setFilteredClientes([]); // Vacía la lista si no hay búsqueda
    }
  }, [searchTerm, clientes]);

  return (
   
    <form onSubmit={handleSubmit}>   
       
    <div  className="appaddfac">
   
         <div className="total-factura">
         < Header3 opcionesmenu={opcionesmenu} customButtons={customButtons}   titulo={titulo} />  
          </div>  
          <div className="content-container">   
      <div className="dat-cabe-det">
        

          <div className="info-header">
              {/* Primera fila: Fecha y Número */}
              <div className="row">
                <div className="fecha-nro">
                       <label htmlFor="fecha">Fecha Emision</label>
                        <input
                          type="date"
                        value={fecha}
                          onChange={(e) => setFecha(e.target.value)}
                          style={{ width: '10px', textAlign:'right'}} 
                        />
                      
                      <div className="numero-factura">
                        <label>Documento</label>
                        <label style={{ width: '180px', boxSizing: 'border-box' }}>Nro 001-002-00001</label>
                      </div>
                </div>
              </div>

             <div className="row">
               <div className="cliente-info">
            
               <div className="image-container">
                 <div className="cliente-lab"> 
                   <label className="titulo-eti"> Cliente</label>
                 </div> 
               <div>
               <div>
                 <div className="cliente-nombre">
                    {clienteNombre ? clienteNombre : 'Ninguno '}
                  </div>
               </div>    
                  <div className="cliente-input">
                  <input 
      placeholder="Cliente"
      value={clienteSeleccionado || ''} // Asegura que nunca sea undefined
      onChange={(e) => {
        const value = e.target.value;
        setClienteSeleccionado(value); // Actualiza el cliente seleccionado
        setSearchTerm(value); // Actualiza el término de búsqueda
      }}
      style={{ width: '60%', boxSizing: 'border-box' }}
    />
                
                <button
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                marginLeft: '5px'
              }}
              type="button"
              onClick={openCreateClienteModal} // Fixed: Ensure no typos.
            >
              <ImUserPlus style={{ color: '#092a8b' }} />
            </button>
          {/* Botón para buscar clientes (FaSearch) */}
          <button
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                marginLeft: '5px'
              }}
              type="button"
              onClick={openClienteModal} // Fixed: Ensure no typos.
            >
              <FaSearch style={{ color: '#092a8b' }} />
            </button>
                  {searchTerm && filteredClientes.length > 0 && (
                  <div className="cliente-list">
                      {filteredClientes.map((item) => (
                          <div
                              key={item.i501_codigo}
                              onClick={() => {
                                  setClienteSeleccionado(item.i501_codigo);
                                  setClientenombre(item.i501_nombre);
                                  setSearchTerm(''); // Clear search term
                                  setFilteredClientes([]); // Clear filtered products
                                  
                              }}
                              className="cliente-item"
                          >
                              {item.i501_codigo} {item.i501_nombre}
                          </div>
                      ))}
                      
                    </div>
                  )}
   
                  </div>
                  <div className="cliente-nombre">Ciudad:   Machala</div>
                  <ModalClientes
                      isOpen={isClientModalOpen}
                      onClose={() => setIsClientModalOpen(false)}
                      accounts={clientes}
                      onSelect={handleClienteSelectM} />
                    <Addcliente
                      isOpen={IsCreateModalOpen}
                      onClose={() => setIsCreateModalOpen(false)}
                      accounts={clientes}
                      onSelect={handleClienteSelectM} />   
                </div>
                </div>
                      
               <div className="saldo-inf">
                 <label >Saldo</label>
                 <label htmlFor="saldo">$0.00</label>
               </div>               
             </div>
          
             </div>                    
          
            <div className="row">  
            <div className="vendedor-inf" >
              <label className="titulo-eti" >Vendedor</label>
                                   
                          
              </div>
              
            </div>                     
                             
          
        
         </div>
          

       <div>
       <div className="tabs-container" role="tablist" aria-label="Account tabs">
       <button
          className={`tab-button ${activeTab === 0 ? 'active' : ''}`}
          onClick={() => handleTabChange(0)}
        >
          Productos
        </button>
        <button
          className={`tab-button ${activeTab === 1 ? 'active' : ''}`}
          onClick={() => handleTabChange(1)}
        >
          Formas de Pago
        </button>
        <button
          className={`tab-button ${activeTab === 2 ? 'active' : ''}`}
          onClick={() => handleTabChange(2)}
        >
          Retencion
        </button>
       </div>
       
        <table className="detalle-table">
           <thead>
            <tr>
              <th colSpan="2">Prodcuto</th>
              
              <th >Cantidad</th>
              <th >Precio</th>
              <th >%Impuesto</th>
              <th >Valor</th>
               
            </tr>
           </thead>
           <tbody>
               {rows.map((row, index) => (
                <tr key={row.id}>
                <td colSpan="2">
                  <div className="producto-input">
                <input 
                  placeholder="Servicio"
                  value={row.producto || ''} // Ensure value is never undefined
                  onChange={(e) => handleInputChange(index, 'producto', e.target.value)}
                  style={{ width: '100%', boxSizing: 'border-box' }} // Set width to 100% and box-sizing to border-box
              />
                <button
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  marginLeft: '5px'
                }}
                type="button"
                onClick={openCreateProductoModal} // Fixed: Ensure no typos.
              >
                <ImUserPlus style={{ color: '#092a8b' }} />
              </button>
            {/* Botón para buscar clientes (FaSearch) */}
            <button
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  marginLeft: '5px'
                }}
                type="button"
                onClick={openProdcutoModal} // Fixed: Ensure no typos.
              >
                <FaSearch style={{ color: '#092a8b' }} />
              </button>
                  </div>
                  {row.searchTerm && row.filteredProducts.length > 0 && (
                    <div className="product-list">
                      {row.filteredProducts.map((item) => (
                     <div
                        key={productCode(item)}
                        onClick={() => {
                        const newRows = [...rows];
                        newRows[index].producto = productName(item); // Asigna el nombre del producto
                        newRows[index].precio = productPrice(item); // Asigna el precio del producto
                        newRows[index].cantidad = 1; // Asigna el precio del producto
                        newRows[index].searchTerm = ''; // Limpiar el término de búsqueda para esta fila
                        newRows[index].filteredProducts = []; // Limpiar productos filtrados para esta fila
                        setRows(newRows);
                      
                      }}
                      className="product-item"
                    >
                     {productCode(item)} {productName(item)}
                     </div>
                   ))}
                    </div>
                  )}
                    <Modalproductos
                      isOpen={isProductoModalOpen}
                      onClose={() => setIsProductoModalOpen(false)}
                      accounts={productos}
                      onSelect={handleProductoSelectM} />
                    <Addproductos
                      isOpen={IsCreateModalOpen}
                      onClose={() => setIsCreateModalOpen(false)}
                      accounts={productos}
                      onSelect={handleProductoSelectM} />   
                 </td>
                  
                  <td>
                    <input style={{ width: '80%' }}
                      type="number"
                      value={row.cantidad}
                      onChange={(e) => handleInputChange(index, 'cantidad', e.target.value)}
                    />
                  </td>
                  <td>
                    <input style={{ width: '95%' }}
                      type="number"
                      value={row.precio}
                      onChange={(e) => handleInputChange(index, 'precio', e.target.value)}
                    />
                  </td>
                  <td>
                  <select
              
                    value={JSON.stringify(codigoImpuesto)}
                    onChange={(e) => {
                    const selectedcodigo = JSON.parse(e.target.value);
                    setCodigoImpuesto(selectedcodigo);
                      }}
                      
                  required
                >
              <option value="">15%</option>
              {codigoImpuestos.map((ins) => (
                <option key={ins.id} value={JSON.stringify({ id: ins.id, nombre: ins.nombre_impuesto })}>
                {ins.nombre}
              </option>
            ))}
              
            </select>
                  </td>       

                      <td>
                      <input style={{ 
                      width: '95%',
                      }}
                      type="number"
                      value={row.valor}
                      onChange={(event) => handlehabertChange(index, event)}
                  />
                  </td>

                  
              </tr>
               ))}
           </tbody> 
        </table>
        
         <button
            style={{ width: 'auto', display: 'flex', 
            flexDirection: 'row', 
            justifyContent: 'flex-end', alignItems: 'end',backgroundColor:'#092a8b',color:'white',fontSize:'10px' }}
            type="button"
            onClick={addRow}
        >
             + productos
        </button>
       </div>
      </div>

      <div className="inf-concepto" >
                     
                     <input className="text-amplio"
                     type="text"
                     placeholder="Observacion"
                     value={concepto}
                     onChange={(e) => setConcepto(e.target.value)}
                     required
                    />
                   
      </div>
      <div className="dat-pie" >
           
        <div className="inf-totales" style={{ width: '30%', marginLeft: 'auto', display: 'flex', flexDirection: 'column', gap: '5px' }}>
      <div className="totales-item">
      <span>Subtotal</span>
      <span>${totals.subtotal}</span>
    </div>
    <div className="totales-item">
      <span>Subtotal 15%</span>
      <span>${totals.subtotalexc}</span>
    </div>
    <div className="totales-item">
      <span>Subtotal 0%</span>
      <span>${totals.subtotalimp}</span>
    </div>
    <div className="totales-item">
      <span>Descuentos</span>
      <span>0</span>
    </div>
    <div className="totales-item">
      <span>% Impuesto</span>
      <span>${totals.iva}</span>
    </div>
    <div className="tr-total">
      Total: ${totals.total}
    </div>
           <div className="fecha-cambio">
             <div className="lab-fecha" >
                       Hoy: {fecha_actual} 
                    
                 </div>
                    
                 <div className="pagacon">
                  <label htmlFor="paga" style={{ width: '40px', boxSizing: 'border-box',fontSize:'11px'}}>Paga:</label>
                  <input
                    type="text"
            
                    value={pagacon}
                    onChange={(e) => setPagacon(e.target.value)}
                  required
                  style={{ width: '80px', boxSizing: 'border-box'}} />
                  <div className="vuelto">
                  <label htmlFor="vuelto">su Vuetlo:</label>
                  
                </div>
              
                
            </div>         
           </div>        
       </div>
      </div>    
      </div>
    </div> 
    {responseMessage &&  <Navigate to={`/`} />}
    {error && <div className="error">{error}</div>} {/* Display error if exists */}
    
    </form>
    
    
   
   
   
  );
};

export default FacturaForm;