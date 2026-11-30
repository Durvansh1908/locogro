import { spawn } from 'child_process';
import fs from 'fs';

console.log('=====================================================');
console.log('🚀 Starting LocoGro Platform (Backend + Frontend + ML)...');
console.log('=====================================================');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const pythonVenvExe = 'C:\\locogro_ml\\venv\\Scripts\\python.exe';

// 1. Start Python Random Forest ML Microservice on Port 5001
let mlServer = null;
if (fs.existsSync(pythonVenvExe)) {
  console.log('🌲 Booting Random Forest Expiry Model Service (Port 5001)...');
  mlServer = spawn(pythonVenvExe, ['app.py'], {
    cwd: 'C:\\locogro_ml',
    stdio: 'inherit',
    shell: true,
  });
}

// 2. Start Server on Port 5000
const server = spawn(npmCmd, ['--prefix', 'server', 'run', 'dev'], {
  stdio: 'inherit',
  shell: true,
});

// 3. Start Client Next.js on Port 3000
const client = spawn(npmCmd, ['--prefix', 'client', 'run', 'dev'], {
  stdio: 'inherit',
  shell: true,
});

function cleanup() {
  console.log('\nStopping LocoGro dev servers...');
  try { if (mlServer) mlServer.kill(); } catch (e) {}
  try { server.kill(); } catch (e) {}
  try { client.kill(); } catch (e) {}
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);

