import React, { useEffect, useState } from 'react';
import './balance.css'; // Import the CSS file

const BalanceSheet = () => {
    const [financialData, setFinancialData] = useState({
        date: new Date(),
        previousPeriod: {
            totalAssets: 850000,
            totalLiabilities: 520000,
            totalEquity: 330000
        },
        currentAssets: {
            cash: 120000,
            accountsReceivable: 85000,
            inventory: 110000,
            prepaidExpenses: 15000
        },
        fixedAssets: {
            property: 280000,
            equipment: 95000,
            accumulatedDepreciation: -45000,
            intangibleAssets: 120000
        },
        liabilities: {
            accountsPayable: 65000,
            shortTermDebt: 75000,
            longTermDebt: 230000,
            accruedExpenses: 15000
        },
        equity: {
            commonStock: 150000,
            retainedEarnings: 180000,
            capitalReserves: 30000,
            treasuryStock: -15000
        }
    });

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('es-US', { 
            style: 'currency', 
            currency: 'USD',
            minimumFractionDigits: 2
        }).format(amount);
    };

    const populateBalanceSheet = () => {
        // Logic to calculate totals and populate the balance sheet
    };

    useEffect(() => {
        populateBalanceSheet();
    }, []);

    return (
        <div className="container">
            <div className="header">
                <div className="header-content">
                    <img src="https://placehold.co/60x60" alt="Logo" className="logo" />
                    <h1 className="title">Balance General Financiero</h1>
                </div>
                <div className="date">
                    <span>{financialData.date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="summary-cards">
                <div className="balance-card">
                    <h3 className="card-title">Total Activos</h3>
                    <p className="card-value">{formatCurrency(financialData.currentAssets.cash + financialData.currentAssets.accountsReceivable + financialData.currentAssets.inventory + financialData.currentAssets.prepaidExpenses + financialData.fixedAssets.property + financialData.fixedAssets.equipment + financialData.fixedAssets.intangibleAssets + financialData.fixedAssets.accumulatedDepreciation)}</p>
                    <div className="card-change">
                        <span>0%</span> vs período anterior
                    </div>
                </div>
                {/* Add similar cards for Total Pasivos and Patrimonio Neto */}
            </div>

            {/* Financial Statement Sections */}
            <div className="financial-section">
                {/* Assets Section */}
                <div className="section-header">
                    <h2 className="section-title">Activos</h2>
                    <p className="section-description">Recursos económicos controlados por la empresa</p>
                </div>
                {/* Add Current and Fixed Assets sections */}
            </div>

            {/* Liabilities and Equity Section */}
            <div className="financial-section">
                {/* Add similar structure for Liabilities and Equity */}
            </div>

            {/* Financial Ratios Section */}
            <div className="financial-ratios">
                <h2 className="section-title">Indicadores Financieros</h2>
                {/* Add financial ratios here */}
            </div>
        </div>
    );
};

export default BalanceSheet;
