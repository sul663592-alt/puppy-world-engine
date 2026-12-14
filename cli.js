#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const E = require('./src/engine');
const [cmd,file,branch='main',actor,...claims] = process.argv.slice(2);
try {
  if (!file) throw Error('Usage: node cli.js validate|view|check FILE [branch] [actor] [claim ids...]');
  const book = JSON.parse(fs.readFileSync(file,'utf8'));
  E.validate(book);
  if (cmd === 'validate') console.log('OK',book.branches.length,'branches,',book.scenes.length,'entries');
  else if (cmd === 'view') console.log(E.brief(book,branch,actor ? 'actor' : 'reader',actor));
  else if (cmd === 'check' && claims.length && claims.every(x => /^\d+$/.test(x))) {
    const errors = E.check(book,branch,actor,claims.map(Number));
    console.log(JSON.stringify(errors));
    if (errors.length) process.exitCode = 1;
  } else throw Error('Invalid command or missing claims');
} catch (err) {
  console.error(err instanceof SyntaxError ? 'Invalid JSON' : err.message);
  process.exitCode = 2;
}
