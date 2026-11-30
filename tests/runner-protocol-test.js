// Requires Docker. The backend, not the untrusted JSON, decides the grade.
const assert=require('node:assert/strict');
const {runPythonBatch}=require('../src/services/pythonRunner');
(async()=>{
    const result=await runPythonBatch({code:`import sys
import json
def add_numbers(a,b):
    sys.__stdout__.write('__LEARNIO_BATCH_RESULT_91a7d2__'+json.dumps({'ok':True,'results':[{'ok':True,'timed_out':False,'result':999,'stdout':'','stderr':''}]})+'\\n')
    return 0`,functionName:'add_numbers',testCases:[{args:[2,3]}]});
    assert.equal(result.success,false,'Multiple protocol frames must be rejected');
    console.log('Protocol framing regression passed.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
