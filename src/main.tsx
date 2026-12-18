import { createRoot } from 'react-dom/client';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/800.css';
import Home from './app/page';
import './app/globals.css';

createRoot(document.getElementById('root')!).render(<Home />);
