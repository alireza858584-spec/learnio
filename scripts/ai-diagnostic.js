require('dotenv').config();
const {getProvider,classifyProviderError}=require('../src/services/aiProvider');
async function main(){
    let provider;
    try { provider=getProvider(); } catch(error){
        console.error('AI_CONFIG_INVALID');process.exitCode=1;return;
    }
    console.log('Provider:',provider.name);
    console.log('Model:',provider.model);
    try {
        const result=await provider.complete([{role:'user',content:'In one short sentence, explain what a Python variable is.'}]);
        if(typeof result.choices?.[0]?.message?.content!=='string'||!result.choices[0].message.content.trim()){
            console.error('AI_EMPTY_RESPONSE');process.exitCode=1;return;
        }
        console.log('AI_PROVIDER_TEST_PASSED');
    } catch(error){
        const failure=classifyProviderError(error);
        console.error(failure.code,'HTTP',Number(error.status)||'none');
        process.exitCode=1;
    }
}
main().catch(()=>{console.error('AI_DIAGNOSTIC_FAILED');process.exitCode=1;});
