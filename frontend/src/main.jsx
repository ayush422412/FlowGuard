import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './store/index.js';
import HomePage from './pages/HomePage.jsx';
import './style.css';

createRoot(document.getElementById('root')).render(<React.StrictMode><Provider store={store}><HomePage /></Provider></React.StrictMode>);
