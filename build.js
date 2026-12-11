
const fs = require('fs');
const vm = require('vm');

// Create public folder and copy frontend files
fs.mkdirSync('public', { recursive: true });
fs.copyFileSync('index.html', 'public/index.html');
fs.copyFileSync('app.js', 'public/app.js');
fs.copyFileSync('supabase-config.js', 'public/supabase-config.js');
// Verify frontend files
const html = fs.readFileSync('public/index.html', 'utf8');

if (!html.trim().endsWith('</html>')) {
  throw new Error('public/index.html is incomplete');
}

if (!html.includes('src="app.js')) {
  throw new Error('index.html does not load app.js');
}

const app = fs.readFileSync('public/app.js', 'utf8');

if (app.length < 40000 || !app.includes('hashchange')) {
  throw new Error('public/app.js looks incomplete');
}

// Compile-check JavaScript
const parts = [
  ...html.matchAll(/<script>([\s\S]*?)<\/script>/g)
].map(m => m[1]).concat(app);

parts.forEach((c, i) => {
  new vm.Script(c, { filename: 'script-' + i + '.js' });
});

// Verify AI backend
const chat = fs.readFileSync('api/chat.js', 'utf8');

new vm.Script(
  chat.replace('module.exports =', 'const _h ='),
  { filename: 'api/chat.js' }
);

console.log(
  'Build OK: frontend and AI backend verified. Output: public/'
);
