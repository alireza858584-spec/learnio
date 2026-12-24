// Start Learnio behind one HTTPS proxy hop (for example VS Code port forwarding).
process.env.TRUST_PROXY_HOPS = process.env.TRUST_PROXY_HOPS || '1';
require('../server');
