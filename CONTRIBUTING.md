# Contributing · 参与开发

Use fictional examples only. Include the expected and actual results and a minimal reproduction. Avoid posting personal notes, private exports, credentials or screenshots of real stories.

Run with Node 20+ from the repository root.

~~~sh
node --test
node build.js
node browser-check.js
~~~

The last check uses Google Chrome on PATH or the executable specified by CHROME. It opens a temporary local fixture in a fresh profile. Test the generated PuppyWorld.html after any UI change and include the rebuilt file with your patch. Keep runtime code dependency-free and add a regression test for changes to visibility, timeline or branch rules.

请用虚构数据复现问题，并描述预期与实际结果。修改源文件后重新生成单文件版，提交前检查角色视角与读者视角的差异。不要上传私人存档。贡献代码按仓库 MIT 许可提供。
