const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=p=>fs.readFileSync(require('node:path').resolve(__dirname,'..',p),'utf8')
const db='main/analytics/', b='assets/'
const test=require('node:test')
function run(host,page,query){
 const diary=host==='dressbull.ru',origin='https://'+host
 const location=new URL(origin+'/'+(page==='index.html'?'':page)+query)
 const vals={},buttons={},children=[],events={},scripts=[],navigator={onLine:true}
 function el(tag){return {tag,hidden:false,setAttribute(){},addEventListener(k,f){this[k]=f},querySelector(k){return buttons[k]??=el(k)},focus(){},remove(){this.removed=true}}}
 const parent={MessageChannel:true,addEventListener(k,f){events[k]=f}}
 const frame={parent,addEventListener(k,f){this[k]=f},removeEventListener(){}}
 const head={append(s){scripts.push(s.src)}}
 const document={head,referrer:'',readyState:'complete',body:{append(x){children.push(x)}},documentElement:{classList:{add(){}}},querySelector:()=>el('settings'),addEventListener(){},createElement(tag){const n=el(tag);if(tag==='iframe')n.contentWindow={postMessage(data,target,ports){assert.equal(target,origin);frame.message({data,ports,source:parent,origin})}};return n}}
 const localStorage={getItem:k=>vals[k]??null,setItem:(k,v)=>vals[k]=v,removeItem:k=>delete vals[k]}
 class MessageChannel {constructor(){const buffer=[];this.port1={postMessage:d=>this.port2.handler ? this.port2.handler({data:d}) : buffer.push(d),close(){}};this.port2={set onmessage(f){this.handler=f;buffer.forEach(data=>f({data}))}}}}
 for(const window of [parent,frame])if(diary)vm.runInNewContext(read(db+'metrika-config.js'),{window})
 vm.runInNewContext(read(diary?db+'metrika-frame.js':b+'statistics-frame.js'),{window:frame,location:{origin},navigator,document})
 vm.runInNewContext(read(diary?db+'metrika.js':b+'site-statistics.js'),{window:parent,location,navigator,document,URL,URLSearchParams,localStorage,MessageChannel})
 const panel=children[0]
 assert.equal(panel.hidden,false);assert.equal(children.length,1)
 const click=k=>{const btn=buttons['[data-'+k+']'];(btn.onclick||btn.click)()}
 click('decline');assert.equal(children.length,1);assert.equal(scripts.length,0)
 click('allow');assert.equal(children.length,2);children[1].onload()
 parent.innerHeight=400
 document.documentElement.scrollHeight=2000
 parent.scrollY=650
 events.scroll();events.scroll()
 parent.scrollY=1490
 events.scroll();events.scroll()
 events['breedbook-pregnancy-calculated']({detail:'PRIVATE'})
 events['breedbook-pregnancy-calculated']({})
 const calls=Array.from(frame.ym.a,x=>Array.from(x))
 assert.equal(scripts.length,1);assert.equal(calls[0][0],diary?114479972:114488135)
 assert.doesNotMatch(JSON.stringify(calls),/PRIVATE|SECRET|TEST123/)
 click('decline');assert.ok(children[1].removed)
 const goals=calls.filter(a=>a[1]==='reachGoal').map(a=>a[2])
 assert.deepEqual(goals,page==='pro.html'?['site_pro_view','site_scroll_50','site_scroll_90']:['site_features','site_scroll_50','site_scroll_90','site_pregnancy_calc'])
 assert.equal(calls.filter(a=>a[1]==='hit').length,1)
 const hit=calls.find(a=>a[1]==='hit')
 return hit[2]
}

const host='breedbook.ru',page='cats.html'
const tags=['breedbook_search_717701607', 'breedbook_rsya_717710136', 'breedbook_rsya_717710155']
const suffix='&yclid=TEST123&token=PRIVATE#functions'
for(const name of tags) test('allow campaign '+name,()=>{
 const clean='?utm_source=yandex&utm_medium=cpc&utm_campaign='+name
 assert.equal(run(host,page,clean+suffix),'https://'+host+'/'+page+clean)
})
for(const query of ['?utm_source=yandex&utm_medium=cpc&utm_campaign=PRIVATE',
 '?utm_source=yandex&utm_medium=cpc&utm_campaign='+tags[0]+'&utm_campaign=PRIVATE',
 '?utm_source=yandex&utm_campaign='+tags[0], '?utm_source=vk&utm_medium=cpc&utm_campaign='+tags[0]])
 test('omit unknown or ambiguous tags '+query,()=>assert.equal(run(host,page,query+suffix),'https://'+host+'/'+page))
