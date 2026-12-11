const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, net, protocol, screen } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

let mainWindow = null;
let tray = null;
let isQuitting = false;
let currentMode = 'full';
let lastVisibleMode = 'full';
let fullWindowState = null;
let locale = 'ko';
let trayPlayback = { title: '', playing: false };

const catalogs = {
  ko: {},
  en: require('./locales/en.json'),
  ja: require('./locales/ja.json'),
  fr: require('./locales/fr.json'),
};
const appTitle = '온음 — 가볍고 편한 음악 플레이어';
const t = (source) => catalogs[locale][source] ?? source;

const APP_URL = 'onum://app/';
const distDir = path.join(__dirname, '..', 'dist');

protocol.registerSchemesAsPrivileged([
  { scheme: 'onum', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function serveAppFile(request) {
  const url = new URL(request.url);
  if (url.host !== 'app') return new Response(null, { status: 404 });

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return new Response(null, { status: 400 });
  }

  const filePath = path.join(distDir, pathname === '/' ? 'index.html' : pathname);
  const relativePath = path.relative(distDir, filePath);
  if (!relativePath || relativePath === '..' ||
      relativePath.startsWith('..' + path.sep) || path.isAbsolute(relativePath) ||
      pathname.includes('\\') || pathname.includes('\0')) {
    return new Response(null, { status: 400 });
  }

  return net.fetch(pathToFileURL(filePath).href);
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
  if (!mainWindow || !['full', 'mini', 'tray'].includes(mode)) return;
  if (mode === 'mini' && mainWindow.isFullScreen?.()) {
    mainWindow.once('leave-full-screen', () => applyWindowMode('mini'));
    mainWindow.setFullScreen(false);
    return;
  }
  const previousMode = currentMode === 'tray' ? lastVisibleMode : currentMode;
  if (mode === 'tray') {
    currentMode = 'tray';
    mainWindow.hide();
    mainWindow.setAlwaysOnTop(false);
  } else {
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (mode !== previousMode) {
      if (mode === 'mini') {
        fullWindowState = {
          bounds: mainWindow.getNormalBounds(),
          maximized: mainWindow.isMaximized(),
        };
        const { workArea } = screen.getDisplayMatching(mainWindow.getBounds());
        if (fullWindowState.maximized) mainWindow.unmaximize();
        mainWindow.setMinimumSize(1, 1);
        mainWindow.setContentSize(400, 240);
        const { width, height } = mainWindow.getBounds();
        mainWindow.setPosition(
          Math.max(workArea.x, workArea.x + workArea.width - width - 20),
          Math.max(workArea.y, workArea.y + workArea.height - height - 20),
        );
        mainWindow.setResizable(false);
      } else {
        mainWindow.setResizable(true);
        mainWindow.setMinimumSize(1024, 680);
        if (fullWindowState) {
          mainWindow.setBounds(fullWindowState.bounds);
          if (fullWindowState.maximized) mainWindow.maximize();
        }
      }
    }
    currentMode = mode;
    lastVisibleMode = mode;
    mainWindow.setAlwaysOnTop(mode === 'mini', 'floating');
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
    title: t(appTitle),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL || APP_URL);

  // Keep playback active when the window is hidden.
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      applyWindowMode('tray');
    }
  });
}

function updateTrayMenu() {
  if (!tray) return;
  tray.setToolTip(t(appTitle));

  const items = [];
  if (process.platform === 'darwin') {
    const { title, playing } = trayPlayback;
    const send = (command) => mainWindow?.webContents.send('klangdeck:tray-command', command);
    const characters = Array.from(title);
    tray.setTitle(playing && characters.length > 26 ? characters.slice(0, 25).join('') + '…' : playing ? title : '');
    items.push(
      { label: title || t('재생 중인 곡 없음'), enabled: false },
      { label: t('이전 곡'), enabled: Boolean(title), click: () => send('previous') },
      { label: t(playing ? '일시정지' : '재생'), enabled: Boolean(title), click: () => send('toggle') },
      { label: t('다음 곡'), enabled: Boolean(title), click: () => send('next') },
      { label: t('정지'), enabled: Boolean(title), click: () => send('stop') },
      { type: 'separator' },
    );
  }
  items.push(
    {
      label: t('전체 창 열기'),
      click: () => applyWindowMode('full'),
    },
    {
      label: t('미니 윈도우 (항상 위)'),
      click: () => applyWindowMode('mini'),
    },
    { type: 'separator' },
    {
      label: t(process.platform === 'darwin' ? '메뉴 막대로 숨기기' : '시스템 트레이로 숨기기'),
      click: () => applyWindowMode('tray'),
    },
    { type: 'separator' },
    {
      label: t('온음 완전 종료'),
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  );

  tray.setContextMenu(Menu.buildFromTemplate(items));
}

function createTray() {
  tray = new Tray(createTrayIcon());
  updateTrayMenu();
  if (process.platform === 'win32') {
    const restoreFromTray = () => applyWindowMode(currentMode === 'tray' ? lastVisibleMode : currentMode);
    tray.on('click', restoreFromTray);
    tray.on('double-click', restoreFromTray);
  }
}

ipcMain.on('klangdeck:tray-playback', (event, state) => {
  if (process.platform !== 'darwin' || event.sender !== mainWindow?.webContents ||
      typeof state?.title !== 'string' || typeof state?.playing !== 'boolean') return;
  const title = state.title.replace(/[\r\n\t]/g, ' ').trim().slice(0, 180);
  if (trayPlayback.title === title && trayPlayback.playing === state.playing) return;
  trayPlayback = { title, playing: state.playing };
  updateTrayMenu();
});

ipcMain.on('klangdeck:set-locale', (event, requestedLocale) => {
  if (event.sender !== mainWindow?.webContents || typeof requestedLocale !== 'string' ||
      !Object.hasOwn(catalogs, requestedLocale)) return;
  locale = requestedLocale;
  mainWindow.setTitle(t(appTitle));
  updateTrayMenu();
});

ipcMain.on('klangdeck:set-window-mode', (event, mode) => {
  if (event.sender === mainWindow?.webContents) applyWindowMode(mode);
});

app.whenReady().then(async () => {
  protocol.handle('onum', serveAppFile);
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
});
