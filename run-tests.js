import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

async function runTest(testFile) {
  console.log(`\nRunning test: ${testFile}`);
  try {
    const { stdout, stderr } = await execPromise(`node --import tsx node_modules/mocha/bin/mocha ${testFile}`);
    console.log(stdout);
    if (stderr) console.error(stderr);
    console.log(`✅ ${testFile} passed\n`);
    return true;
  } catch (error) {
    console.error(`❌ ${testFile} failed`);
    console.error(error.stdout || error.message);
    return false;
  }
}

async function runAllTests() {
  const testFiles = [
    'test/simple.test.ts',
    'test/server.test.ts',
    'test/rx-http-server.test.ts'
  ];

  let allPassed = true;
  
  for (const testFile of testFiles) {
    const passed = await runTest(testFile);
    if (!passed) {
      console.log(`Stopping tests due to failure in ${testFile}`);
      allPassed = false;
      break;
    }
  }

  if (allPassed) {
    console.log('🎉 All tests passed!');
  } else {
    process.exit(1);
  }
}

runAllTests();
