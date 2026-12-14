'use strict';
const E = PuppyWorld;
const $ = id => document.getElementById(id);
const key = 'puppy.continuity.1';
let book = demo, branch = 'main', lens = 'writer', actor = null, timer;
const labels = {confirmed:'已确认',hypothesis:'推测',unknown:'待查'};
function flash(message) {
  $('notice').textContent = message;
  $('notice').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => $('notice').hidden = true, 4000);
}
function run(fn) {
  try { fn(); } catch (e) { flash(e.message); }
}
function el(tag, text, cls = '') {
  const n = document.createElement(tag);
  n.textContent = text;
  n.className = cls;
  return n;
}
function box(parent, value, text) {
  const n = el('label',text);
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.value = value;
  n.prepend(input);
  $(parent).append(n);
}
function selected(id) {
  return [...$(id).querySelectorAll(':checked')].map(n => n.value);
}
function save(next, target, keepLens = false) {
  E.path(next,target);
  book = next;
  branch = target;
  if (!keepLens) { lens = 'writer'; actor = null; }
  $('note').reset();
  try {
    localStorage.setItem(key,JSON.stringify({book,branch}));
    $('storage').textContent = '已暂存于本机浏览器 · 请定期导出 JSON 备份';
  } catch {
    $('storage').textContent = '仅在当前页面保留，请在关闭前导出';
  }
  render();
}
function replace(next) {
  E.validate(next);
  if (confirm('替换当前故事及所有分支？如需保留，请先取消并导出完整存档。')) {
    save(next,next.branches[0].name);
    return true;
  }
}
function fork(id) {
  const name = prompt('从这里开辟新分支，原路径会保留。请输入分支名。');
  if (name) run(() => save(E.fork(book,branch,id,name.trim()),name.trim()));
}
function render() {
  const writer = lens === 'writer';
  const rows = E.view(book,branch,lens,actor);
  $('title').textContent = book.title;
  $('branch').replaceChildren(...book.branches.map(b => new Option(b.name,b.name)));
  $('branch').value = branch;
  $('lenses').replaceChildren();
  for (const [label,mode,name] of [['编剧','writer',null],['读者','reader',null],
    ...book.cast.map(s => [s,'actor',s])]) {
    const button = el('button',label);
    button.setAttribute('aria-pressed',String(mode === lens && name === actor));
    button.onclick = () => { lens = mode; actor = name; render(); };
    $('lenses').append(button);
  }
  $('hint').textContent = writer ? '查看全部记录 · 可从任意一条记录开辟新分支' :
    lens === 'reader' ? '读者视角 · 只列出已公开的内容' : '人物视角 · 只列出该角色知情的内容';
  $('list').replaceChildren();
  $('list').scrollTop = 0;
  $('editor').hidden = $('audit').hidden = !writer;
  $('panels').hidden = !writer;
  $('grid').style.gridTemplateColumns = writer ? '' : '100%';
  $('result').textContent = '';
  $('checkRows').replaceChildren();
  $('actor').replaceChildren(...book.cast.map(x => new Option(x,x)));
  if (writer) {
    const checked = selected('cast');
    $('cast').replaceChildren();
    book.cast.forEach(x => box('cast',x,x));
    for (const c of $('cast').querySelectorAll('input')) c.checked = checked.includes(c.value);
  }
  for (const [n,row] of rows.entries()) {
    const card = el('article','','entry');
    const meta = el('div','','meta');
    meta.append('＋' + row.minute + ' min',el('span',labels[row.kind],row.kind));
    card.append(meta,el('p',row.text));
    if (writer) {
      if (!row.public) meta.append(el('span','幕后','only'));
      const split = el('button','从此分支 ↗','link');
      split.onclick = () => fork(row.id);
      meta.append(split);
      card.append(el('small','知情 · ' + (row.knows.join('、') || '仅编剧')));
      box('checkRows',row.id,(n+1)+' · '+row.text);
    }
    $('list').append(card);
  }
  if (!rows.length) $('list').append(el('p',writer ? '添加第一条记录，开始你的故事。' : '暂无可见记录。'));
  if (writer) {
    const start = el('button','从空白起点分支','link');
    start.onclick = () => fork(null);
    $('list').append(start);
  }
}
$('actor').onchange = $('checkRows').onchange = () => $('result').textContent = '';
$('branch').onchange = () => save(book,$('branch').value,true);
$('probe').onsubmit = event => {
  event.preventDefault();
  const ids = selected('checkRows').map(Number);
  const issues = E.check(book,branch,$('actor').value,ids);
  const all = E.path(book,branch);
  $('result').textContent = !ids.length ? '请先勾选一条记录。' : issues.length ?
    issues.map(x => '第'+(all.indexOf(ids[x.index])+1)+'条 · '+
      (x.code === 'UNAVAILABLE' ? '角色不知情' : '尚未证实')).join(' ｜ ') : '所选记录均已确认，且角色知情。';
};
$('note').onsubmit = event => {
  event.preventDefault();
  run(() => {
    const last = book.scenes[E.path(book,branch).at(-1)];
    save(E.append(book,branch,{minute:(last?.minute ?? 0)+Number($('elapsed').value),
      kind:$('kind').value,text:$('text').value.trim().replace(/[\r\n\t]+/g,' '),
      knows:selected('cast'),public:$('public').checked}),branch);
    $('list').scrollTop = $('list').scrollHeight;
    flash('已添加记录');
  });
};
function download(name,text) {
  const url = URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),10000);
}
$('save').onclick = () => {
  if (confirm('完整 JSON 包含所有分支及秘密。只分享一位角色的知识，请取消并选择视角摘要。'))
    download('pwe-'+Date.now()+'.json',JSON.stringify(book,null,2));
};
$('preview').onclick = () => {
  const summary = E.brief(book,branch,lens,actor);
  if (!summary) return flash('暂无内容可导出');
  $('brief').textContent = summary;
  $('export').showModal();
};
$('close').onclick = () => $('export').close();
$('download').onclick = () => download('brief.txt',$('brief').textContent);
$('new').onclick = () => $('modal').showModal();
$('cancel').onclick = () => $('modal').close();
$('start').onsubmit = event => {
  event.preventDefault();
  try {
    if (replace(E.create($('name').value.trim(),$('people').value.split(/[,，、]/).map(x => x.trim())))) {
      $('modal').close();
      $('start').reset();
    }
  } catch (err) { alert(err.message); }
};
$('demo').onclick = () => replace(demo);
$('load').onclick = () => $('file').click();
$('file').onchange = async event => {
  const [file] = event.target.files;
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 64000000) throw Error('文件超过 64 MB');
    replace(JSON.parse(await file.text()));
  } catch (err) { flash('导入失败 · '+err.message); }
};
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved) save(saved.book,saved.branch);
  else save(demo,'main');
} catch {
  $('storage').textContent = '暂存未读取，当前展示示例 · 编辑前请备份原数据';
  render();
}
