# Dairy/Yogurt ERP - Frontend

Modern React + TypeScript frontend for the Dairy ERP Management System.

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment
Create a `.env` file in the `frontend/` directory:
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run Development Server
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

### 4. Build for Production
```bash
npm run build
```

## 📁 Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── common/          # Shared components
│   │   │   ├── ProtectedRoute.tsx
│   │   │   └── LoginRoute.tsx
│   │   └── layout/          # Layout components
│   │       ├── Sidebar.tsx
│   │       ├── Header.tsx
│   │       └── MainLayout.tsx
│   ├── pages/               # Page components
│   │   ├── auth/
│   │   │   └── Login.tsx
│   │   ├── dashboard/
│   │   │   └── Dashboard.tsx
│   │   ├── farmers/
│   │   ├── milk/
│   │   ├── inventory/
│   │   ├── production/
│   │   ├── sales/
│   │   ├── returns/
│   │   ├── payments/
│   │   ├── cheques/
│   │   ├── expenses/
│   │   └── reports/
│   ├── context/
│   │   └── AuthContext.tsx   # Authentication context
│   ├── services/
│   │   └── api.ts            # API service layer
│   ├── types/
│   │   └── index.ts          # TypeScript types
│   ├── App.tsx               # Main app component
│   └── main.tsx              # Entry point
├── index.html
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

## 🎨 Features

- ✅ Modern UI with Tailwind CSS
- ✅ Responsive sidebar navigation
- ✅ User authentication (JWT)
- ✅ Role-based access control
- ✅ Dashboard with statistics
- ✅ Clean, professional design
- ✅ TypeScript for type safety
- ✅ React Router for navigation

## 🔐 Authentication

The app uses JWT tokens stored in localStorage. After login, tokens are automatically included in API requests.

Default credentials (after running seed):
- Username: `admin`
- Password: `admin123`

## 👥 User Roles

- **ADMIN**: Full access to all modules
- **SALESPERSON**: Sales and related operations
- **ACCOUNTANT**: Payments, cheques, expenses, reports
- **PRODUCTION**: Production and inventory management

## 📱 Pages

- **Dashboard**: Overview with statistics and quick actions
- **Farmers**: Farmer management
- **Milk Collection**: Daily milk collection tracking
- **Inventory**: Stock management
- **Production**: Production batch management
- **Sales**: Sales and invoicing
- **Returns**: Product returns and replacements
- **Payments**: Payment processing
- **Cheques**: Cheque management
- **Expenses**: Expense tracking
- **Reports**: Analytics and reports (Admin/Accountant only)

## 🛠️ Tech Stack

- **React 18**: UI library
- **TypeScript**: Type safety
- **Vite**: Build tool and dev server
- **Tailwind CSS**: Styling
- **React Router**: Routing
- **Axios**: HTTP client
- **Heroicons**: Icons

## 🎯 Development

- **Development**: `npm run dev`
- **Build**: `npm run build`
- **Preview**: `npm run preview` (after build)

## 🔧 Configuration

### API URL
Set `VITE_API_URL` in `.env` file to point to your backend API.

### Tailwind CSS
Customize colors and styles in `tailwind.config.js`.

## 📝 Notes

- Make sure the backend server is running before starting the frontend
- The frontend expects the backend API to be available at the configured `VITE_API_URL`
- All API requests include JWT tokens automatically via axios interceptors

## 🚢 Deployment to Vercel

### Prerequisites
- GitHub account with access to the repository
- Vercel account (free tier available)

### Step 1: Push to GitHub

**Option A: Using Personal Access Token (Recommended)**
```bash
# 1. Create a Personal Access Token on GitHub:
#    - Go to GitHub Settings > Developer settings > Personal access tokens > Tokens (classic)
#    - Generate new token with 'repo' scope

# 2. Push using token (replace YOUR_TOKEN with your actual token):
git push https://YOUR_TOKEN@github.com/voxosolution-blip/Lakshan_productsERP_frontend.git main
```

**Option B: Using SSH**
```bash
# 1. Set up SSH key and add to GitHub account
# 2. Change remote to SSH:
git remote set-url origin git@github.com:voxosolution-blip/Lakshan_productsERP_frontend.git
# 3. Push:
git push -u origin main
```

**Option C: Using GitHub CLI**
```bash
# 1. Install GitHub CLI
# 2. Authenticate: gh auth login
# 3. Push:
git push -u origin main
```

### Step 2: Deploy to Vercel

**Method 1: Via Vercel Dashboard (Recommended)**
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "Add New Project"
3. Import your GitHub repository: `voxosolution-blip/Lakshan_productsERP_frontend`
4. Configure project:
   - **Project Name**: `Dev_Host` (or your preferred name)
   - **Framework Preset**: Vite (auto-detected)
   - **Root Directory**: `./` (frontend folder is root)
   - **Build Command**: `npm run build` (auto-detected)
   - **Output Directory**: `dist` (auto-detected)
   - **Install Command**: `npm install` (auto-detected)
5. Add Environment Variables if needed:
   - `VITE_API_URL`: Your backend API URL
6. Click "Deploy"

**Method 2: Via Vercel CLI**
```bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Navigate to frontend directory
cd frontend

# 3. Deploy
vercel

# 4. Follow prompts:
#    - Set up and deploy? Yes
#    - Project name: Dev_Host
#    - Directory: ./
#    - Override settings? No (uses vercel.json)
```

### Vercel Configuration

The project includes a `vercel.json` file with:
- ✅ Build command: `npm run build`
- ✅ Output directory: `dist`
- ✅ SPA routing configured (all routes redirect to index.html)
- ✅ Security headers
- ✅ Cache control for assets

### Post-Deployment

After deployment:
1. **Set Environment Variables** in Vercel Dashboard:
   - Go to Project Settings > Environment Variables
   - Add `VITE_API_URL` with your production API URL
   - Redeploy to apply changes

2. **Custom Domain** (Optional):
   - Go to Project Settings > Domains
   - Add your custom domain

3. **Auto-Deployment**:
   - Vercel automatically deploys on every push to `main` branch
   - Preview deployments are created for pull requests

## 🔧 Troubleshooting

### Build Fails on Vercel
- Ensure all dependencies are in `package.json` (not missing React/React-DOM)
- Check Node.js version compatibility (Vercel uses Node 18+ by default)
- Review build logs in Vercel dashboard

### Routing Issues (404 on refresh)
- Verify `vercel.json` includes rewrites for SPA routing
- Ensure all routes redirect to `/index.html`

### Environment Variables Not Working
- Remember Vercel env vars must start with `VITE_` to be available in the build
- Redeploy after adding/modifying environment variables


