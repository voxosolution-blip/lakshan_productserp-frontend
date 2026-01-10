# Deployment Guide - GitHub & Vercel

This guide will help you push your code to GitHub and deploy to Vercel.

## 🔐 GitHub Authentication Issue

If you're getting a **403 Permission Denied** error when pushing, you need to authenticate with GitHub. Here are three methods:

### Method 1: Personal Access Token (Easiest)

1. **Create a Personal Access Token**:
   - Go to: https://github.com/settings/tokens
   - Click "Generate new token" > "Generate new token (classic)"
   - Give it a name (e.g., "Lakshan Frontend")
   - Select scopes: Check `repo` (full control of private repositories)
   - Click "Generate token"
   - **Copy the token immediately** (you won't see it again!)

2. **Push using the token**:
   ```bash
   cd "C:\Users\ASUSa\OneDrive\Documents\Lakshan Frontend\frontend"
   
   # Replace YOUR_TOKEN with your actual token
   git push https://YOUR_TOKEN@github.com/voxosolution-blip/Lakshan_productsERP_frontend.git main
   ```

   Or update remote URL:
   ```bash
   git remote set-url origin https://YOUR_TOKEN@github.com/voxosolution-blip/Lakshan_productsERP_frontend.git
   git push -u origin main
   ```

### Method 2: SSH (More Secure)

1. **Generate SSH Key** (if you don't have one):
   ```bash
   ssh-keygen -t ed25519 -C "your_email@example.com"
   # Press Enter to accept default location
   # Enter passphrase (optional but recommended)
   ```

2. **Add SSH Key to GitHub**:
   - Copy your public key: `cat ~/.ssh/id_ed25519.pub` (or `type %USERPROFILE%\.ssh\id_ed25519.pub` on Windows)
   - Go to: https://github.com/settings/keys
   - Click "New SSH key"
   - Paste your public key
   - Click "Add SSH key"

3. **Update Remote and Push**:
   ```bash
   cd "C:\Users\ASUSa\OneDrive\Documents\Lakshan Frontend\frontend"
   git remote set-url origin git@github.com:voxosolution-blip/Lakshan_productsERP_frontend.git
   git push -u origin main
   ```

### Method 3: GitHub CLI

1. **Install GitHub CLI**:
   - Download from: https://cli.github.com/
   - Or via package manager: `winget install GitHub.cli`

2. **Authenticate**:
   ```bash
   gh auth login
   # Follow the prompts to authenticate
   ```

3. **Push**:
   ```bash
   cd "C:\Users\ASUSa\OneDrive\Documents\Lakshan Frontend\frontend"
   git push -u origin main
   ```

## 🚀 Vercel Deployment

### Quick Deploy via Dashboard

1. **Go to Vercel**: https://vercel.com/dashboard
2. **Sign in** with GitHub (recommended) or email
3. **Click "Add New..."** > "Project"
4. **Import Repository**:
   - Select `voxosolution-blip/Lakshan_productsERP_frontend`
   - If not visible, click "Adjust GitHub App Permissions"
5. **Configure Project**:
   - **Project Name**: `Dev_Host` (as requested)
   - **Framework Preset**: Vite (auto-detected)
   - **Root Directory**: `./` (already set - frontend is root)
   - **Build Command**: `npm run build` (already in vercel.json)
   - **Output Directory**: `dist` (already in vercel.json)
   - **Install Command**: `npm install` (already in vercel.json)
6. **Environment Variables** (Optional):
   - Add `VITE_API_URL` if needed for your API
   - Format: `https://your-api-domain.com/api`
7. **Click "Deploy"**

### Deploy via CLI

```bash
# 1. Install Vercel CLI globally
npm install -g vercel

# 2. Navigate to frontend directory
cd "C:\Users\ASUSa\OneDrive\Documents\Lakshan Frontend\frontend"

# 3. Login to Vercel
vercel login

# 4. Deploy
vercel

# 5. Follow prompts:
#    - Set up and deploy? Y
#    - Which scope? (select your account/organization)
#    - Link to existing project? N (first time)
#    - Project name: Dev_Host
#    - Directory: ./
#    - Override settings? N (uses vercel.json)

# 6. For production deployment:
vercel --prod
```

## ✅ Verification Checklist

After pushing to GitHub:
- [ ] Code is visible in repository: https://github.com/voxosolution-blip/Lakshan_productsERP_frontend
- [ ] All files are committed (check repository contents)

After deploying to Vercel:
- [ ] Build completed successfully (check Vercel dashboard)
- [ ] Site is accessible via Vercel URL (provided after deployment)
- [ ] All routes work correctly (test navigation)
- [ ] Environment variables are set (if needed)

## 📋 Current Status

✅ Git repository initialized
✅ All files committed
✅ vercel.json configured correctly
✅ package.json includes all dependencies (React, React-DOM added)
✅ .gitignore properly configured
⚠️  **GitHub push pending** - Need to authenticate (see methods above)

## 🎯 Next Steps

1. **Authenticate with GitHub** (use one of the 3 methods above)
2. **Push to GitHub**:
   ```bash
   git push -u origin main
   ```
3. **Deploy to Vercel** (via dashboard or CLI)
4. **Set project name to "Dev_Host"** during Vercel setup
5. **Add environment variables** if needed
6. **Test the deployed site**

## 🔄 Continuous Deployment

Once set up, Vercel will automatically:
- Deploy on every push to `main` branch
- Create preview deployments for pull requests
- Rebuild on configuration changes

## 📞 Need Help?

- **GitHub Issues**: Check repository issues
- **Vercel Docs**: https://vercel.com/docs
- **Vite Docs**: https://vitejs.dev


