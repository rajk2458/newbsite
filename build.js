// Static site: verifies the app files exist, are complete, and compile. Output dir is /public.
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync('public/index.html', 'utf8');
if (!html.trim().endsWith('</html>')) throw new Error('public/index.html is incomplete');
if (!html.includes('src="app.js')) throw new Error('index.html does not load app.js');
const app = fs.readFileSync('public/app.js', 'utf8');
if (app.length < 40000 || !app.includes('hashchange')) throw new Error('public/app.js looks incomplete');
const parts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).concat(app);
parts.forEach((c, i) => new vm.Script(c, { filename: 'script-' + i + '.js' }));
new vm.Script(fs.readFileSync('api/chat.js', 'utf8').replace('module.exports =', 'const _h ='), { filename: 'api/chat.js' });
console.log('Build OK: index.html, app.js (' + app.length + ' bytes) and api/chat.js are complete and compile. Output: public/');
