// Clean environment to prevent parent IDE / terminal from forcing Electron into Node mode
delete process.env.ELECTRON_RUN_AS_NODE;

const { spawn } = require('child_process');
const electron = require('electron');
const path = require('path');

const cleanEnv = Object.assign({}, process.env);
delete cleanEnv.ELECTRON_RUN_AS_NODE;

const args = [path.join(__dirname, 'main.cjs'), ...process.argv.slice(2)];

const child = spawn(electron, args, {
  stdio: 'inherit',
  env: cleanEnv,
  windowsHide: false,
});

child.on('close', (code) => {
  process.exit(code || 0);
});

child.on('error', (err) => {
  console.error('[Cinema Electron Launcher Error]:', err);
  process.exit(1);
});

