require('dotenv').config();

if (!process.env.JWT_SECRET ||
    process.env.JWT_SECRET === 'replace_with_a_long_random_secret') {
    throw new Error('A valid JWT_SECRET is required in .env');
}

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
const PORT = Number(process.env.PORT) || 5000;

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

app.use(express.json({ limit: '30kb' }));
app.use(cookieParser());

app.use('/api/auth', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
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
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
});

app.use(express.static('public'));

app.use((err, req, res, next) => {
    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    res.status(500).json({
        error: 'Internal server error'
    });
});

app.listen(PORT, '127.0.0.1', () => {
    console.log(`Learnio server running at http://127.0.0.1:${PORT}`);
});

function shutdown() {
    db.close();
    process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
