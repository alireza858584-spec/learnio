// Operator-configured HTTPS delivery adapter. No credentials or tokens are logged.
async function sendAccountLink({email,purpose,token}) {
    const endpoint=process.env.ACCOUNT_MAIL_WEBHOOK;
    const key=process.env.ACCOUNT_MAIL_KEY;
    const origin=process.env.APP_ORIGIN;
    if(!endpoint||!key||!origin||!endpoint.startsWith('https://'))throw Object.assign(new Error('Account email delivery is not configured.'),{status:503});
    const link=new URL('/',origin);link.hash=`account-${purpose}=${encodeURIComponent(token)}`;
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},body:JSON.stringify({to:email,purpose,link:link.href}),signal:AbortSignal.timeout(10000),redirect:'error'});
    if(!response.ok)throw Object.assign(new Error('Account email delivery failed.'),{status:503});
}
module.exports={sendAccountLink};
