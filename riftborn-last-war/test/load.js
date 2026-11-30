// Loads the game's rule files into Node so they can be tested without a browser.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const dir = path.join(__dirname, '..', 'js');
const files = ['core.js', 'data.js', 'missions.js', 'pathing.js', 'engine.js'];
if (fs.existsSync(path.join(dir, 'ai.js'))) files.push('ai.js');
for (const f of files) vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
module.exports = globalThis.RB;
