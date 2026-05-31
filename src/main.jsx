import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Global stylesheets (order matches the legacy CVcraft index.html).
import './styles/base.css';
import './styles/landing.css';
import './styles/editor.css';
import './styles/detail.css';
import './styles/tiptap.css';

createRoot(document.getElementById('root')).render(<App />);
