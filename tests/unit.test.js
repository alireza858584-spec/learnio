const test = require('node:test');
const assert = require('node:assert/strict');

const { runPythonBatch } = require('../src/services/pythonRunner');

const validBase = {
    code: 'def add_numbers(a, b):\n    return a + b',
    functionName: 'add_numbers',
    testCases: [{ args: [2, 3] }],
    timeLimitMs: 3000,
    memoryLimitMb: 128
};

test('rejects empty Python source', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, code: '' }),
        /Invalid Python source code/
    );
});

test('rejects source code above the size limit', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, code: 'x'.repeat(20001) }),
        /Invalid Python source code/
    );
});

test('rejects invalid function names', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, functionName: 'not-valid!' }),
        /Invalid Python function name/
    );
});

test('rejects an empty test-case collection', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, testCases: [] }),
        /Invalid test case collection/
    );
});

test('rejects more than 25 test cases', async () => {
    await assert.rejects(
        runPythonBatch({
            ...validBase,
            testCases: Array.from({ length: 26 }, () => ({ args: [1] }))
        }),
        /Invalid test case collection/
    );
});

test('rejects malformed test arguments', async () => {
    await assert.rejects(
        runPythonBatch({
            ...validBase,
            testCases: [{ args: 'not-an-array' }]
        }),
        /Invalid test arguments/
    );
});

test('rejects non-JSON test arguments', async () => {
    await assert.rejects(
        runPythonBatch({
            ...validBase,
            testCases: [{ args: [1n] }]
        }),
        /Test arguments must be valid JSON values/
    );
});

test('rejects execution time limits outside the allowed range', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, timeLimitMs: 50 }),
        /Invalid execution time limit/
    );
});

test('rejects memory limits outside the allowed range', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, memoryLimitMb: 16 }),
        /Invalid memory limit/
    );
});

const {parseSandboxResult}=require('../src/services/pythonRunner');
const marker='__LEARNIO_BATCH_RESULT_91a7d2__';
const frame=marker+JSON.stringify({ok:true,results:[{ok:true,timed_out:false,result:3,stdout:'',stderr:''}]});
test('accepts exactly one schema-checked candidate result',()=>assert.equal(parseSandboxResult(frame).result,3));
test('rejects multiple or prefixed sandbox markers',()=>{assert.throws(()=>parseSandboxResult(frame+'\n'+frame));assert.throws(()=>parseSandboxResult('noise\n'+frame));});
test('rejects invalid result types and absent candidates',()=>{assert.throws(()=>parseSandboxResult(marker+'{"ok":true,"results":[{"ok":true}]}'));});
test('rejects oversized JSON arguments',async()=>assert.rejects(runPythonBatch({...validBase,testCases:[{args:['x'.repeat(17000)]}]}),/valid JSON/));


test('JavaScript and SQL runners grade answers and stop unsafe queries', async () => {
    const { runJavaScriptBatch, runSqlBatch } = require('../src/services/codeRunner');
    const js = await runJavaScriptBatch({
        code: 'function typeName(value) { return typeof value; }',
        functionName: 'typeName',
        testCases: [{ args: [5] }, { args: ['x'] }, { args: [true] }],
        timeLimitMs: 2000
    });
    assert.deepEqual(js.results.map(item => item.result), ['number', 'string', 'boolean']);
    const jsWrong = await runJavaScriptBatch({ code: 'function f() { return 1; }', functionName: 'f', testCases: [{ args: [] }], timeLimitMs: 2000 });
    assert.equal(jsWrong.results[0].success, true);assert.equal(jsWrong.results[0].result, 1);
    const jsError = await runJavaScriptBatch({ code: 'function f() { throw new Error("boom"); }', functionName: 'f', testCases: [{ args: [] }], timeLimitMs: 2000 });
    assert.equal(jsError.results[0].success, false);assert.match(jsError.results[0].stderr, /boom/);
    const jsTimeout = await runJavaScriptBatch({ code: 'function f() { while (true) {} }', functionName: 'f', testCases: [{ args: [] }], timeLimitMs: 200 });
    assert.equal(jsTimeout.results[0].timedOut, true);
    const setup = [['CREATE TABLE students (name TEXT, score INTEGER)', "INSERT INTO students VALUES ('Ada', 88), ('Sara', 95)"]];
    const sql = await runSqlBatch({ code: 'SELECT name, score FROM students WHERE score >= 80 ORDER BY score DESC;', testCases: [{ args: setup }], timeLimitMs: 2000 });
    assert.deepEqual(sql.results[0].result, [['Sara', 95], ['Ada', 88]]);
    await assert.rejects(runSqlBatch({ code: 'DELETE FROM students;', testCases: [{ args: setup }], timeLimitMs: 2000 }), /read-only SELECT/);
    const sqlWrong = await runSqlBatch({ code: 'SELECT name FROM students;', testCases: [{ args: setup }], timeLimitMs: 2000 });
    assert.deepEqual(sqlWrong.results[0].result.length, 2);
});

test('AI errors are classified without exposing provider messages',()=>{
    const {classifyProviderError}=require('../src/services/aiProvider');
    const cases=[[401,503,'AI_ACCESS_DENIED'],[403,503,'AI_ACCESS_DENIED'],[404,503,'AI_MODEL_UNAVAILABLE'],[400,502,'AI_REQUEST_REJECTED'],[429,429,'AI_PROVIDER_LIMIT'],[500,502,'AI_PROVIDER_FAILURE']];
    for(const [upstream,status,code] of cases){
        const r=classifyProviderError({status:upstream,message:'private provider text'});
        assert.equal(r.status,status);assert.equal(r.code,code);assert.equal(r.message.includes('private provider text'),false);
    }
    assert.equal(classifyProviderError({name:'TimeoutError'}).code,'AI_TIMEOUT');
});

test('classroom and submissions panels toggle without creating duplicate nodes',async()=>{
    const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
    class Element {
        constructor(tag){this.tag=tag;this.children=[];this.style={};this.textContent='';this.hidden=false;this.disabled=false;this.attributes={};}
        append(...children){for(const child of children){if(child.tag==='#fragment')this.append(...child.children);else this.children.push(child);}}
        replaceChildren(...children){this.children=[];this.append(...children);}
        setAttribute(name,value){this.attributes[name]=value;}
        addEventListener(name,fn){if(name==='click')this.click=fn;}
    }
    const root=new Element('div'),calls=[];
    const data={'/classrooms':{classrooms:[{id:'c1',title:'Class A',studentCount:0,assignmentCount:1,join_code:'test'}]},'/author/courses':{courses:[]},'/classrooms/c1':{students:[],assignments:[{id:'a1',title:'Assignment A',due_at:'2027-01-01'}]},'/classrooms/c1/assignments/a1/submissions':{submissions:[]}};
    const ctx=vm.createContext({document:{createElement:tag=>new Element(tag),createDocumentFragment:()=>new Element('#fragment'),getElementById:()=>root},currentUser:{id:'teacher'},apiRequest:async url=>{const key=url.replace('/api/platform','');calls.push(key);if(!Object.hasOwn(data,key))throw new Error('Unexpected path');return data[key];},notify:msg=>{throw Error(msg);}});
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/platform.js'),'utf8'),ctx);
    await vm.runInContext('platform.view("instructor")',ctx);
    const find=(node,text)=>[...(node.textContent===text?[node]:[]),...node.children.flatMap(c=>find(c,text))];
    const manage=find(root,'Manage classroom')[0];assert.ok(manage);
    await manage.click();assert.equal(find(root,'Classroom details').length,1);assert.equal(manage.attributes['aria-expanded'],'true');
    await manage.click();assert.equal(manage.attributes['aria-expanded'],'false');await manage.click();
    assert.equal(find(root,'Classroom details').length,1);assert.equal(calls.filter(x=>x==='/classrooms/c1').length,1);
    const review=find(root,'Review submissions')[0];await review.click();await review.click();await review.click();
    assert.equal(find(root,'Submissions').length,1);assert.equal(calls.filter(x=>x.endsWith('/submissions')).length,1);
});


test('Ollama provider preserves chat messages and maps response and token usage without a key', async(t)=>{
    const {getProvider,classifyProviderError}=require('../src/services/aiProvider');
    const envKeys=['AI_PROVIDER','OLLAMA_MODEL','OLLAMA_TIMEOUT_MS','OLLAMA_MAX_TOKENS'];
    const original=Object.fromEntries(envKeys.map(k=>[k,process.env[k]]));
    t.after(()=>{for(const k of envKeys){if(original[k]===undefined)delete process.env[k];else process.env[k]=original[k];}});
    delete process.env.AI_PROVIDER;delete process.env.OLLAMA_MAX_TOKENS;process.env.OLLAMA_MODEL='qwen2.5:7b';process.env.OLLAMA_TIMEOUT_MS='1000';
    const messages=[{role:'system',content:'Teach programming.'},{role:'user',content:'What is a variable?'},{role:'assistant',content:'A named reference.'},{role:'user',content:'Example?'}];
    const mock=t.mock.method(globalThis,'fetch',async(url,opts)=>{
        assert.equal(url,'http://127.0.0.1:11434/api/chat');assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,undefined);
        assert.deepEqual(JSON.parse(opts.body),{model:'qwen2.5:7b',messages,stream:false,keep_alive:'15m',options:{num_predict:400}});
        return new Response(JSON.stringify({done:true,message:{content:'x = 1'},prompt_eval_count:12,eval_count:4}));
    });
    const provider=getProvider();assert.equal(provider.name,'ollama');assert.equal(provider.model,'qwen2.5:7b');
    assert.deepEqual(await provider.complete(messages),{choices:[{message:{content:'x = 1'}}],usage:{prompt_tokens:12,completion_tokens:4}});
    mock.mock.mockImplementation(async()=>new Response('{}',{status:404}));
    await assert.rejects(provider.complete(messages),e=>classifyProviderError(e).code==='AI_MODEL_UNAVAILABLE');
    mock.mock.mockImplementation(async()=>{throw new TypeError('fetch failed');});
    await assert.rejects(provider.complete(messages),e=>classifyProviderError(e).code==='AI_CONNECTION_FAILED');
    mock.mock.mockImplementation(async()=>{throw new DOMException('timed out','TimeoutError');});
    await assert.rejects(provider.complete(messages),e=>classifyProviderError(e).code==='AI_TIMEOUT');
    mock.mock.mockImplementation(async()=>new Response(JSON.stringify({done:true,message:{content:''}})));
    await assert.rejects(provider.complete(messages),/Invalid Ollama response/);
    process.env.OLLAMA_TIMEOUT_MS='0';assert.throws(()=>getProvider(),/Invalid Ollama timeout/);
});


test('Ollama is the only engine, regardless of legacy provider settings', t=>{
    const {getProvider}=require('../src/services/aiProvider');
    const keys=['AI_PROVIDER','OLLAMA_MODEL','OLLAMA_TIMEOUT_MS'];
    const old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
    t.after(()=>{for(const k of keys){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}});
    for(const k of keys)delete process.env[k];
    assert.equal(getProvider().name,'ollama');
    assert.equal(getProvider().model,'qwen2.5:latest');
    process.env.AI_PROVIDER='retired-provider';
    assert.equal(getProvider().name,'ollama');
});


// Execute the real inline chat functions with an isolated DOM and fetch stub.
function aiChatFixture(overrides = {}) {
    const vm = require('node:vm');
    const fs = require('node:fs');
    const path = require('node:path');
    const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
    const start = html.indexOf('function buildAiChatPayload(');
    const end = html.indexOf('// Save each learner', start);
    assert.ok(start >= 0 && end > start);
    const editor = { value: 'def add_numbers(a, b):\n    return a - b', dataset: {loadedExerciseId:'exercise-add-numbers'} };
    const input = {value:'Review my current exercise code.', focus(){}};
    const messages = {children:[], appendChild(x){this.children.push(x);}};
    const button = {disabled:false,textContent:'Send'};
    const checkbox = {checked:true};
    const calls=[], notices=[];
    const ctx = vm.createContext({
        currentUser:{id:'student'}, exerciseDetails:{id:'exercise-add-numbers'},
        exerciseOwnerUserId:'student', activeExerciseId:'exercise-add-numbers', exerciseLoadPromise:null,
        activeCourse:null, activeLessonIndex:-1, aiHistoryLoadedFor:'student',
        loadAIHistory:async()=>{}, notify:msg=>notices.push(msg),
        document:{getElementById:id=>({code:editor,question:input,messages,includeCurrentCode:checkbox}[id]),querySelector:()=>button,createElement:()=>({style:{}})},
        fetch:async(url,opts)=>{calls.push({url,body:JSON.parse(opts.body)});return {ok:true,json:async()=>({answer:'Use addition.'})};},
        ...overrides
    });
    vm.runInContext(html.slice(start,end),ctx);
    return {ctx,editor,input,messages,checkbox,calls,notices,ask:()=>vm.runInContext('askAI()',ctx)};
}

test('AI chat attaches actual Practice Lab code without a selected course or lesson',async()=>{
    const f=aiChatFixture(); await f.ask();
    assert.deepEqual(f.calls,[{url:'/api/ai/chat',body:{message:'Review my current exercise code.',context:{exerciseId:'exercise-add-numbers'},code:f.editor.value}}]);
    assert.ok(f.messages.children.some(x=>x.textContent==='Exercise code attached: exercise-add-numbers'));
});

test('AI chat uses the loaded exercise rather than stale lesson context',async()=>{
    const f=aiChatFixture({activeCourse:{id:'other-course',isEnrolled:true,lessons:[{id:'other-lesson',exercises:[]}]},activeLessonIndex:0});await f.ask();
    assert.deepEqual(f.calls[0].body.context,{exerciseId:'exercise-add-numbers'});
    assert.equal(f.calls[0].body.code,f.editor.value);
});

test('AI chat never attaches editor code without explicit consent',async()=>{
    const f=aiChatFixture();f.checkbox.checked=false;await f.ask();
    assert.deepEqual(f.calls[0].body,{message:'Review my current exercise code.',context:{}});
});

test('AI chat blocks missing, stale, loading, empty or oversized exercise code',async()=>{
    const cases=[{exerciseDetails:null},{exerciseOwnerUserId:'other'},{activeExerciseId:'other'},{exerciseLoadPromise:Promise.resolve()}];
    const fixtures=cases.map(x=>aiChatFixture(x));
    const stale=aiChatFixture();stale.editor.dataset.loadedExerciseId='other';fixtures.push(stale);
    const empty=aiChatFixture();empty.editor.value='   ';fixtures.push(empty);
    const oversized=aiChatFixture();oversized.editor.value='x'.repeat(12001);fixtures.push(oversized);
    for(const f of fixtures){await f.ask();assert.equal(f.calls.length,0);assert.equal(f.notices.length,1);assert.equal(f.input.value,'Review my current exercise code.');}
});


test('streaks retain historical seven-day milestone after current streak ends',()=>{
    const {streaks}=require('../src/services/learningAchievements');
    const days=Array.from({length:7},(_,i)=>`2026-11-0${i+1}`);
    assert.deepEqual(streaks([...days,days[0]],new Date('2026-11-08T10:00:00Z')),{streak:7,longestStreak:7});
    assert.deepEqual(streaks(days,new Date('2026-11-10T10:00:00Z')),{streak:0,longestStreak:7});
});
test('membership limits use validated configuration',()=>{
    const {dailyLimits}=require('../src/services/membership');
    assert.deepEqual(dailyLimits({}),{free:0,premium:100});
    assert.deepEqual(dailyLimits({AI_FREE_DAILY_LIMIT:'10',AI_PREMIUM_DAILY_LIMIT:'30'}),{free:0,premium:30});
    assert.deepEqual(dailyLimits({AI_FREE_DAILY_LIMIT:'999'}),{free:0,premium:100});
    assert.throws(()=>dailyLimits({AI_PREMIUM_DAILY_LIMIT:'0'}),/invalid/);
    assert.throws(()=>dailyLimits({AI_PREMIUM_DAILY_LIMIT:'bad'}),/invalid/);
});


test('dashboard refresh is not attempted while submission is still marked busy',()=>{
    const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public/index.html'),'utf8');
    const body=html.slice(html.indexOf('async function runCode('),html.indexOf('function resetCode('));
    const refresh=body.indexOf('void loadDashboard()');
    assert.ok(refresh>0);assert.ok(body.lastIndexOf('submissionInProgress = false;',refresh)>0);
    assert.equal((body.match(/loadDashboard\(/g)||[]).length,1);
});

test('AI Tutor membership UI disables Free and enables active Premium with quota',async()=>{
    const vm=require('node:vm');const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public/index.html'),'utf8');
    const start=html.indexOf('let aiMembershipRequest=0;'),end=html.indexOf('async function loadAIHistory()',start);
    assert.ok(start>=0&&end>start);
    const status={},input={},button={textContent:'Send'},checkbox={};
    let membership={plan:'free',aiEnabled:false,remaining:0};
    const ctx=vm.createContext({currentUser:{id:'student'},document:{getElementById:id=>({aiMembershipStatus:status,question:input,includeCurrentCode:checkbox}[id]),querySelector:()=>button},apiRequest:async()=>membership});
    vm.runInContext(html.slice(start,end),ctx);
    await vm.runInContext('refreshAiMembership()',ctx);
    assert.equal(input.disabled,true);assert.equal(button.disabled,true);assert.equal(checkbox.disabled,true);assert.match(status.textContent,/Premium feature/);
    membership={plan:'premium',aiEnabled:true,remaining:100};await vm.runInContext('refreshAiMembership()',ctx);
    assert.equal(input.disabled,false);assert.equal(button.disabled,false);assert.equal(checkbox.disabled,false);
    membership.remaining=0;await vm.runInContext('refreshAiMembership()',ctx);assert.equal(button.disabled,true);assert.match(status.textContent,/limit reached/);
});

test('lesson reader preserves indentation and blank lines inside fenced code and renders text safely',()=>{
    const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
    const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
    const source=html.slice(html.indexOf('function renderLessonContent('),html.indexOf('function movePracticeLab('));
    class Node {constructor(tag){this.tag=tag;this.children=[];this.textContent='';}appendChild(child){this.children.push(child);return child;}replaceChildren(){this.children=[];}}
    const root=new Node('root'),ctx=vm.createContext({document:{createElement:tag=>new Node(tag)},root});
    vm.runInContext(source,ctx);
    ctx.content='LEARNING OBJECTIVES\n\n- One\n\n```python\ndef greet(name):\n    # <script>\n\n    return name\n```\n\nEXPECTED OUTPUT\n\n```text\nHELLO\n```\n\nPRACTICE\n\nTry it.';
    vm.runInContext('renderLessonContent(content,root)',ctx);
    const blocks=root.children.filter(x=>x.tag==='pre');assert.equal(blocks.length,2);
    assert.equal(blocks[0].children[0].textContent,'def greet(name):\n    # <script>\n\n    return name');
    assert.equal(blocks[1].children[0].textContent,'HELLO');
    assert.ok(root.children.some(x=>x.className==='lesson-practice'));
});

test('instructor review prompt excludes student identifiers and private grading cases',()=>{
    const {buildReviewMessages}=require('../src/services/instructorAiReview');
    const example={title:'Sum',description:'Return a sum.',function_name:'sum_values',language:'python',score:75,status:'failed',source_code:'def sum_values(a,b):\n    return a',email:'private@example.test',student_id:'private-id',hiddenCases:[1,2]};
    const [system,user]=buildReviewMessages(example),context=JSON.parse(user.content);
    assert.equal(context.automatedScore,75);assert.equal(context.studentCode,example.source_code);
    assert.equal(context.email,undefined);assert.equal(context.student_id,undefined);assert.equal(context.hiddenCases,undefined);
    assert.match(system.content,/not a grade/);assert.match(system.content,/untrusted data/);
    assert.throws(()=>buildReviewMessages({...example,source_code:'x'.repeat(6001)}),e=>e.status===413);
});

test('instructor review UI disables Free and copies a draft without automatically sending feedback',async()=>{
    const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
    class Element {
        constructor(tag){this.tag=tag;this.children=[];this.style={};this.textContent='';this.value='';this.hidden=false;this.disabled=false;this.isConnected=true;this.attributes={};}
        append(...children){for(const child of children){if(child.tag==='#fragment')this.append(...child.children);else this.children.push(child);}}
        replaceChildren(...children){this.children=[];this.append(...children);}
        setAttribute(name,value){this.attributes[name]=value;}
        addEventListener(name,fn){if(name==='click')this.click=fn;}
        focus(){}
    }
    const root=new Element('div'),calls=[];let premium=false;
    const assignment='/classrooms/c1/assignments/a1';
    const data={'/classrooms':{classrooms:[{id:'c1',title:'Class A',studentCount:1,assignmentCount:1,join_code:'test'}]},'/author/courses':{courses:[]},'/classrooms/c1':{students:[],assignments:[{id:'a1',title:'Assignment A',due_at:'2027-01-01'}]},[assignment+'/submissions']:{submissions:[{id:'s1',name:'Student',student_id:'u1',status:'passed',score:100,source_code:'return 1'}]}};
    const ctx=vm.createContext({document:{createElement:tag=>new Element(tag),createDocumentFragment:()=>new Element('#fragment'),getElementById:()=>root},currentUser:{id:'teacher'},window:{confirm:()=>true},apiRequest:async (url,options)=>{const key=url.replace('/api/platform','');calls.push({key,options});if(key==='/membership')return {aiEnabled:premium,remaining:premium?100:0};if(key.endsWith('/ai-review'))return {advice:'Analysis\nSTUDENT FEEDBACK:\nNice work!',feedbackDraft:'Nice work!',model:'test',remaining:99};if(key.endsWith('/feedback'))return {ok:true};if(!Object.hasOwn(data,key))throw new Error('Unexpected path '+key);return data[key];},notify:()=>{}});
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/platform.js'),'utf8'),ctx);
    const find=(node,text)=>[...(node.textContent===text?[node]:[]),...node.children.flatMap(c=>find(c,text))];
    async function open(){await vm.runInContext('platform.view("instructor")',ctx);await find(root,'Manage classroom')[0].click();await find(root,'Review submissions')[0].click();}
    await open();assert.equal(find(root,'Generate AI review')[0].disabled,true);
    premium=true;await open();const generate=find(root,'Generate AI review')[0];assert.equal(generate.disabled,false);await generate.click();
    const use=find(root,'Use as editable feedback')[0];assert.equal(use.hidden,false);await use.click();const feedback=find(root,'Feedback')[0].children[0];assert.equal(feedback.value,'Nice work!');
    assert.equal(calls.filter(c=>c.key.endsWith('/feedback')).length,0);
    await find(root,'Send feedback')[0].click();assert.equal(calls.filter(c=>c.key.endsWith('/feedback')).length,1);
});
