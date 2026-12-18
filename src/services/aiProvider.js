function classifyProviderError(error) {
    const status=Number(error?.status);
    if(status===401||status===403) return {status:503,code:'AI_ACCESS_DENIED',message:'The local Ollama service denied access. Ask an administrator to check the service.'};
    if(status===404) return {status:503,code:'AI_MODEL_UNAVAILABLE',message:'The configured AI model is unavailable. Ask an administrator to check the model.'};
    if(status===400||status===413||status===422) return {status:502,code:'AI_REQUEST_REJECTED',message:'The AI provider rejected the request. Ask an administrator to check the model and request configuration.'};
    if(status===429) return {status:429,code:'AI_PROVIDER_LIMIT',message:'The AI provider rate limit was reached. Try again later.'};
    if(error?.name==='TimeoutError') return {status:504,code:'AI_TIMEOUT',message:'The AI service timed out. Please try again.'};
    if(error?.name==='APIConnectionError') return {status:502,code:'AI_CONNECTION_FAILED',message:'Could not connect to the AI provider. Check that Ollama is running locally.'};
    return {status:502,code:'AI_PROVIDER_FAILURE',message:'The AI assistant is temporarily unavailable. Please try again.'};
}
function getProvider(){
    const model=process.env.OLLAMA_MODEL?.trim()||'qwen2.5:latest';
    const timeout=Number(process.env.OLLAMA_TIMEOUT_MS||180000);
    if(!Number.isSafeInteger(timeout)||timeout<1000||timeout>600000) {
        throw Object.assign(new Error('Invalid Ollama timeout configuration.'),{status:503});
    }
    const maxTokens=Number(process.env.OLLAMA_MAX_TOKENS||400);
    if(!Number.isSafeInteger(maxTokens)||maxTokens<64||maxTokens>2000)throw Object.assign(new Error('Invalid Ollama output limit configuration.'),{status:503});
    return {name:'ollama',model,complete:async (messages,options={})=>{
        const signal=AbortSignal.timeout(timeout);
        try {
            const response=await fetch('http://127.0.0.1:11434/api/chat',{
                method:'POST',headers:{'Content-Type':'application/json'},
                redirect:'error',signal,
                body:JSON.stringify({model,messages,stream:false,keep_alive:'15m',options:{num_predict:Math.min(maxTokens,options.maxTokens??maxTokens)}})
            });
            if(!response.ok) throw Object.assign(new Error('Ollama request failed.'),{status:response.status});
            const data=await response.json();
            if(data.done!==true||typeof data.message?.content!=='string'||!data.message.content.trim()) {
                throw new Error('Invalid Ollama response.');
            }
            return {choices:[{message:{content:data.message.content}}],usage:{
                prompt_tokens:data.prompt_eval_count,completion_tokens:data.eval_count
            }};
        } catch(error) {
            if(signal.aborted||error.name==='TimeoutError'||error.name==='AbortError') {
                throw Object.assign(new Error('Ollama request timed out.'),{name:'TimeoutError'});
            }
            if(error instanceof TypeError) throw Object.assign(new Error('Ollama connection failed.'),{name:'APIConnectionError'});
            throw error;
        }
    }};
}
module.exports={getProvider,classifyProviderError};
