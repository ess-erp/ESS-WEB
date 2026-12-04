# Environment Setup Guide

## 📋 Overview

This project uses environment variables to configure API endpoints and external services. The `.env` file contains configuration that varies between development and production environments.

---

## 🔐 Security Notice

**⚠️ IMPORTANT:**
- `.env` file is **NOT** committed to git (listed in `.gitignore`)
- Never commit sensitive information (API keys, passwords, tokens)
- Each developer should maintain their own `.env` file
- Use `.env.example` as a reference template

---

## 🚀 Quick Setup

### For New Developers:

```bash
# 1. Clone the repository
git clone https://github.com/ess-erp/ESS-WEB.git
cd ESS-WEB

# 2. Copy the example environment file
cp .env.example .env

# 3. Edit .env with your configuration
# (Use your preferred text editor)
notepad .env     # Windows
nano .env        # Linux/Mac

# 4. Install dependencies
npm install --legacy-peer-deps

# 5. Start development server
npm run dev
```

---

## 📝 Environment Variables

### Required Variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_BASE_URL` | Backend API base URL | `https://api.erp.ess.edu.ph/api` |
| `VITE_FILE_URL` | File upload/download URL | `https://api.erp.ess.edu.ph` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID | `687932877026-...` |
| `VITE_REALTIME_URL` | SignalR real-time hub URL | `https://api.erp.ess.edu.ph/realtimeHub` |

---

## 🌍 Environment Configurations

### Production (Default in .env)

```env
VITE_BASE_URL=https://api.erp.ess.edu.ph/api
VITE_FILE_URL=https://api.erp.ess.edu.ph
VITE_GOOGLE_CLIENT_ID=687932877026-8dadfhk85m3fgu62v556mm0kt5gedf86.apps.googleusercontent.com
VITE_REALTIME_URL=https://api.erp.ess.edu.ph/realtimeHub
```

**Use for:**
- Building production deployments
- Testing against production backend
- Final QA before release

---

### Local Development

```env
VITE_BASE_URL=http://localhost:8001/api
VITE_FILE_URL=http://localhost:8001/
VITE_GOOGLE_CLIENT_ID=687932877026-8dadfhk85m3fgu62v556mm0kt5gedf86.apps.googleusercontent.com
VITE_REALTIME_URL=http://localhost:8001/realtimeHub
```

**Use for:**
- Running backend API locally
- Debugging backend integration
- Offline development

---

### Local Development (HTTPS)

```env
VITE_BASE_URL=https://localhost:44301/api
VITE_FILE_URL=https://localhost:44301/
VITE_GOOGLE_CLIENT_ID=687932877026-8dadfhk85m3fgu62v556mm0kt5gedf86.apps.googleusercontent.com
VITE_REALTIME_URL=https://localhost:44301/realtimeHub
```

**Use for:**
- Testing with HTTPS locally
- Matching production SSL behavior
- OAuth/authentication testing

---

## 🔄 Switching Environments

### Method 1: Edit .env file

```bash
# Open .env in your editor
notepad .env

# Comment out production config
# VITE_BASE_URL=https://api.erp.ess.edu.ph/api

# Uncomment local config
VITE_BASE_URL=http://localhost:8001/api

# Save and restart dev server
npm run dev
```

### Method 2: Multiple .env files

```bash
# Create environment-specific files
.env.local         # Local development
.env.production    # Production
.env.staging       # Staging (if needed)

# Copy the one you need
cp .env.local .env
npm run dev
```

---

## 🧪 Testing Your Configuration

### Verify Variables Are Loaded:

1. Start dev server:
   ```bash
   npm run dev
   ```

2. Open browser console (F12)

3. Check if variables are accessible:
   ```javascript
   console.log(import.meta.env.VITE_BASE_URL);
   // Should print: https://api.erp.ess.edu.ph/api
   ```

### Test API Connection:

1. Login to the application
2. Open Network tab (F12 → Network)
3. Perform an action (e.g., view dashboard)
4. Check API requests go to the correct URL
   - ✅ Correct: `https://api.erp.ess.edu.ph/api/...`
   - ❌ Wrong: `https://localhost:44301/api/...` (if you wanted production)

---

## 🐛 Troubleshooting

### Issue: Changes to .env not reflected

**Solution:**
```bash
# 1. Stop dev server (Ctrl+C)
# 2. Restart dev server
npm run dev
```

Vite only reads `.env` on startup. Restart required after changes.

---

### Issue: API calls go to wrong URL

**Solution:**
1. Check `.env` file has correct `VITE_BASE_URL`
2. Clear browser cache (Ctrl+Shift+R)
3. Restart dev server
4. Check browser console for loaded env variables

---

### Issue: 404 errors on API calls

**Possible causes:**
1. Backend is not running
2. Wrong URL in `VITE_BASE_URL`
3. CORS issues (backend needs to allow frontend origin)
4. Backend endpoint changed

**Check:**
```bash
# Test backend is accessible
curl https://api.erp.ess.edu.ph/api/health

# Or open in browser
https://api.erp.ess.edu.ph/api
```

---

### Issue: Google Sign-In fails

**Solution:**
1. Verify `VITE_GOOGLE_CLIENT_ID` is correct
2. Add your domain to Google OAuth authorized origins:
   - For local: `http://localhost:5173`
   - For production: `https://erp.ess.edu.ph`
3. Check Google Cloud Console OAuth settings

---

## 📦 Build Process

### Local Build:

```bash
# Uses .env file
npm run build

# Output: dist/
# JavaScript bundles will have env vars baked in
```

### Production Build (GitHub Actions):

The CI/CD pipeline sets environment variables directly:

```yaml
# .github/workflows/deploy-production.yml
env:
  VITE_BASE_URL: https://api.erp.ess.edu.ph/api
  VITE_FILE_URL: https://api.erp.ess.edu.ph
  VITE_GOOGLE_CLIENT_ID: ${{ secrets.VITE_GOOGLE_CLIENT_ID }}
```

GitHub Secrets are used for sensitive values.

---

## 🔒 Security Best Practices

### DO:
✅ Use `.env` for environment-specific configuration  
✅ Keep `.env` in `.gitignore`  
✅ Use `.env.example` as a template for the team  
✅ Rotate sensitive credentials regularly  
✅ Use GitHub Secrets for CI/CD pipelines  

### DON'T:
❌ Never commit `.env` to git  
❌ Never hardcode API keys in source code  
❌ Never share `.env` file via email/chat  
❌ Never commit sensitive tokens or passwords  

---

## 📚 Additional Resources

### Vite Environment Variables:
- [Vite Env Variables Docs](https://vitejs.dev/guide/env-and-mode.html)

### Key Points:
- Variables must start with `VITE_` to be exposed to client
- Access via `import.meta.env.VITE_*`
- Changes require server restart
- Variables are **baked into** the build (not runtime configurable)

---

## 🆘 Need Help?

**Common Questions:**

**Q: Can I use different .env for different developers?**  
A: Yes! Each developer maintains their own `.env` file.

**Q: Should I commit .env to git?**  
A: No! Never commit `.env`. Use `.env.example` instead.

**Q: How do I add a new environment variable?**  
A: 
1. Add to `.env` file: `VITE_NEW_VAR=value`
2. Add to `.env.example`: `VITE_NEW_VAR=example-value`
3. Update this documentation
4. Add to GitHub Secrets if needed
5. Update CI/CD workflows

**Q: Variables not working in production?**  
A: Check GitHub Secrets are set correctly in repository settings.

---

## 📞 Support

For issues with environment configuration:
1. Check this documentation
2. Verify `.env` file exists and has correct values
3. Check `.gitignore` includes `.env`
4. Contact team lead or DevOps

---

**Last Updated:** November 30, 2026  
**Repository:** https://github.com/ess-erp/ESS-WEB
