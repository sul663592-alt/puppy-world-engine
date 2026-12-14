'use strict';
// The fixture has no network access. Only the rendered result is read back.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');

function verify() {
  const get = id => document.getElementById(id);
  function assert(ok, label) { if (!ok) throw Error(label); }
  try {
    assert(get('list').querySelectorAll('article').length === 4, 'initial view');
    const boxes = get('checkRows').querySelectorAll('input');
    boxes[1].click();
    boxes[3].click();
    get('probe').requestSubmit();
    assert(get('result').textContent.includes('不知情') && get('result').textContent.includes('尚未证实'), 'diagnostics');
    get('lenses').children[2].click();
    get('preview').click();
    assert(!get('brief').textContent.includes('手灯') && get('brief').textContent.includes('沈灯'), 'redaction');
    get('close').click();
    get('branch').selectedIndex = 1;
    get('branch').dispatchEvent(new Event('change'));
    assert(get('panels').hidden && get('list').textContent.includes('日记'), 'switch');
    get('lenses').children[0].click();
    window.prompt = () => 'New route';
    get('list').querySelector('button').click();
    get('text').value = '<b>example</b>';
    get('cast').querySelector('input').click();
    get('note').requestSubmit();
    assert(get('list').querySelectorAll('article').length === 2, 'fork');
    assert(get('list').textContent.includes('<b>example</b>'), 'escaped text');
    assert(document.documentElement.scrollWidth <= innerWidth, 'viewport');
    window.confirm = () => true;
    get('new').click();
    get('name').value = 'New world';
    get('people').value = 'A,B';
    get('start').requestSubmit();
    assert(get('title').textContent === 'New world', 'new');
    document.body.dataset.test = 'passed';
  } catch (err) { document.body.dataset.test = 'failed: '+err.message; }
}

const folder = fs.mkdtempSync(path.join(os.tmpdir(),'pwe-'));
try {
  const file = path.join(folder,'check.html');
  fs.writeFileSync(file,fs.readFileSync('PuppyWorld.html','utf8').replace('</html>',
    '<script>('+verify.toString()+')()</script></html>'));
  for (const width of [390,1280]) {
    const html = execFileSync(process.env.CHROME || 'google-chrome',[
      '--headless','--disable-gpu','--disable-background-networking','--no-first-run',
      '--user-data-dir='+path.join(folder,String(width)),'--window-size='+width+',900',
      '--dump-dom',pathToFileURL(file).href
    ],{encoding:'utf8',timeout:30000});
    const outcome = html.match(/<body[^>]*data-test="([^"]+)"/)?.[1];
    if (outcome !== 'passed') throw Error(outcome || 'Browser test did not run');
    console.log('Browser checks passed at requested width',width);
  }
} finally { fs.rmSync(folder,{recursive:true,force:true}); }
