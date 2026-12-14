// A scene is an immutable checkpoint. Branch heads point into the same append-only log.
(function (scope) {
  'use strict';
  const FORMAT = 'pwe-continuity/1';
  const KINDS = ['confirmed', 'hypothesis', 'unknown'];
  const valid = (condition, message) => { if (!condition) throw new Error(message); };
  const str = (s, max = 80) => typeof s === 'string' && s.trim() === s &&
    s.length > 0 && s.length <= max && !/[\u0000-\u001f]/.test(s);
  const list = (a, max) => Array.isArray(a) && a.length <= max;
  const unique = a => new Set(a).size === a.length;
  const time = t => Number.isSafeInteger(t) && t >= 0;
  function fields(row, keys) {
    valid(row && typeof row === 'object' && !Array.isArray(row) &&
      Object.keys(row).length === keys.length && keys.every(k => Object.hasOwn(row, k)),
      '字段不完整或含未知字段 / Expected: ' + keys.join(', '));
  }
  function validate(book) {
    fields(book, ['format','title','cast','branches','scenes']);
    valid(book.format === FORMAT && str(book.title), '格式或标题错误 / Invalid book');
    valid(list(book.cast, 32) && book.cast.length && unique(book.cast) &&
      book.cast.every(x => str(x, 36)), '需要 1–32 个不同角色 / Invalid cast');
    valid(list(book.scenes, 5000) && list(book.branches, 128) && book.branches.length,
      '分支或记录数量超限 / Invalid size');
    const reachable = new Set();
    const earlier = (id, max) => id === null || (time(id) && id < max);
    for (const [i, e] of book.scenes.entries()) {
      fields(e, ['parent','minute','kind','text','knows','public']);
      valid(earlier(e.parent, i), '无效的前序记录 / Bad parent #' + i);
      valid(time(e.minute) && (e.parent === null || e.minute >= book.scenes[e.parent].minute),
        '时间倒退 / Invalid time #' + i);
      valid(KINDS.includes(e.kind) && str(e.text, 1200) && typeof e.public === 'boolean',
        '记录内容不合规 / Bad entry #' + i);
      valid(list(e.knows, book.cast.length) && unique(e.knows) &&
        e.knows.every(name => book.cast.includes(name)), '知情角色无效 / Invalid audience #' + i);
    }
    for (const b of book.branches) {
      fields(b, ['name','head']);
      valid(str(b.name, 42) && earlier(b.head, book.scenes.length), '无效分支 / Invalid branch');
      for (let i = b.head; i !== null && !reachable.has(i); i = book.scenes[i].parent) reachable.add(i);
    }
    valid(unique(book.branches.map(b => b.name)), '分支重名 / Duplicate branch');
    valid(reachable.size === book.scenes.length, '存在游离记录 / Orphan entry');
    return true;
  }
  function create(title, cast) {
    const book = {format: FORMAT, title, cast: [...cast], branches:[{name:'main',head:null}], scenes:[]};
    validate(book);
    return book;
  }
  function head(book, branch) {
    validate(book);
    const b = book.branches.find(b => b.name === branch);
    valid(b, '找不到分支 / Unknown branch');
    return b.head;
  }
  function path(book, branch) {
    const ids = [];
    for (let i = head(book, branch); i !== null; i = book.scenes[i].parent) ids.push(i);
    return ids.reverse();
  }
  function append(book, branch, entry) {
    const parent = head(book, branch);
    fields(entry,['minute','kind','text','knows','public']);
    const next = structuredClone(book);
    next.branches.find(b => b.name === branch).head = next.scenes.length;
    next.scenes.push({...structuredClone(entry), parent});
    validate(next);
    return next;
  }
  function fork(book, branch, at, name) {
    const ids = path(book, branch);
    valid(at === null || ids.includes(at), '请选择本分支的节点 / Unrelated checkpoint');
    const next = structuredClone(book);
    next.branches.push({name,head:at});
    validate(next);
    return next;
  }
  // Public means reader-visible. Characters may know private facts and miss public ones.
  function view(book, branch, lens = 'reader', actor = null) {
    const ids = path(book, branch);
    valid(lens === 'writer' || lens === 'reader' || (lens === 'actor' && book.cast.includes(actor)),
      '视角无效 / Invalid perspective');
    return ids.map(id => ({id, row:book.scenes[id]})).filter(({row}) =>
      lens === 'writer' || (lens === 'reader' ? row.public : row.knows.includes(actor)))
      .map(({id, row}) => lens === 'writer' ? {...structuredClone(row), id} :
        {text:row.text, minute:row.minute, kind:row.kind});
  }
  function brief(book, branch, lens, actor) {
    const labels = {confirmed:'已确认', hypothesis:'推测', unknown:'待查'};
    return view(book,branch,lens,actor).map(r =>
      '+' + r.minute + ' min · ' + labels[r.kind] + ' ｜ ' + r.text).join('\n');
  }
  // List only the positions of out-of-view claims. Never copy their text into diagnostics.
  function check(book, branch, actor, claims) {
    const ids = new Set(path(book,branch));
    valid(book.cast.includes(actor) && list(claims,5000), 'Invalid actor or claims');
    const issues = [];
    claims.forEach((id,index) => {
      if (!ids.has(id) || !book.scenes[id].knows.includes(actor)) issues.push({index,code:'UNAVAILABLE'});
      else if (book.scenes[id].kind !== 'confirmed') issues.push({index,code:'UNCONFIRMED'});
    });
    return issues;
  }
  const api = {create,validate,path,append,fork,view,brief,check};
  if (typeof module !== 'undefined') module.exports = api;
  else scope.PuppyWorld = api;
})(globalThis);
