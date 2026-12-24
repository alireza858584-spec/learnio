require('dotenv').config();

if (!process.env.JWT_SECRET ||
    process.env.JWT_SECRET === 'replace_with_a_long_random_secret') {
    throw new Error('A valid JWT_SECRET is required in .env');
}

if (process.env.NODE_ENV === 'production' && (!process.env.APP_ORIGIN?.startsWith('https://') || Buffer.byteLength(process.env.JWT_SECRET)<32)) throw new Error('Production requires HTTPS APP_ORIGIN and a strong JWT secret.');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { rateLimit } = require('express-rate-limit');

const db = require('./src/database');
const authRoutes = require('./src/routes/authRoutes');
const exerciseRoutes = require('./src/routes/exerciseRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');
const courseRoutes = require('./src/routes/courseRoutes');
const aiRoutes = require('./src/routes/aiRoutes');
const app = express();

if (process.env.TRUST_PROXY_HOPS !== undefined) {
    const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS);

    if (
        !Number.isInteger(trustProxyHops) ||
        trustProxyHops < 0 ||
        trustProxyHops > 5
    ) {
        throw new Error('TRUST_PROXY_HOPS must be an integer between 0 and 5.');
    }

    app.set('trust proxy', trustProxyHops);
}
const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST ||
    (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');

app.disable('x-powered-by');
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"]
        }
    }
}));

app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());
app.use('/api', (req,res,next)=>{
    res.set('Cache-Control','no-store');
    if (!['GET','HEAD','OPTIONS'].includes(req.method)) {
        const origin=req.get('origin');
        const allowed=process.env.APP_ORIGIN;
        // VS Code port forwarding can keep the public devtunnels.ms origin, or rewrite Host to localhost
        // while the browser still sends its own origin. Accept those, plus a matching host.
        let originHost='';
        let originHostWithPort='';
        try { const parsed=new URL(origin); originHost=parsed.hostname; originHostWithPort=parsed.host; } catch { /* no origin */ }
        const isDevTunnel=origin?.startsWith('https://') && (originHost==='devtunnels.ms' || originHost.endsWith('.devtunnels.ms'));
        const sameHost=Boolean(originHostWithPort) && originHostWithPort===req.get('host');
        if (req.get('sec-fetch-site')==='cross-site' || (origin && origin!==allowed && !sameHost && !isDevTunnel)) {
            console.warn('Origin blocked:', JSON.stringify({origin, allowed, host:req.get('host'), proto:req.protocol, secFetchSite:req.get('sec-fetch-site')}));
            return res.status(403).json({error:'Cross-origin request denied.'});
        }
    }
    next();
});

app.use('/api/auth', rateLimit({
    windowMs: 15 * 60 * 1000,
    // Strict limit in production; relaxed locally so demos and tests on one IP are not blocked.
    limit: process.env.NODE_ENV === 'production' ? 20 : 200,
    standardHeaders: 'draft-8',
    legacyHeaders: false
}));

app.get('/api/health', (req, res) => {
    const result = db.prepare('SELECT 1 AS ok').get();

    res.json({
        status: 'ok',
        application: 'Learnio',
        database: result.ok === 1 ? 'connected' : 'error'
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/exercises', exerciseRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/platform', require('./src/routes/platformRoutes'));
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
});

app.use(express.static('public'));

app.use((err, req, res, next) => {
    console.error('Request failed:', err.code || err.status || err.name);

    if (res.headersSent) {
        return next(err);
    }

    const status = Number(err.status);
    res.status([400,413,429,503].includes(status) ? status : 500).json({
        error: status===503 ? 'Service temporarily unavailable. Try again.' : status===400 ? 'Invalid request.' : status===413 ? 'Request too large.' : status===429 ? 'Too many requests.' : 'Internal server error'
    });
});

const server = app.listen(PORT, HOST, () => {
    console.log(`Learnio server listening on ${HOST}:${PORT}`);
});

let shuttingDown = false;

function shutdown() {
    if (shuttingDown) return;
    shuttingDown = true;

    const forceTimer = setTimeout(() => {
        server.closeAllConnections?.();

        try {
            db.close();
        } catch (error) {
            console.error('Database shutdown error:', error.message);
        }

        process.exit(1);
    }, 10000);

    forceTimer.unref();

    server.close(() => {
        clearTimeout(forceTimer);

        try {
            db.close();
            process.exit(0);
        } catch (error) {
            console.error('Database shutdown error:', error.message);
            process.exit(1);
        }
    });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
