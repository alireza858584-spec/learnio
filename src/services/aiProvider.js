function classifyProviderError(error) {
    const status=Number(error?.status);
    if(status===401||status===403) return {status:503,code:'AI_ACCESS_DENIED',message:'The AI service denied access. Ask an administrator to check the service.'};
    if(status===404) return {status:503,code:'AI_MODEL_UNAVAILABLE',message:'The configured AI model is unavailable. Ask an administrator to check the model.'};
    if(status===400||status===413||status===422) return {status:502,code:'AI_REQUEST_REJECTED',message:'The AI provider rejected the request. Ask an administrator to check the model and request configuration.'};
    if(status===429) return {status:429,code:'AI_PROVIDER_LIMIT',message:'The AI provider rate limit was reached. Try again later.'};
    if(error?.name==='TimeoutError') return {status:504,code:'AI_TIMEOUT',message:'The AI service timed out. Please try again.'};
    if(error?.name==='APIConnectionError') return {status:502,code:'AI_CONNECTION_FAILED',message:'Could not connect to the AI provider. Check the provider configuration.'};
    return {status:502,code:'AI_PROVIDER_FAILURE',message:'The AI assistant is temporarily unavailable. Please try again.'};
}

function positiveIntEnv(name,fallback,min,max,label){
    const value=Number(process.env[name]||fallback);
    if(!Number.isSafeInteger(value)||value<min||value>max) {
        throw Object.assign(new Error(`Invalid ${label} configuration.`),{status:503});
    }
    return value;
}

function getOllamaProvider(){
    const model=process.env.OLLAMA_MODEL?.trim()||'qwen2.5:latest';
    const timeout=positiveIntEnv('OLLAMA_TIMEOUT_MS',180000,1000,600000,'Ollama timeout');
    const maxTokens=positiveIntEnv('OLLAMA_MAX_TOKENS',400,64,2000,'Ollama output limit');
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

function getGroqProvider(){
    const apiKey=process.env.GROQ_API_KEY?.trim();
    const model=process.env.GROQ_MODEL?.trim()||'openai/gpt-oss-120b';
    const baseUrl=(process.env.GROQ_BASE_URL?.trim()||'https://api.groq.com/openai/v1').replace(/\/+$/,'');
    const timeout=positiveIntEnv('GROQ_TIMEOUT_MS',60000,1000,600000,'Groq timeout');
    const maxTokens=positiveIntEnv('GROQ_MAX_TOKENS',400,64,2000,'Groq output limit');
    return {name:'groq',model,complete:async (messages,options={})=>{
        const signal=AbortSignal.timeout(timeout);
        try {
            const response=await fetch(`${baseUrl}/chat/completions`,{
                method:'POST',
                headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},
                redirect:'error',signal,
                body:JSON.stringify({model,messages,stream:false,max_tokens:Math.min(maxTokens,options.maxTokens??maxTokens)})
            });
            if(!response.ok) throw Object.assign(new Error('Groq request failed.'),{status:response.status});
            const data=await response.json();
            const content=data?.choices?.[0]?.message?.content;
            if(typeof content!=='string'||!content.trim()) {
                throw new Error('Invalid Groq response.');
            }
            return {choices:[{message:{content}}],usage:{
                prompt_tokens:data.usage?.prompt_tokens,completion_tokens:data.usage?.completion_tokens
            }};
        } catch(error) {
            if(signal.aborted||error.name==='TimeoutError'||error.name==='AbortError') {
                throw Object.assign(new Error('Groq request timed out.'),{name:'TimeoutError'});
            }
            if(error instanceof TypeError) throw Object.assign(new Error('Groq connection failed.'),{name:'APIConnectionError'});
            throw error;
        }
    }};
}

function getProvider(){
    // Groq is used when GROQ_API_KEY is set. Without a key (or with AI_PROVIDER=ollama)
    // the local Ollama engine is used, so the old setup stays available as a fallback.
    const preferOllama=(process.env.AI_PROVIDER||'').trim().toLowerCase()==='ollama';
    if(!preferOllama && process.env.GROQ_API_KEY?.trim()) return getGroqProvider();
    return getOllamaProvider();
}

module.exports={getProvider,classifyProviderError};
