const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, screen } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

let mainWindow = null;
let tray = null;
let staticServer = null;
let isQuitting = false;
let currentMode = 'full';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function startDistServer(distDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      let filePath = path.join(distDir, cleanUrl === '/' ? 'index.html' : cleanUrl);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

const zlib = require('zlib');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createTrayIcon() {
  // 32x32 RGBA PNG: dark charcoal badge (#181B20) + orange core (#F97316)
  const size = 32;
  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4;
      const inOrange = x >= 7 && x < 25 && y >= 7 && y < 25;
      if (inOrange) {
        raw[px] = 0xf9;
        raw[px + 1] = 0x73;
        raw[px + 2] = 0x16;
        raw[px + 3] = 0xff;
      } else {
        raw[px] = 0x18;
        raw[px + 1] = 0x1b;
        raw[px + 2] = 0x20;
        raw[px + 3] = 0xff;
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const idat = zlib.deflateSync(raw);
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', idat),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
  const img = nativeImage.createFromBuffer(png);
  return process.platform === 'darwin'
    ? img.resize({ width: 18, height: 18 })
    : img;
}

function applyWindowMode(mode) {
  if (!mainWindow) return;
  currentMode = mode;

  if (mode === 'tray') {
    mainWindow.hide();
    mainWindow.setAlwaysOnTop(false);
  } else if (mode === 'mini') {
    const workArea = screen.getPrimaryDisplay().workArea;
    const width = 400;
    const height = 240;
    mainWindow.setResizable(false);
    mainWindow.setMinimumSize(360, 210);
    mainWindow.setBounds({
      x: workArea.x + workArea.width - width - 20,
      y: workArea.y + workArea.height - height - 20,
      width,
      height,
    });
    mainWindow.setAlwaysOnTop(true, 'floating');
    mainWindow.show();
    mainWindow.focus();
  } else {
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setResizable(true);
    mainWindow.setMinimumSize(1024, 680);
    mainWindow.setSize(1360, 860);
    mainWindow.center();
    mainWindow.show();
    mainWindow.focus();
  }

  mainWindow.webContents.send('klangdeck:window-mode-changed', mode);
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#111214',
    title: '온음 — 가볍고 편한 음악 플레이어',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    const distDir = path.join(__dirname, '..', 'dist');
    const started = await startDistServer(distDir);
    staticServer = started.server;
    await mainWindow.loadURL(started.url);
  }

  // Minimize to Windows system tray on close button unless explicitly quitting
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      applyWindowMode('tray');
    }
  });
}

function createTray() {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('온음 — 가볍고 편한 음악 플레이어');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '전체 창 열기',
      click: () => applyWindowMode('full'),
    },
    {
      label: '미니 윈도우 (항상 위)',
      click: () => applyWindowMode('mini'),
    },
    { type: 'separator' },
    {
      label: '우측 하단 트레이로 숨기기',
      click: () => applyWindowMode('tray'),
    },
    { type: 'separator' },
    {
      label: '온음 완전 종료',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => {
    if (currentMode === 'tray' || !mainWindow?.isVisible()) {
      applyWindowMode('mini');
    } else {
      applyWindowMode('full');
    }
  });
  tray.on('double-click', () => applyWindowMode('full'));
}

ipcMain.on('klangdeck:set-window-mode', (_event, mode) => {
  applyWindowMode(mode);
});

app.whenReady().then(async () => {
  await createWindow();
  createTray();
});

app.on('activate', () => {
  if (mainWindow) {
    applyWindowMode('full');
  } else {
    void createWindow();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  if (staticServer) {
    staticServer.close();
  }
});
