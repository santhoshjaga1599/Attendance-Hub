import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

/**
 * React Application Entry Point
 * 
 * This is the root of the React application.
 * The App component is rendered into the root element in public/index.html
 */

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

/**
 * React.StrictMode helps identify potential problems in the application:
 * - Identifies unsafe lifecycles
 * - Warns about legacy string ref API
 * - Warns about deprecated findDOMNode usage
 * - Detects unexpected side effects
 * 
 * It only runs in development mode and has no effect in production.
 */
