import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const projectDir = 'C:\\Users\\durva\\Downloads\\locogro-complete-project (2)\\locogro-complete-project';
const destZip1 = 'C:\\Users\\durva\\Documents\\Codex\\LocoGro-Complete-Project.zip';
const destZip2 = 'C:\\Users\\durva\\Downloads\\LocoGro-Complete-Project.zip';

console.log('Generating LocoGro Project Zip file...');
console.log('Source:', projectDir);

// Remove existing zip if any
if (fs.existsSync(destZip1)) fs.unlinkSync(destZip1);
if (fs.existsSync(destZip2)) fs.unlinkSync(destZip2);

// Exclude heavy caches: node_modules, .next, .idea, .vscode, .git
const cmd = `tar -a -c -f "${destZip1}" --exclude="node_modules" --exclude=".next" --exclude=".git" --exclude=".idea" --exclude=".vscode" -C "${projectDir}" .`;

console.log('Executing:', cmd);
execSync(cmd, { stdio: 'inherit' });

if (fs.existsSync(destZip1)) {
  const stats = fs.statSync(destZip1);
  const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);
  console.log(`✅ Success! Created: ${destZip1} (${sizeMb} MB)`);
  
  // Copy to Downloads folder as well for convenient user access
  fs.copyFileSync(destZip1, destZip2);
  console.log(`✅ Also copied to: ${destZip2}`);
} else {
  console.error('❌ Failed to create zip file.');
}
