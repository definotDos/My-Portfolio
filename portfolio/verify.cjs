const fs = require('node:fs');
const html = fs.readFileSync('dist/index.html', 'utf8');
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(match => match[1]);
const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
if (anchors.some(anchor => !ids.includes(anchor))) throw Error('Unresolved navigation target');
if (new Set(ids).size !== ids.length) throw Error('Duplicate element IDs');
for (const file of ['styles.css', 'readability.css', 'motion.css', 'palette.css', 'projects.css', 'stars.css', 'student-id.css', 'student-id.js', 'app.js', 'motion.js', 'assets/profile.jpg']) if (!fs.existsSync('dist/' + file)) throw Error('Missing local asset');
console.log(`Verified ${anchors.length} navigation targets, ${ids.length} unique IDs, and local assets.`);

