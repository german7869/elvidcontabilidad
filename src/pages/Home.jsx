import { Sidebar, Menu, MenuItem, SubMenu } from 'react-pro-sidebar';
import { FaFileAlt, FaMoneyBillWave, FaChartPie, FaClipboardList, FaRegFolder } from 'react-icons/fa';
import React from 'react';
import './home.css';


const Home = () => {
    return (
        <div style={{ display: 'flex' }}>
            <Sidebar style={{ height: '100vh', backgroundColor: '#42508d', width: '150px', position: 'fixed', border: 'none',left: 0  }}>
                <Menu>
                    <MenuItem icon={<FaRegFolder />} style={{ color: 'white', border: 'none' }}> Plan de ctas </MenuItem>
                    <SubMenu label="Documentos" icon={<FaFileAlt />} style={{ color: 'white' }}>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Asiento de Diario </MenuItem>
                        <MenuItem icon={<FaMoneyBillWave />} style={{ color: 'black', border: 'none' }}> Pagos Proveedores/otros </MenuItem>
                        <MenuItem icon={<FaMoneyBillWave />} style={{ color: 'black', border: 'none' }}> Cobros </MenuItem>
                        <MenuItem icon={<FaMoneyBillWave />} style={{ color: 'black', border: 'none' }}> Anticipos a Proveedores </MenuItem>
                        <MenuItem icon={<FaMoneyBillWave />} style={{ color: 'black', border: 'none' }}> Anticipos de clientes </MenuItem>
                    </SubMenu>
                    <SubMenu label="Bancos" icon={<FaMoneyBillWave />} style={{ color: 'white' }}>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Cuentas Bancarias </MenuItem>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Estado de Cuenta </MenuItem>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Listado cheques pendientes </MenuItem>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Conciliación Bancaria </MenuItem>
                    </SubMenu>
                    <SubMenu label="Estados Financieros" icon={<FaChartPie />} style={{ color: 'white' }}>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Estado de Situación Financiera </MenuItem>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Balance de comprobación </MenuItem>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Estado de resultados Integral </MenuItem>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Estado de resultados mensuales </MenuItem>
                    </SubMenu>
                    <SubMenu label="Reportes" icon={<FaClipboardList />} style={{ color: 'white' }}>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Mayor de cuenta </MenuItem>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Saldos de ctas mensuales </MenuItem>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Diario general </MenuItem>
                        <MenuItem icon={<FaClipboardList />} style={{ color: 'black', border: 'none' }}> Cobros </MenuItem>
                    </SubMenu>
                </Menu>
            </Sidebar>
            <div className="consultar-content" style={{ flex: 1, padding: '20px', marginLeft: '150px' }}>
                <p>hola</p>
            </div>
        </div>
    );
}

export default Home;