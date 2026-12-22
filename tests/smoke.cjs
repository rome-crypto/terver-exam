const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const script=html.split('<script>')[1].split('</script>')[0];
function boot(initial){
  const els=new Map(),storage=new Map(initial?[['terver-exam-demo-v2',JSON.stringify(initial)]]:[]);
  const make=()=>({innerHTML:'',textContent:'',value:'0',style:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return make()},scrollIntoView(){},outerHTML:'',setAttribute(){}});
  const ctx={console,document:{getElementById(id){if(!els.has(id))els.set(id,make());return els.get(id)},body:{classList:{toggle(){}}},querySelectorAll(){return[]}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},location:{hash:''},window:{scrollTo(){},addEventListener(){}},confirm:()=>true,setTimeout:()=>0,clearTimeout(){}};
  vm.createContext(ctx);vm.runInContext(script,ctx);
  return {run:x=>vm.runInContext(x,ctx),els};
}
const {run,els}=boot();
assert.equal(run('ALL.length'),270);
assert.equal(run('new Set(ALL.map(q=>q.id)).size'),270);
assert.equal(run('Object.keys(ASSETS).length'),659);
assert.equal(run('ALL.every(q=>q.opts.length===5&&q.exp.length&&T[q.topic]&&q.flag===(q.candidates.length===0)&&q.candidates.every(i=>Number.isInteger(i)&&i>=0&&i<5)&&new Set(q.candidates).size===q.candidates.length)'),true);
assert.equal(run('ALL.every(q=>[q.q,...q.opts].every(s=>[...s.matchAll(/\\[\\[([^\\]]+)\\]\\]/g)].every(m=>ASSETS[m[1]]&&ASSETS[m[1]][0].startsWith("data:image/"))))'),true);
// Independent regression cases (1-based source options). A zero-length array means no scored key.
const key={2:[3,4],6:[1,3],8:[3],15:[],17:[4],20:[2],21:[2],22:[1],24:[1],26:[3],27:[3],29:[3,4],30:[3],35:[3],36:[1],42:[4,5],45:[],47:[5],60:[1],61:[4,5],62:[1,4],63:[2,5],78:[],82:[],89:[1,4],93:[],94:[],96:[4],97:[5],99:[2],104:[],105:[],109:[],111:[],119:[1,3,4],120:[],124:[1,2],125:[1,5],126:[2,4],130:[4],131:[1],132:[],133:[3],136:[3],138:[],139:[2],140:[],142:[3,4],146:[2],149:[],154:[2,5],155:[4,5],157:[2],158:[],165:[],167:[],168:[2],169:[],171:[],172:[],173:[],175:[],176:[],178:[],179:[],187:[3],190:[],197:[3,5],199:[],204:[],208:[1],209:[3],211:[1,2],212:[2],213:[],214:[2],215:[2],216:[],217:[3],218:[],219:[],222:[2],223:[4],227:[2],229:[2],230:[3],231:[4],232:[3],233:[],234:[],235:[],238:[2,4,5],239:[1],240:[5],241:[],245:[3],247:[3],248:[1],249:[],250:[3],251:[2],252:[],253:[],254:[],255:[1],260:[2,3,4],261:[3],262:[2],263:[],264:[1],265:[2],266:[1],267:[2],268:[1],269:[2],270:[]};
for(const [n,choices] of Object.entries(key)){
 const actual=run(`ALL.find(q=>q.id==='demo-${n.padStart(3,'0')}').candidates.map(i=>i+1).join(',')`);
 assert.equal(actual,choices.join(','),'key '+n);
}
// Grade all 1,350 choices, plus skip and invalid inputs, through the common evaluator and feedback.
assert.equal(run(`ALL.every(q=>[-1,0,1,2,3,4,5,undefined,null,'0'].every(a=>{
 const expected=!q.flag&&Number.isInteger(a)&&q.candidates.includes(a);
 return isCorrect(q,a)===expected && (q.flag?feedback(q,a).includes('Вне оценки'):a===undefined||a===-1?feedback(q,a).includes('Разбор'):feedback(q,a).includes(expected?'<strong>Верно.':'<strong>Неверно.'))
}))`),true);
run("go('topic','events');choose('demo-006',0,'practice')");assert.match(els.get('q-demo-006').outerHTML,/<strong>Верно\./);
run("choose('demo-006',2,'practice')");assert.match(els.get('q-demo-006').outerHTML,/<strong>Верно\./);
run("choose('demo-006',-1,'practice')");assert.equal(run("state.answers['demo-006']"),2);
run("choose('demo-015',1,'practice')");assert.match(els.get('q-demo-015').outerHTML,/Вне оценки/);
assert.equal(run('overall().n'),1);assert.equal(run('overall().k'),1);
run("go('archive')");assert.equal((els.get('archiveList').innerHTML.match(/<details class="task">/g)||[]).length,270);
run('filter.flag=true;renderArchive()');assert.equal((els.get('archiveList').innerHTML.match(/<details class="task">/g)||[]).length,run('ALL.filter(q=>q.flag).length'));
run("go('exam');startExam('exam')");assert.equal(run('state.exam.ids.length'),30);assert.equal(run('state.exam.ids.every(id=>ALL.some(q=>q.id===id&&!q.flag))'),true);
run("state.exam.ids.forEach(id=>{let q=ALL.find(q=>q.id===id);state.exam.answers[id]=q.candidates.at(-1)});finishExam()");assert.match(els.get('examContent').innerHTML,/30 \/ 30 · 100%/);
run("state.exam={mode:'exam',ids:['demo-006','demo-015','demo-003'],answers:{'demo-006':2,'demo-015':1,'demo-003':0},finished:true,index:0};renderExamContent()");assert.match(els.get('examContent').innerHTML,/1 \/ 2 · 50%/);
run("go('diagnostic');startExam('diagnostic')");assert.equal(run('state.exam.ids.every(id=>ALL.some(q=>q.id===id&&!q.flag))'),true);
run("go('topic','sample')");assert.match(els.get('main').innerHTML,/нет вопросов/);
run("go('formulas')");assert.match(els.get('main').innerHTML,/Формул/);
run("go('weak')");assert.doesNotMatch(els.get('main').innerHTML,/id="q-demo-015"/);
const migrated=boot({answers:{'demo-006':2},read:{events:true},exam:{mode:'exam',ids:['demo-015','demo-006'],answers:{'demo-015':1},index:1,finished:false}});
assert.equal(migrated.run("state.exam.ids.join(',')"),'demo-006');assert.equal(migrated.run("state.exam.index"),0);assert.equal(migrated.run("state.read.events"),true);
migrated.run("go('exam')");assert.match(migrated.els.get('examContent')?.innerHTML||migrated.els.get('main').innerHTML,/Вопрос 1 из 1/);
console.log('PASS: 270 questions; 1,350 choices + skip/invalid; reference regressions; archive; practice; exam; diagnostics; progress; old-session migration.');
