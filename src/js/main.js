// src/js/main.js
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');

function createWindow() {
    const win = new BrowserWindow({
        width: 800,
        height: 600,
        maximizable: true, // Permitir maximizar la ventana
        webPreferences: {
            devTools:true,
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, '../preload.js') // Ajusta la ruta a preload.js
        }
    });
    win.webContents.openDevTools();
    win.loadFile(path.join(__dirname, '../index.html'));
    win.maximize(); // Maximiza la ventana después de crearla
}

// Manejar la solicitud para abrir el diálogo de selección de archivos
ipcMain.handle('dialog:openFile', async () => {
    const result = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [
            { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif'] }
        ]
    });

    return result.filePaths; // Devuelve la ruta del archivo seleccionado
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});