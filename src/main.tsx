import React from 'react';import ReactDOM from 'react-dom/client';import App from './App';import './styles.css';
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();(window as Window&{lexiflowInstall?:Event}).lexiflowInstall=e});
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
