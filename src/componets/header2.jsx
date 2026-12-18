import React from 'react';
import { Link } from 'react-router-dom';

import './Header.css';
import { FaRegSave, FaPlusSquare, FaFileImport } from 'react-icons/fa';
import { FaFilePdf } from 'react-icons/fa6';
import { FaRegFileExcel } from 'react-icons/fa';
import { MdAssignmentAdd } from 'react-icons/md';
import { LuCopyPlus } from 'react-icons/lu';

const Header = ({ opcionesmenu, customButtons, titulo }) => {
    const iconMap = {
        FaRegSave,
        FaFilePdf,
        FaRegFileExcel,
        MdAssignmentAdd,
        LuCopyPlus,
        FaPlusSquare,
        FaFileImport,
    };

    return (
        <header>
            <nav className="navbar">
                <div className="page-header-title">
                    <div className="titulo2">{titulo}</div>
                </div>
                <div className="page-header-actions">
                    <div className="custom-buttons">
                        <ul className="nav-links">
                            {opcionesmenu?.map((opcion) => {
                                const IconComponent = iconMap[opcion.icono];
                                return (
                                    <li key={opcion.name}>
                                        <Link className="a_link" to={opcion.path}>
                                            <span className="menu_icon">
                                                {IconComponent && <IconComponent />}
                                            </span>
                                            <span className="menu-name">{opcion.name}</span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                        {customButtons?.map((button, index) => {
                            const IconComponent = iconMap[button.icono];
                            return (
                                <button className="styled-button" key={index} onClick={button.onClick}>
                                    {IconComponent && <IconComponent style={{ fontSize: '15px' }} />} {button.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </nav>
        </header>
    );
};

export default Header;
