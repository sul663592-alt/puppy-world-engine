'use strict';
const fs = require('node:fs');
const read = name => fs.readFileSync(name,'utf8');
const demo = require('./examples/harbor.json');
require('./src/engine').validate(demo);
const html = read('web/page.html')
  .replace('/*ENGINE*/', () => read('src/engine.js'))
  .replace('/*EXAMPLE*/', () => JSON.stringify(demo).replaceAll('<','\\u003c'))
  .replace('/*APP*/', () => read('web/app.js'));
fs.writeFileSync('PuppyWorld.html','<!--\n'+read('LICENSE')+'-->\n'+html);
