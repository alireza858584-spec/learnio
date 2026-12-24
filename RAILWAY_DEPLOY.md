# استقرار Learnio روی Railway

Railway پروژه را از `Dockerfile` می‌سازد و سایت را در آدرس HTTPS عمومی اجرا می‌کند.

## ۱. آماده‌سازی کد

تغییرات باید روی یک شاخه در GitHub باشند. اگر مخزن GitHub ندارید، اول پروژه را در آن بگذارید (فایل `.env` و `data/` نباید commit شوند).

## ۲. ساخت سرویس در Railway

1. در https://railway.com وارد شوید (با GitHub).
2. **New Project → Deploy from GitHub repo** و مخزن پروژه را انتخاب کنید.
3. Railway فایل `Dockerfile` را خودکار تشخیص می‌دهد.
4. در تب **Settings → Networking → Generate Domain** یک دامنهٔ HTTPS بگیرید. آدرس آن را کپی کنید (مثلاً `https://learnio-production.up.railway.app`).

## ۳. دیسک پایدار برای SQLite

در سرویس، **Settings → Volumes → Add Volume** بزنید:

- Mount path: `/app/data`

اگر Volume نساختید، دیتابیس با هر ری‌استارت پاک می‌شود.

## ۴. متغیرهای محیطی

در تب **Variables** این‌ها را بگذارید:

| متغیر | مقدار |
| --- | --- |
| `NODE_ENV` | `production` |
| `JWT_SECRET` | یک رشتهٔ تصادفی حداقل ۳۲ کاراکتری |
| `APP_ORIGIN` | دامنهٔ HTTPS مرحلهٔ ۲، بدون `/` آخر |
| `DATABASE_PATH` | `/app/data/learnio.db` |
| `TRUST_PROXY_HOPS` | `1` |
| `ENABLE_PUBLIC_SANDBOX` | `true` (برای نمره‌دهی پایتون) |
| `GROQ_API_KEY` | کلید رایگان Groq |
| `GROQ_MODEL` | `openai/gpt-oss-120b` (اختیاری) |

نکته: `PORT` را دستی نگذارید؛ `Dockerfile` مقدار `8080` را دارد و Railway همان را تشخیص می‌دهد. اگر Railway پورت دیگری خواست، در **Settings → Networking → Public Networking** پورت `8080` را ثبت کنید.

## ۵. ساخت حساب مدیر

بعد از اولین deploy، اول در خود سایت یک حساب بسازید. سپس در ترمینال سرویس (Railway → سرویس → سه‌نقطه → Command / Shell) اجرا کنید:

```bash
npm run admin:bootstrap -- ایمیل_حساب_شما
```

یا حساب‌های دمو `data/learnio.db` قدیمی خود را به Volume منتقل کنید.

## ۶. برگشت به Ollama

اگر Groq کار نکرد، در Variables مقدار `AI_PROVIDER=ollama` را بگذارید و `GROQ_API_KEY` را خالی کنید. ولی Ollama روی Railway اجرا نمی‌شود و باید روی سرور جدا یا کامپیوتر خودتان باشد؛ برای استقرار ابری، Groq یا سرویس سازگار با OpenAI لازم است.
