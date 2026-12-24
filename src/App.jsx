import './App.css';
import { BrowserRouter as Router, Routes, Route, Link, NavLink, useLocation } from 'react-router-dom';
import React, { useEffect, useState } from 'react';
import Footer from './componets/footer';
import logo from './assets/logo.png';
import {
  FiBookOpen,
  FiBriefcase,
  FiChevronDown,
  FiFileText,
  FiGrid,
  FiMenu,
  FiPackage,
  FiRepeat,
  FiSettings,
  FiUser,
  FiX,
} from 'react-icons/fi';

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
import MovimientosCuentaBanco from './pages/MovimientosCuentaBanco';
import MovimientosCta from './pages/MovimientosCta';

import Documentos from './pages/Configuraciones/Documentos';
import Departamento from './pages/Configuraciones/Departamento';
import FormasPago from './pages/Configuraciones/FormasPago';
import Tiposretenciondd from './pages/Configuraciones/TiposRetencion';
import Tiposretencion from './pages/Configuraciones/TiposRetencion';
import EmpresaAts from './pages/Configuraciones/EmpresaAts';
import SustentosAts from './pages/Configuraciones/SustentosAts';

import FacturaVenta from './pages/ventas/FacturaVenta';
import AddFactura from './pages/ventas/AddFactura';
import Dashboard from './pages/dashboard';
import FacturaCompraList from './pages/compras/FacturaCompraList';
import FacturaCompraForm from './pages/compras/FacturaCompraForm';
import RetencionesCompras from './pages/compras/RetencionesCompras';
import ImportarComprasSRI from './pages/compras/ImportarComprasSRI';
import DashboardCompras from './pages/compras/ComprasDashboard';
import ProveedorList from './pages/compras/ProveedorList';
import ProveedorForm from './pages/compras/ProveedorForm';
import ProveedorMovimientos from './pages/compras/ProveedorMovimientos';
import TaxReportPage from './pages/tributacion/TaxReportPage';
import Ats from './pages/tributacion/ats';
import Formulario103 from './pages/tributacion/formularios103';
import Formulario104 from './pages/tributacion/formulario104';
import Productos from './pages/inventarios/Productos';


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
          title: "Dashboard de compras",
          link: "/DashboardCompras",
        },
        {
          title: "Facturas Proveedores",
          link: "/compras",
        },
        {
          title: "Retenciones efectuadas",
          link: "/RetencionesCompras",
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
  {title: "Resumen tributario", link: "/DashboardTributacion" },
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
          title: "Empresa y establecimientos ATS",
          link: "/ConfiguracionEmpresaAts",
        },
        {
          title: "Sustentos tributarios ATS",
          link: "/SustentosAts",
        },
        {
          title: "Codigos de impuestos",
          link: "/ConciliacionBancaria",
        },
      ],
    },
  ],
};

const moduleLabels = {
  dashboard: 'Inicio',
  Transacciones: 'Transacciones',
  Inventarios: 'Inventarios',
  contabilidad: 'Contabilidad',
  bancos: 'Bancos',
  Tributacion: 'Tributación',
  configuraciones: 'Configuración',
};

const moduleIcons = {
  dashboard: FiGrid,
  Transacciones: FiRepeat,
  Inventarios: FiPackage,
  contabilidad: FiBookOpen,
  bancos: FiBriefcase,
  Tributacion: FiFileText,
  configuraciones: FiSettings,
};

const containsPath = (item, pathname) => (
  (item.link && (pathname === item.link || pathname.startsWith(`${item.link}/`))) ||
  item.submenu?.some((child) => containsPath(child, pathname))
);

const MenuItem = ({ item, depth = 0, pathname, onNavigate }) => {
  const hasSubmenu = Boolean(item.submenu?.length);
  const [open, setOpen] = useState(() => containsPath(item, pathname));

  useEffect(() => {
    if (containsPath(item, pathname)) setOpen(true);
  }, [item, pathname]);

  if (!hasSubmenu && item.link) {
    return (
      <NavLink
        className={({ isActive }) => `sidebar-link${isActive ? ' is-active' : ''}`}
        to={item.link}
        onClick={onNavigate}
      >
        <span>{item.title}</span>
      </NavLink>
    );
  }

  return (
    <div className={`sidebar-group${depth ? ' is-nested' : ''}`}>
      <button
        className={`sidebar-link sidebar-group-toggle${open ? ' is-open' : ''}`}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <span>{item.title}</span>
        <FiChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="sidebar-submenu">
          {item.submenu.map((subitem) => (
            <MenuItem
              key={subitem.link || subitem.title}
              item={subitem}
              depth={depth + 1}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const AppLayout = () => {
  const location = useLocation();
  const [selectedMenu, setSelectedMenu] = useState('contabilidad');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const mainButtons = Object.keys(menuData).map((key) => ({
    key,
    label: moduleLabels[key] || key,
    Icon: moduleIcons[key] || FiFileText,
  }));
  const activeModule = location.pathname === '/'
    ? 'dashboard'
    : Object.keys(menuData).find((key) =>
      menuData[key].some((item) => containsPath(item, location.pathname))
    );
  useEffect(() => {
    if (activeModule) setSelectedMenu(activeModule);
    setSidebarOpen(false);
  }, [activeModule, location.pathname]);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className={`application-shell${sidebarOpen ? ' sidebar-open' : ''}${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      <aside className="app-sidebar">
        <div className="sidebar-brand-row">
          <Link className="sidebar-brand" to="/dashboard" aria-label="SIGE, ir al inicio">
            <img src={logo} alt="SIGE Sistema Integrado de Gestión" />
          </Link>
          {sidebarCollapsed && <span className="sidebar-mark" aria-hidden="true">S</span>}
          <button
            className="sidebar-close-button"
            type="button"
            aria-label="Cerrar menú"
            onClick={closeSidebar}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="sidebar-caption">MÓDULOS</div>
        <nav className="module-list" aria-label="Módulos principales">
          {mainButtons.map((button) => (
            <section className="module-section" key={button.key}>
              <button
                className={`module-button${selectedMenu === button.key ? ' is-selected' : ''}`}
                type="button"
                title={button.label}
                onClick={() => {
                  setSelectedMenu(button.key);
                  setSidebarCollapsed(false);
                }}
                aria-current={activeModule === button.key ? 'page' : undefined}
                aria-expanded={selectedMenu === button.key}
              >
                {React.createElement(button.Icon, { 'aria-hidden': 'true' })}
                <span>{button.label}</span>
              </button>
              {selectedMenu === button.key && (
                <div className="page-list" aria-label={`Pantallas de ${button.label}`}>
                  {menuData[button.key]?.map((item) => (
                    <MenuItem
                      key={item.link || item.title}
                      item={item}
                      pathname={location.pathname}
                      onNavigate={closeSidebar}
                    />
                  ))}
                </div>
              )}
            </section>
          ))}
        </nav>
      </aside>

      <button
        className="sidebar-backdrop"
        type="button"
        aria-label="Cerrar panel lateral"
        onClick={closeSidebar}
      />

      <div className="application-workspace">
        <header className="app-topbar">
          <button
            className="desktop-menu-toggle"
            type="button"
            aria-label={sidebarCollapsed ? 'Expandir menú' : 'Contraer menú'}
            onClick={() => setSidebarCollapsed((isCollapsed) => !isCollapsed)}
          >
            <FiMenu aria-hidden="true" />
          </button>
          <button
            className="mobile-menu-toggle"
            type="button"
            aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setSidebarOpen((isOpen) => !isOpen)}
          >
            {sidebarOpen ? <FiX /> : <FiMenu />}
          </button>
          <div className="topbar-spacer" />
          <div className="user-badge">
            <span className="user-avatar"><FiUser aria-hidden="true" /></span>
            <span>Usuario</span>
          </div>
        </header>

        <main className="application-main">

        <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/Asientosdiario" element={<AsientosDiario />} />
            <Route path="/Addasiento" element={<Addasienttos />} />
            <Route path="/EditarAsiento/:documento_id/:opcion" element={<Addasienttos />} />

            <Route path="/AddCtasBanco" element={<AddCtasBanco />} />
            <Route path="/CuentasBancos" element={<CuentasBancos />} />
            <Route path="/MovimientosBanco/:cuentaBancoId" element={<MovimientosCuentaBanco />} />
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
            <Route path="/Tiposretencion" element={<Tiposretencion />} />
            <Route path="/ConfiguracionEmpresaAts" element={<EmpresaAts />} />
            <Route path="/SustentosAts" element={<SustentosAts />} />
            <Route path="/MovimientosCta/:cuenta_id" element={<MovimientosCta />} />

            <Route path="/FacturaVenta" element={<FacturaVenta />} />
            <Route path="/AddFactura" element={<AddFactura />} />
            <Route path="/productos" element={<Productos />} />
            <Route path="/compras" element={<FacturaCompraList />} />
            <Route path="/compras/nuevo" element={<FacturaCompraForm />} />
            <Route path="/compras/importar-sri" element={<ImportarComprasSRI />} />
            <Route path="/compras/:id/editar" element={<FacturaCompraForm editing />} />
            <Route path="/DashboardCompras" element={<DashboardCompras />} />
            <Route path="/Proveedores" element={<ProveedorList />} />
            <Route path="/Proveedores/nuevo" element={<ProveedorForm />} />
            <Route path="/Proveedores/:codigo/editar" element={<ProveedorForm editing />} />
            <Route path="/Proveedores/:codigo/movimientos" element={<ProveedorMovimientos />} />
            <Route path="/RetencionesCompras" element={<RetencionesCompras />} />
            <Route path="/DashboardTributacion" element={<TaxReportPage mode="dashboard" />} />
            <Route path="/formulario104" element={<Formulario104 />} />
            <Route path="/formulario103" element={<Formulario103 />} />
            <Route path="/ats" element={<Ats />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </div>
  );
};

const App = () => (
  <Router>
    <AppLayout />
  </Router>
);

export default App;
