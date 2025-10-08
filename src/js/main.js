const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

let djangoServerProcess;

function startDjangoServer() {
    console.log(`[INFO] Intentando iniciar Backend Django...`);

    if (app.isPackaged) {
        // --- MODO PRODUCCIÓN ---
        const baseName = 'mi_backend_django';
        const exeName = process.platform === 'win32' ? `${baseName}.exe` : baseName;
        const djangoExecutablePath = path.join(process.resourcesPath, 'app-backend', exeName);
        const djangoCwd = path.dirname(djangoExecutablePath);

        console.log(`[INFO] Buscando ejecutable en: ${djangoExecutablePath}`);
        if (!fs.existsSync(djangoExecutablePath)) {
            console.error(`[ERROR CRITICO] El ejecutable del backend no se encontró en: ${djangoExecutablePath}`);
            return;
        }

        const args = ['runserver', '--noreload', '127.0.0.1:8001'];
        djangoServerProcess = spawn(djangoExecutablePath, args, { cwd: djangoCwd });

    } else {
        // --- MODO DESARROLLO ---
        const pythonExecutable = path.join(app.getAppPath(), 'venv', 'Scripts', 'python.exe');
        const managePyPath = path.join(app.getAppPath(), 'manage.py');
        console.log(`[INFO] Ejecutando servidor de desarrollo con: ${pythonExecutable}`);

        const args = [managePyPath, 'runserver', '127.0.0.1:8001', '--noreload'];
        djangoServerProcess = spawn(pythonExecutable, args, { cwd: app.getAppPath() });
    }

    // Manejadores de salida y cierre (común para ambos modos)
    djangoServerProcess.stdout.on('data', (data) => console.log(`[Django_Salida]: ${data.toString().trim()}`));
    djangoServerProcess.stderr.on('data', (data) => console.error(`[Django_ERROR]: ${data.toString().trim()}`));
    djangoServerProcess.on('close', (code) => console.log(`[INFO] Backend Django terminó con código ${code}.`));
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, '..', 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        }

    });

    win.loadFile(path.join(__dirname, '..', 'index.html'));
    win.maximize();
    // win.webContents.openDevTools();
}

app.whenReady().then(() => {
    startDjangoServer();
    createWindow();
});

app.on('window-all-closed', () => {
    if (djangoServerProcess) {
        console.log('[INFO] Cerrando el servidor Django...');
        djangoServerProcess.kill();
    }
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});