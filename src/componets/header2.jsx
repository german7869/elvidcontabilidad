import React, { useState } from 'react';
import { Link } from 'react-router-dom';

import './Header.css';
import image1 from '../assets/logo.png';
import { FaRegSave, FaPlusSquare } from "react-icons/fa";
import { FaFilePdf } from "react-icons/fa6";
import { FaRegFileExcel } from "react-icons/fa";
import { MdAssignmentAdd } from "react-icons/md";
import { LuCopyPlus } from "react-icons/lu";

const Header = ({ opcionesmenu, customButtons, titulo }) => {
    const iconMap = {
        FaRegSave: FaRegSave,
        FaFilePdf: FaFilePdf,
        FaRegFileExcel: FaRegFileExcel,
        MdAssignmentAdd: MdAssignmentAdd,
        LuCopyPlus: LuCopyPlus,
        FaPlusSquare: FaPlusSquare,
    };

    const [selectedOption, setSelectedOption] = useState(opcionesmenu[0]);

    const handleOptionChange = (opcion) => {
        setSelectedOption(opcion);
    };

    return (
        <header>
            <nav className="navbar">
                <div style={{ width: '100%', display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <img src={image1} alt="Logo" className="logos" />
                    <p style={{ color: 'black', fontSize: '10px', marginRight: '50px' }}>Usuario:</p>
                </div>

                <div style={{ width: '100%', display: 'flex', flexDirection: 'row', borderTop: '2px solid #092a8b', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="titulo2">{titulo}</div>
                    <div className="nav-container">
                        <div className="custom-buttons">
                            <ul className="nav-links">
                                {opcionesmenu?.map((opcion) => {
                                    const IconComponent = iconMap[opcion.icono]; // Obtener el componente del icono del mapa
                                    return (
                                        <li key={opcion.name}>
                                            <Link className="a_link"
                                                to={opcion.path} // Use Link instead of a
                                                onClick={() => handleOptionChange(opcion)}
                                            >
                                                <span className="menu_icon">
                                                    {IconComponent && <IconComponent />} {/* Render the icon component directly */}
                                                </span>
                                                <span className="menu-name">{opcion.name}</span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>

                            {customButtons && customButtons.map((button, index) => {
                                const IconComponent = iconMap[button.icono]; // Get the icon component from the map
                                return (
                                    <button className="styled-button" key={index} onClick={button.onClick}>
                                        {IconComponent && <IconComponent style={{ fontSize: '15px' }} />} {button.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </nav>
        </header>
    );
};

export default Header;
