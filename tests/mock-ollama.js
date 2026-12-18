// Test-process-only stub; no production provider or real-model dependency.
const originalFetch=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
    if(url!=='http://127.0.0.1:11434/api/chat')return originalFetch(url,options);
    const body=JSON.parse(options.body);
    if(body.messages[0].content.includes('instructor review assistant')){
        const review=JSON.parse(body.messages[1].content);
        if(review.studentCode.includes('SIMULATE_PROVIDER_FAILURE'))return new Response('{}',{status:503});
        if(Object.keys(review).some(k=>/name|email|hidden/i.test(k)&&k!=='functionName'))throw Error('Unexpected private context');
        return new Response(JSON.stringify({done:true,message:{content:'Code uses addition. Review edge cases.\n\nSTUDENT FEEDBACK:\nGood start; test negative inputs.'},prompt_eval_count:50,eval_count:20}));
    }
    return new Response('{}',{status:503});
};
