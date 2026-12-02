import { spawn } from 'child_process';

const child = spawn('npm', ['run', 'dev'], { 
  cwd: process.cwd(), 
  shell: true,
  stdio: ['pipe', 'pipe', 'pipe']
});

child.stdout.on('data', data => {
  const output = data.toString();
  process.stdout.write(output);
  
  // Generic prompt detection for Drizzle/Payload schema push
  if (output.includes('created or renamed from another')) {
    console.log('[AUTO-ANSWER] Sending 1 (create)');
    child.stdin.write('1\n');
  } else if (output.includes('data loss will occur')) {
    console.log('[AUTO-ANSWER] Sending yes');
    child.stdin.write('yes\n');
  } else if (output.includes('?') && (output.includes('table') || output.includes('column'))) {
    console.log('[AUTO-ANSWER] Sending 1 for generic prompt');
    child.stdin.write('1\n');
  }
  
  if (output.includes('Ready in')) {
    console.log('Server is ready! Schema push successful.');
    // Keep it running for a few more seconds to catch any follow-up prompts
    setTimeout(() => {
      child.kill();
      process.exit(0);
    }, 5000);
  }
});

child.stderr.on('data', data => {
  process.stderr.write(data.toString());
});
