const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Setting up RTL testing environment...');

// Function to run commands and handle errors
function runCommand(command) {
  try {
    console.log(`Running: ${command}`);
    execSync(command, { stdio: 'inherit' });
    return true;
  } catch (error) {
    console.error(`Error executing command: ${command}`);
    console.error(error.message);
    return false;
  }
}

// Create directories if they don't exist
function ensureDirectoryExists(dir) {
  const fullPath = path.join(process.cwd(), dir);
  if (!fs.existsSync(fullPath)) {
    console.log(`Creating directory: ${dir}`);
    fs.mkdirSync(fullPath, { recursive: true });
  }
}

// Main setup steps
async function setup() {
  // 1. Install dependencies
  console.log('\nInstalling dependencies...');
  runCommand('npm install');

  // 2. Install Playwright
  console.log('\nInstalling Playwright...');
  runCommand('npx playwright install');

  // 3. Create directories
  console.log('\nSetting up directories...');
  ensureDirectoryExists('tests');
  ensureDirectoryExists('tests/utils');

  // 4. Update visual test snapshots
  console.log('\nGenerating initial screenshots for visual regression testing...');
  console.log('(This may take a moment)');
  runCommand('npx playwright test tests/rtl-ui-visual.test.ts --update-snapshots');

  console.log('\n✅ RTL testing environment set up successfully!');
  console.log('\nRun the following commands to test your RTL implementation:');
  console.log('- npm run test:rtl         (Run all RTL tests)');
  console.log('- npm run test:rtl:health  (Run health check tests)');
  console.log('- npm run test:rtl:ui      (Run tests with UI)');
  console.log('- npm run test:rtl:report  (Generate HTML report)');
}

// Run the setup
setup().catch(error => {
  console.error('Setup failed:');
  console.error(error);
  process.exit(1);
}); 