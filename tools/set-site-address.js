// Changes AAIDA's public web address everywhere it is written.
// Usage, from the project folder:  node tools/set-site-address.js https://aaida.example.com
// Run it only once the new address opens the app, then commit and deploy.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

let next;
try { next = new URL(process.argv[2]); } catch { /* handled below */ }
if (!next || next.protocol !== 'https:' || next.pathname !== '/' || next.search || next.hash) {
  console.error('Give the full address, for example: node tools/set-site-address.js https://aaida.example.com');
  process.exit(1);
}

// robots.txt holds the current address
const current = new URL(read('robots.txt').match(/^Sitemap:\s*(\S+)/m)[1]);
const files = fs.readdirSync(root).filter(f => /^AAIDA_.*\.(html|jsx)$/.test(f))
  .concat('README.md', 'robots.txt', 'sitemap.xml');

for (const file of files) {
  const before = read(file);
  let after = before.split(current.host).join(next.host);
  if (file === 'sitemap.xml') {
    after = after.replace(/<lastmod>.*?<\/lastmod>/, `<lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>`);
  }
  if (after !== before) fs.writeFileSync(path.join(root, file), after);
  console.log(`${file}: ${before.split(current.host).length - 1} replaced`);
}
console.log(`${current.host} -> ${next.host}`);
