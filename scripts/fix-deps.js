const fs = require('fs');
const path = require('path');

exports.default = async function(context) {
  const appOutDir = context.appOutDir;
  const resourcesDir = path.join(appOutDir, 'resources');
  const appDir = path.join(resourcesDir, 'app');
  const nodeModulesDir = path.join(appDir, 'node_modules');
  
  // Получаем projectDir правильно
  const projectDir = context.packager?.projectDir || process.cwd();
  
  console.log('appOutDir:', appOutDir);
  console.log('projectDir:', projectDir);
  
  if (!fs.existsSync(nodeModulesDir)) {
    fs.mkdirSync(nodeModulesDir, { recursive: true });
  }
  
  const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf8'));
  const deps = { ...pkg.dependencies };
  
  for (const dep of Object.keys(deps)) {
    const srcDir = path.join(projectDir, 'node_modules', dep);
    const destDir = path.join(nodeModulesDir, dep);
    
    if (fs.existsSync(srcDir)) {
      copyDirSync(srcDir, destDir);
      console.log(`Copied ${dep}`);
    } else {
      console.log(`NOT FOUND: ${dep}`);
    }
  }
};

function copyDirSync(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}