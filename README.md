# Puppy World Engine · 万象

**A local-first continuity tracker for branching fiction.** Track what actually happened, who has heard it, and which version of the story it belongs to. Run it in a browser, from Node.js, or as a small library. No API key, dependencies or remote storage. Chinese UI with English developer docs below.

**[下载单文件版 · Download PuppyWorld.html](https://github.com/sul663592-alt/puppy-world-engine/raw/refs/heads/main/PuppyWorld.html)**　·　[示例存档](examples/harbor.json)　·　[贡献指南](CONTRIBUTING.md)　·　[MIT](LICENSE)

## 两分钟体验

将上面的 HTML 保存到本地，用现代浏览器打开。第一版自带原创短篇示例《雾港夜班》。一个故事问题，三种答案。

| 视角 | 末班车为什么停运？ |
| --- | --- |
| 编剧 | 桥上有红色手灯，调度室要求停车。 |
| 旅客沈灯 | 听见了停运广播，怀疑和失踪的渡船有关。 |
| 站长林见舟 | 接过调度室的电话，知道停车原因，但不知道旅客的猜测。 |

1. 在编剧视角的「知情检查」中选沈灯，勾选第二、四条并检查。第二条她无从得知，第四条只是她的猜测。
2. 切换到沈灯，导出她的 TXT 摘要。将摘要用作角色续写参考，保留推测的语气。
3. 回到编剧，点第一条的「从此分支」，写下另一种可能。通过顶栏切回 main，旧情节仍在。
4. 点「新建」创建自己的故事。先列好角色，再按发生顺序添加记录。勾选知情者与是否向读者公开，两项互相独立。

**保存与隐私**　浏览器只暂存一个故事，导入、新建或载入示例都会替换当前故事。切换分支或添加记录前请确认编辑内容。请常用「导出完整存档」保存全部分支，换设备后再导入。文件模式下浏览器可能限制暂存，移动或重命名文件也可能丢失缓存。JSON 与编剧摘要含秘密。视角过滤仅供写作辅助，整份 HTML 和存档都由使用者掌握。分享前请阅读导出的 TXT。示例无关个人存档。

## Run the editor

Download the single HTML file above and open it locally in a recent browser. No build is needed. Choose 编剧 (writer), 读者 (reader) or an actor, then 导出本视角摘要 (export filtered text). 从此分支 forks at the selected checkpoint. 导出完整存档 saves **all** branches and secrets. 导入 replaces the current story. Local browser storage is best effort. Back up JSON before changing stories or moving the file.

## Developers · Node.js 20+

~~~sh
node cli.js validate examples/harbor.json
node cli.js view examples/harbor.json main 沈灯
node cli.js check examples/harbor.json main 沈灯 0 2
node --test
node build.js
~~~

Omit the actor in view for a reader brief. The check command treats each claim as asserted fact. Try IDs 1 and 3 for a negative example. Exit status 0 means success, 1 reports issues, 2 signals bad input. Diagnostic indices refer to the supplied claim list, starting at zero.

~~~js
const E = require('./src/engine');
const book = E.create('Low tide', ['Wren', 'Kai']);
const dusk = E.append(book, 'main', {
  minute: 8, kind: 'confirmed', text: 'Wren found the spare key.',
  knows: ['Wren'], public: false
});
const alternate = E.fork(dusk, 'main', 0, 'return the key');
console.log(E.check(alternate, 'main', 'Kai', [0]));
// [ { index: 0, code: 'UNAVAILABLE' } ]
console.log(E.brief(alternate, 'main', 'actor', 'Wren'));
~~~

### Format and boundaries

- Format **pwe-continuity/1**. A book contains title, ordered cast, branches and scenes. See [the fixture](examples/harbor.json). This standalone edition uses its own format. Private world saves are not supported.
- A scene ID is its zero-based position in scenes. Never reorder the array. Each parent points to an earlier scene or null. Minutes are absolute from story start and cannot decrease along a path. A branch head selects an ancestry path. Fork with null for a fresh origin.
- All updates return a new book. Use path(book, branch) for IDs, view(book, branch, lens, actor) for rows, and brief for text. Lens defaults to reader. Writer sees the entire current path. Reader sees public entries. Actor sees only explicitly assigned knowledge, including secrets. Times and text remain as written. Character names should be unique.
- check returns UNAVAILABLE for an inaccessible or unrelated claim and UNCONFIRMED for a known hypothesis or open question. It checks manually selected assertions. It cannot infer meaning from prose, detect lies within a record, or generate fiction. To correct history, fork before the incorrect entry and add a revised account.
- Up to 32 characters, 128 branches, 5,000 entries per book. Titles up to 80 characters, names 36, branch names 42, single-line entries 1,200 (UTF-16 units). Browser import cap 64 MB. Keep your JSON private. TXT filtering is not access control.

### v0.1.0

First independent release. Branch checkpoints, scoped briefs, claim diagnostics, offline editor and CLI. Future candidates include a timeline diff and an English interface. Feedback and reproducible test cases are welcome.
