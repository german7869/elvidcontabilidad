import React, { useState, useEffect } from 'react';
import './styles.css';

function App() {
    const [accessGranted, setAccessGranted] = useState(false);
    const [currentUrl, setCurrentUrl] = useState('');
    const allowedUrl = 'https://orohotelboutique.com'; // CHANGE THIS TO YOUR ALLOWED URL

    useEffect(() => {
        const url = window.location.href;
        setCurrentUrl(url);
        
        if (url === allowedUrl) {
            setAccessGranted(true);
        }
    }, []);

    return (
        <div className={`min-h-screen flex flex-col ${accessGranted ? 'access-granted' : 'access-denied'}`}>
            <header className="bg-white shadow-md py-4">
                <div className="container mx-auto px-4">
                    <h1 className="text-2xl font-bold text-center text-gray-800">
                        {accessGranted ? 'Bienvenido a Orohotel' : 'Access Restricted'}
                    </h1>
                </div>
            </header>
            
            <main className="flex-grow container mx-auto px-4 py-8">
                {accessGranted ? (
                    <div className="content-transition">
                        <div className="text-center mb-8">
                            <div className="logo-placeholder">
                                <span className="text-gray-500">App Logo</span>
                            </div>
                            <h2 className="text-xl font-semibold mt-4 text-gray-700">
                                You have successfully accessed the protected content
                            </h2>
                        </div>
                        
                        <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
                            <h3 className="text-lg font-medium text-gray-800 mb-4">
                                Important Information
                            </h3>
                            <p className="text-gray-600 mb-4">
                                This content is only available when accessed from the authorized URL. 
                                Any other access attempts will be denied.
                            </p>
                            <div className="bg-blue-50 p-4 rounded-md">
                                <p className="text-blue-700">
                                    <strong>Current URL:</strong> {currentUrl}
                                </p>
                                <p className="text-blue-700 mt-2">
                                    <strong>Allowed URL:</strong> {allowedUrl}
                                </p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="content-transition text-center">
                        <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-8">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <h2 className="text-xl font-bold mt-4 text-gray-800">Access Denied</h2>
                            <p className="text-gray-600 mt-2">
                                This application is restricted and can only be accessed from the authorized URL.
                            </p>
                            <div className="mt-6 bg-gray-50 p-4 rounded-md">
                                <p className="text-sm text-gray-600">
                                    <strong>Current URL:</strong> {currentUrl}
                                </p>
                                <p className="text-sm text-gray-600 mt-1">
                                    <strong>Expected URL:</strong> {allowedUrl}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </main>
            
            <footer className="bg-gray-800 text-white py-4">
                <div className="container mx-auto px-4 text-center">
                    <p className="text-sm">
                        &copy; {new Date().getFullYear()} Secure Application. All rights reserved.
                    </p>
                </div>
            </footer>
        </div>
    );
}

export default App;
