import './App.css';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import React, { useState } from 'react';
import Footer from './componets/footer';

// Import your pages here
import AsientosDiario from './pages/Asientosdiario';
import Addasienttos from './pages/Addasientos';
import PlanCtas from './pages/PlanCtas';
import PlanCtasSaldos from './pages/PlanCtasSaldos';
import Addcuenta from './pages/Addcuenta';
import GraficarsaldoCta from './pages/GraficarsaldoCta'

import AnticiposProveedor from './pages/AnticiposProveedor';
import AnticiposClientes from './pages/AnticiposClientes';
import CobrosCliente from './pages/CobrosCliente';

import PagosProveedor from './pages/PagosProveedor';
import AddPagosProveedor from './pages/AddPagosProveedor';

import MayorContable from './pages/Reportes/MayorContable';
import DiarioContable from './pages/Reportes/DiarioContable';
import SaldosCtaMes from './pages/Reportes/SaldosCtaMes';

import EstadosFinancieros from './pages/Reportes/EstadosFinancieros';
import EstadoResultados from './pages/Reportes/EstadoResultados';
import BalanceGeneal from './pages/Reportes/BalanceGeneral';
import BalanceGeneal2 from './pages/Reportes/BalanceGeneral2';
import BalanceComprobacion from './pages/Reportes/BalanceComprobacion';
import EstadoResultadosmes from './pages/Reportes/EstadoResultadosMes';

import ConciliacionBancaria from './pages/Reportes/ConciliacionBancaria';
import ListadoCheques from './pages/Reportes/ListadoCheques';
import EstadoCtaBanco from './pages/Reportes/EstadoCtaBanco';

import CuentasBancos from './pages/CuentasBancos';
import AddCtasBanco from  './pages/AddCtasBanco'
import MovimientosCta from './pages/MovimientosCta';

import Documentos from './pages/Configuraciones/Documentos';
import Departamento from './pages/Configuraciones/Departamento';
import FormasPago from './pages/Configuraciones/FormasPago';
import Tiposretenciondd from './pages/Configuraciones/TiposRetencion';
import Tiposretencion from './pages/Configuraciones/TiposRetencion';

import FacturaVenta from './pages/ventas/FacturaVenta';
import AddFactura from './pages/ventas/AddFactura';
import Dashboard from './pages/dashboard';


const menuData = {

  dashboard: [
        { title: "dashboard", link: "/dashboard" },
    
  ],
  contabilidad: [
    {
      title: "Cuentas contables",
      icon: "🏠",
      submenu: [
        { title: "Plan de Ctas", link: "/Planctas" },
        { title: "Plan de ctas Saldos", link: "/PlanCtassaldos" },
      ],
    },
    {
      title: "Documentos Contables",
      icon: "📋",
      submenu: [
        { title: "Diario contable", link: "/Asientosdiario" },
        {
          title: "Pagos",
          submenu: [
            { title: "Pagos Proveedores", link: "/PagosProveedor" },
            { title: "Anticipos Proveedores", link: "/AnticiposProveedor" },
          ],
        },
        {
          title: "Cobros",
          submenu: [
            { title: "Cobros Clientes", link: "/CobrosCliente" },
            { title: "Anticipos Clientes", link: "/AnticiposClientes" },
          ],
        },
      ],
    },
    {
      title: "Reportes",
      icon: "📋",
      submenu: [
        {
          title: "Estados Financieros",
          submenu: [
            {
              title: "Balance general",
              link: "/EstadosFinancieros",
            },
            {
              title: "Balance general 2 columnas",
              link: "/Balancegeneral",
            },
            {
              title: "Balance de comprobación",
              link: "/Balancecomprobacion",
            },
            {
              title: "Estado de Resultados",
              link: "/EstadoResultados",
            },
            {
              title: "Estado de Resultados mensual",
              link: "/Estadoresultadomes",
            },
          ],
        },
        {
          title: "Diario",
          submenu: [
            {
              title: "Mayor de Cuenta",
              link: "/MayorCta",
            },
            {
              title: "Diario contable",
              link: "/DiarioContable",
            },
            {
              title: "Saldos mensuales",
              link: "/SaldoCtames",
            },
          ],
        },
      ],
    },
    
  ],
  bancos: [
    {
      title: "Bancos",
      icon: "📋",
      submenu: [
        {
          title: "Cuentas Bancarias",
          link: "/CuentasBancos",
        },
        {
          title: "Cheques pendientes",
          link: "/LisatadoCheques",
        },
        {
          title: "Conciliación",
          link: "/ConciliacionBancaria",
        },
      ],
    },
  ],
  Transacciones: [
     {
       title: "dashboard", link: "/dashboard" },
   
    {
      title: "Ventas",
      icon: "📋",
      submenu: [
        {
          title: "Facturas Venta",
          link: "/FacturaVenta",
        },
        {
          title: "Clientes",
          link: "/LisatadoClientes",
        },
        {
          title: "Retenciones",
          link: "/Retencionesclientes",
        },
      ],
    },
    {
      title: "Compras",
      icon: "📋",
      submenu: [
        {
          title: "Facturas Proveedores",
          link: "/compras",
        },
        {
          title: "Proveedores",
          link: "/Proveedores",
        },
        
      ],
    },
    {
      title: "Reportes",
      icon: "📋",
      submenu: [
        {
          title: "Informes Ventas",
          submenu: [
            {
              title: "Detalle de Ventas",
              link: "/Detallesentas",
            },
            {
              title: "Documento x cobrar",
              link: "/documentosCobrar",
            },
            {
              title: "Producto cliente",
              link: "/Productosclente",
            },
            {
              title: "cuadre caja",
              link: "/cuadrecaja",
            },
            {
              title: "ventas clientes",
              link: "/Totalizarclientes",
            },
            {
              title: "ventas productos",
              link: "/Totalizarproductos",
            },
            {
              title: "ventas mes",
              link: "/ventasmes",
            },
          ],
        },
        {
          title: "Informes compras",
          submenu: [
            {
              title: "Detalle compras",
              link: "/Detallecompras",
            },
            {
              title: "Documento x pagar",
              link: "/Documnetosporpagar",
            },
            {
              title: "Productos proveedor",
              link: "/productosproveedor",
            },
            {
              title: "compras proveedor",
              link: "/Totalizarproveedor",
            },
            {
              title: "compras productos",
              link: "/totalizarproductos",
            },
            {
              title: "compras mes",
              link: "/comprasmes",
            },
          ],
        },
      ],
    },
  ],
  Inventarios: [
    {
      title: "dashboard", link: "/dashboard" },
  
   {
     title: "Productos",
     icon: "📋",
     submenu: [
       {
         title: "Listados items",
         link: "/productos",
       },
       {
         title: "Productos/caracteristicas",
         link: "/Lisatadoitems",
       },
       {
         title: "Saldos bodegas",
         link: "/saldosbodega",
       },
     ],
   },
   
   {
     title: "Reportes",
     icon: "📋",
     submenu: [
       {
         title: "Informes Inventarios",
         submenu: [
           {
             title: "Listad de precios",
             link: "/listaprecios",
           },
           {
             title: "Saldos",
             link: "/inventario",
           },
           {
             title: "Kardex",
             link: "/kardex",
           },
           
         ],
       },
    
     ],
   },
 ],
 Tributacion: [
  {title: "dashboard", link: "/dashboard" },
  {title: "Formulario 104", link: "/formulario104" }, 
  {title: "Formulario 103", link: "/formulario103" },
  {title: "Ats", link: "/ats" },
],
  configuraciones: [
    {
      title: "configuraciones",
      icon: "📋",
      submenu: [
        {
          title: "formas de Pago",
          link: "/FormasPago",
        },
        {
          title: "Documentos",
          link: "/Documentos",
        },
        {
          title: "tipos retencion",
          link: "/Tiposretencion",
        },
        {
          title: "Codigos de impuestos",
          link: "/ConciliacionBancaria",
        },
      ],
    },
  ],
};

const MenuItem = ({ item, depth = 0 }) => {
  const [open, setOpen] = useState(false);
  const hasSubmenu = item.submenu && item.submenu.length > 0;

  return (
    <>
      <div
        onClick={() => hasSubmenu && setOpen(!open)}
        style={{
          cursor: hasSubmenu ? "pointer" : "default",
          padding: "10px 10px",
          paddingLeft: 2 + depth * 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          userSelect: "none",
          color: "#f0f0f0",
          fontSize: '12px',
          fontWeight: "500",
          borderRadius: "6px",
          backgroundColor: open ? "#39424e" : "transparent",
          transition: "background-color 0.3s",
          marginTop: depth === 0 ? 8 : 4,
        }}
      >
        {depth === 0 && <span style={{ marginLeft: 5 }}>{item.icon}</span>}
        <span style={{ marginLeft: 3 }}>{item.title}</span>
        
        {item.link && (
          <Link to={item.link} style={{ textDecoration: 'none', color: 'inherit', marginLeft: 'auto' }}>
            ➔
          </Link>
        )}
      </div>
      {hasSubmenu && open && (
        <div style={{ paddingLeft: 5 }}>
          {item.submenu.map((subitem, idx) => (
            <MenuItem key={idx} item={subitem} depth={depth + 1} />
          ))}
        </div>
      )}
    </>
  );
};

const App = () => {
  
  const [selectedMenu, setSelectedMenu] = useState('contabilidad');
  const mainButtons = [
    { key: 'dashboard', label: 'Dashboard', icon: '🏠' },
    { key: 'Transacciones', label: 'Transacciones', icon: '🔄' },
    { key: 'Inventarios', label: 'Inventarios', icon: '📦' },
    { key: 'contabilidad', label: 'Contabilidad', icon: '📊' },
    { key: 'bancos', label: 'Bancos', icon: '🏦' },
    { key: 'Tributacion', label: 'Tributacion', icon: '🧾' },
  ];

  return (
    <Router>
      
      <div className="app">
        <aside style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: 140,
          backgroundColor: '#092a8b',
          padding: "20px",
          boxShadow: "4px 0 8px rgba(0,0,0,0.1)",
          height: '100vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <h2 style={{ margin: 0, marginBottom: 20, fontWeight: "700", fontSize: 20, color: "#4fc3f7", textAlign: "center" }}>
            Sistema SIGE
          </h2>
           {/* Mostrar menú principal si selectedMenu es null */}
          {selectedMenu === null && (
             <nav style={{ marginBottom: 20 }}>
             {mainButtons.map(({ key, label, icon }) => {
               const isSelected = selectedMenu === key;
               return (
                 <div
                   key={key}
                   onClick={() => setSelectedMenu(key)}
                   style={{
                     cursor: 'pointer',
                     padding: '10px 15px',
                     marginBottom: 8,
                     borderRadius: 6,
                     backgroundColor: isSelected ? '#4fc3f7' : 'transparent',
                     color: isSelected ? '#092a8b' : '#fff',
                     fontWeight: '700',
                     userSelect: 'none',
                     transition: 'background-color 0.3s, color 0.3s',
                     textAlign: 'center',
                     boxShadow: isSelected ? '0 0 8px #4fc3f7' : 'none',
                     display: 'flex',
                     alignItems: 'center',
                     justifyContent: 'center',
                     gap: 8,
                   }}
                 >
                   <span>{icon}</span>
                   <span>{label}</span>
                 </div>
               );
             })}
           </nav>
          )}
          {/* Mostrar submenu si selectedMenu tiene valor */}
          {selectedMenu !== null && (
            <>
              <div
                onClick={() => setSelectedMenu(null)}
                style={{
                  cursor: 'pointer',
                  padding: '10px 15px',
                  marginBottom: 12,
                  borderRadius: 6,
                  backgroundColor: '#4fc3f7',
                  color: '#092a8b',
                  fontWeight: '700',
                  userSelect: 'none',
                  textAlign: 'center',
                  boxShadow: '0 0 8px #4fc3f7',
                }}
                >
                ← Volver
              </div>
              <nav style={{ flex: 1 }}>
                {menuData[selectedMenu]?.map((item, idx) => (
                  <MenuItem key={idx} item={item} />
                ))}
              </nav>
            </>
          )}
        </aside>
          
        <main className="main-content">

        <Routes>
            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/Asientosdiario" element={<AsientosDiario />} />
            <Route path="/Addasiento" element={<Addasienttos />} />
            <Route path="/EditarAsiento/:documento_id/:opcion" element={<Addasienttos />} />

            <Route path="/AddCtasBanco" element={<AddCtasBanco />} />
            <Route path="/CuentasBancos" element={<CuentasBancos />} />
            <Route path="/EditCtasBanco/:ctabanco_id/:opcion" element={<AddCtasBanco />} />

            <Route path="/Planctas" element={<PlanCtas />} />
            <Route path="/EditarCta/:cuenta_id/:opcion" element={<Addcuenta />} />
            <Route path="/copiarCta/:cuenta_id/:opcion" element={<Addcuenta />} />
            <Route path="/graficarCta/:cuenta_id" element={<GraficarsaldoCta />} />

            <Route path="/Planctassaldos" element={<PlanCtasSaldos />} />
            <Route path="/Addcuenta" element={<Addcuenta />} />
            <Route path="/MayorCta" element={<MayorContable />} />
            <Route path="/EstadosFinancieros" element={<EstadosFinancieros />} />
            <Route path="/Balancegeneral" element={<BalanceGeneal />} />
            <Route path="/Balancegeneral2" element={<BalanceGeneal2 />} />
            <Route path="/ConciliacionBancaria" element={<ConciliacionBancaria />} />
            <Route path="/EstadoResultados" element={<EstadoResultados />} />
            <Route path="/AnticiposProveedor" element={<AnticiposProveedor />} />
            <Route path="/CobrosCliente" element={<CobrosCliente />} />
            <Route path="/AnticiposClientes" element={<AnticiposClientes />} />
            <Route path="/PagosProveedor" element={<PagosProveedor />} />
            <Route path="/AddPagos" element={<AddPagosProveedor />} />
            
            <Route path="/DiarioContable" element={<DiarioContable />} />
            <Route path="/SaldoCtames" element={<SaldosCtaMes />} />
            <Route path="/BalanceComprobacion" element={<BalanceComprobacion />} />
            <Route path="/Estadoresultadomes" element={<EstadoResultadosmes />} />
            <Route path="/LisatadoCheques" element={<ListadoCheques />} />
            <Route path="/EstadoctaBanco" element={<EstadoCtaBanco />} />
            
            <Route path="/Documentos" element={<Documentos />} />
            <Route path="/Departamentos" element={<Departamento />} />
            <Route path="/FormasPago" element={<FormasPago />} />
            <Route path="/MovimientosCta/:cuenta_id" element={<MovimientosCta />} />

            <Route path="/FacturaVenta" element={<FacturaVenta />} />
            <Route path="/AddFactura" element={<AddFactura />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
};

export default App;
