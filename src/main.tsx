import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './style.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing RationSaathi application root');
createRoot(root).render(<App />);
