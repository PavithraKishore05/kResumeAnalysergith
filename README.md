# RoleNavigator - AI Resume Analyser

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- Python 3.9+
- VS Code

---

## 1. Add Groq API Key

### Option A: Create .env file (Recommended)

```bash
# Navigate to backend folder
cd /mnt/okcomputer/output/backend

# Create .env file
touch .env
```

Add this to the `.env` file:
```env
GROQ_API_KEY=your_groq_api_key_here
```

**Get your Groq API key:**
1. Go to https://console.groq.com/
2. Sign up / Log in
3. Navigate to "API Keys" section
4. Create a new API key
5. Copy and paste it into your `.env` file

### Option B: Set Environment Variable (Temporary)

```bash
export GROQ_API_KEY="your_groq_api_key_here"
```

---

## 2. Run in VS Code

### Step 1: Open Project in VS Code

```bash
# Open the entire project
code /mnt/okcomputer/output
```

### Step 2: Install VS Code Extensions (Recommended)
- **ES7+ React/Redux/React-Native snippets**
- **Python** (Microsoft)
- **Tailwind CSS IntelliSense**

### Step 3: Open Two Terminals in VS Code

**Terminal 1 - Backend:**
```bash
cd backend
python3 app.py
```

**Terminal 2 - Frontend:**
```bash
cd app
npm run dev
```

### Step 4: Access the Application
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

---

## 3. Project Structure

```
/mnt/okcomputer/output/
├── backend/
│   ├── app.py              # Flask backend
│   ├── .env                # API keys (create this)
│   └── requirements.txt    # Python dependencies
│
├── app/                    # React frontend
│   ├── src/
│   │   ├── App.tsx        # Main component
│   │   ├── App.css        # Styles
│   │   └── types/         # TypeScript types
│   ├── package.json
│   └── vite.config.ts
│
└── README.md
```

---

## 4. Deploy to Production

### Option A: Deploy Frontend Only (Static)

```bash
# Build the frontend
cd /mnt/okcomputer/output/app
npm run build

# Deploy the dist folder
cd dist
# Upload to: Vercel, Netlify, GitHub Pages, AWS S3, etc.
```

### Option B: Full Deployment (Frontend + Backend)

#### Deploy Backend (Render/Railway/Heroku)

**For Render:**
1. Push code to GitHub
2. Connect Render to your GitHub repo
3. Create Web Service:
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `python app.py`
   - Environment Variable: `GROQ_API_KEY=your_key`

**For Railway:**
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
cd backend
railway login
railway init
railway up
```

#### Update Frontend API URL

Edit `src/App.tsx`:
```typescript
// Change from:
const API_URL = 'http://localhost:5000/api';

// To your deployed backend:
const API_URL = 'https://your-backend-url.com/api';
```

Then rebuild and deploy frontend.

---

## 5. Quick Commands Reference

```bash
# Start backend
cd backend && python3 app.py

# Start frontend (dev mode)
cd app && npm run dev

# Build frontend for production
cd app && npm run build

# Install frontend dependencies
cd app && npm install

# Install Python dependencies
pip install flask flask-cors pdfplumber groq python-dotenv
```

---

## 6. Troubleshooting

### Backend won't start?
```bash
# Check if port 5000 is in use
lsof -i :5000

# Kill process using port 5000
kill -9 $(lsof -t -i:5000)
```

### CORS errors?
Make sure backend is running on `http://localhost:5000`

### Groq API not working?
- Verify `.env` file exists in `/backend` folder
- Check API key is valid at https://console.groq.com/
- Restart backend after adding API key

---

## 7. Features

- ✅ PDF Resume Upload & Analysis
- ✅ ATS Compatibility Check
- ✅ Section-wise Scoring
- ✅ AI-Powered Job-Specific Recommendations
- ✅ Skills to Develop Roadmap
- ✅ PDF Report Generation
- ✅ Share Results (Email, WhatsApp)
- ✅ Sample Resumes for Testing

---

## License

MIT
