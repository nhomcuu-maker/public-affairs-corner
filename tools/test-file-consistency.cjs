'use strict';
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
// Skip third-party environments and generated build folders, which may
// legitimately contain package names such as `step3p7`.
const ignores=new Set([
  'node_modules','dist','.git','build','coverage','.next','.turbo',
  '__pycache__','.pytest_cache','.mypy_cache','.ruff_cache','.cache',
  '.tox','.nox','.idea','.vscode',
]);
const virtualEnvName = name => /^(?:\.venv|venv|env)(?:[-_.].*)?$/i.test(name);
let inspected=0,refs=0;
function scan(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  if(ent.isSymbolicLink())continue; // avoid scanning paths outside this project
  if(ent.isDirectory() && (ignores.has(ent.name) || virtualEnvName(ent.name)))continue;
  const p=path.join(dir,ent.name),rel=path.relative(root,p).split(path.sep).join('/');
  assert(!/(?:buoc\d+|bước\s*\d+|step\d+)/i.test(ent.name),'Outdated file name: '+rel);
  if(ent.isDirectory())scan(p);else inspected++;
}}
scan(root);
for(const file of fs.readdirSync(path.join(root,'public')).filter(x=>x.endsWith('.html'))){
  const markup=fs.readFileSync(path.join(root,'public',file),'utf8');
  assert(!/alert\(['"](?:Tính năng|Xem:|Gửi phản ánh|Tra cứu kết quả|Báo cáo sự cố)/i.test(markup),'Placeholder alert() menu found on '+file);
  if(file==='bieu-mau-bao-cao.html'){
    assert(!/Gửi báo cáo thành công/i.test(markup),'Fake success alert must not exist without backend fetch on '+file);
  }
  assert(!/fetch\(\s*['"]\/(?!api\/)/i.test(markup),'Use relative ./ path instead of root-relative / in fetch() on '+file);
  for(const m of markup.matchAll(/(?:src|href)=["']\/(css|js)\/([^"'?\s]+)["']/gi)){
   assert(fs.existsSync(path.join(root,'public',m[1],m[2])),'Broken asset on '+file+': '+m[0]);refs++;
  }
}
for(const jsFile of fs.readdirSync(path.join(root,'public','js')).filter(x=>x.endsWith('.js'))){
  const code=fs.readFileSync(path.join(root,'public','js',jsFile),'utf8');
  assert(!/fetch\(\s*['"]\/(?!api\/)/i.test(code),'Use relative ./ path instead of root-relative / in fetch() in public/js/'+jsFile);
}
// A user's local .env is expected after setup; verify only the public tree excludes it.
assert(!fs.existsSync(path.join(root,'public','.env')),'Never publicly expose .env');
console.log('PASS: '+inspected+' source/data files have functional names; '+refs+' frontend assets resolve; no secrets under public/');
