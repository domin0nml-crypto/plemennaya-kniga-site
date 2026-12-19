const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const origin = 'https://breedbook.ru';
const paths = [...read('sitemap.xml').matchAll(/<loc>https:\/\/breedbook\.ru\/([^<]*)<\/loc>/g)].map(m=>'/'+m[1]);
const pages = ['kalkulyator-beremennosti-koshki','kalkulyator-beremennosti-sobaki','kalendar-techek','kalkulyator-okrasov-koshek','grafik-vakcinacii','kalendar-vyazok'].map(x=>x+'.html');
test('Каждая новая посадочная имеет один H1, canonical, sitemap и вход с главной',()=>{
  const home=read('index.html');
  for(const p of pages){
    const html=read(p);
    assert.ok(paths.includes('/'+p));
    assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1,p);
    assert.ok(html.includes('rel="canonical" href="'+origin+'/'+p+'"'),p);
    assert.ok(home.includes('href="'+p+'"'),p);
    assert.doesNotMatch(html,/<meta[^>]*noindex|<iframe|name="(password|token)"/i);
    assert.equal((html.match(/src="pregnancy-calculator.js"/g)||[]).length,p.includes('beremennosti')?1:0);
  }
  assert.equal(new Set(paths).size,paths.length);
});
test('Разрешение Метрики охватывает все индексируемые адреса, без произвольных путей',()=>{
  for(const page of [...paths,'/unknown-test.html','/cats.html?private=SECRET']){
    let handle, scripts=[];
    const parent={},window={parent,addEventListener(_,cb){handle=cb},removeEventListener(){}};
    const port={close(){},postMessage(){}};
    const document={head:{append:s=>scripts.push(s)},createElement:()=>({})};
    vm.runInNewContext(read('assets/statistics-frame.js'),{window,document,location:new URL(origin),navigator:{onLine:true}});
    handle({origin,source:parent,ports:[port],data:{type:'breedbook-site-visit',page,source:'untrusted/SECRET'}});
    assert.equal(scripts.length,paths.includes(page)?1:0,page);
    if(paths.includes(page)){
      assert.doesNotMatch(JSON.stringify(window.ym.a),/SECRET/);
      assert.ok(window.ym.a.some(call=>call[1]==='hit' && call[2]===origin+page));
    }
  }
});
