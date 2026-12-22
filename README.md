# CollabOS AI

**Where Local Brands Meet Regional Creators. Where Collaborations Become Business.**

A two-sided creator–brand collaboration management platform designed for local businesses and nano/micro influencers.

![CollabOS AI](https://img.shields.io/badge/CollabOS-AI-purple)
![React](https://img.shields.io/badge/React-18-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-green)
![License](https://img.shields.io/badge/License-MIT-yellow)

## 🌟 Live Demo

- **Frontend:** [View Live Demo](https://your-frontend-url.vercel.app)
- **Backend API:** [API Documentation](https://your-backend-url.vercel.app/docs)

## 📸 Screenshots

### Landing Page
![Landing Page](screenshots/landing.png)

### Brand Dashboard
![Brand Dashboard](screenshots/brand-dashboard.png)

### Creator Discovery
![Creator Discovery](screenshots/creator-discovery.png)

### Campaign Creation
![Campaign Creation](screenshots/campaign-creation.png)

### Collaboration Workspace
![Collaboration Workspace](screenshots/collaboration-workspace.png)

## ✨ Features

### For Brands
- 🎯 **Creator Discovery** - Find creators by niche, location, platform, and engagement metrics
- 📊 **Campaign Management** - Create, publish, and manage collaboration campaigns
- 💬 **Application Management** - Review, shortlist, and negotiate with creators
- 🤝 **Collaboration Workspace** - Track deliverables, submissions, and approvals
- 📈 **Analytics Dashboard** - Track campaign performance and ROI
- 💰 **Payment Tracking** - Monitor payment status and milestones
- 🤖 **AI-Powered Matching** - Smart creator recommendations using AI

### For Creators
- 🔍 **Campaign Marketplace** - Discover relevant collaboration opportunities
- 📝 **Easy Applications** - Apply to campaigns with portfolio and proposals
- 📊 **Portfolio Management** - Showcase your work and stats
- 💬 **Real-time Collaboration** - Communicate with brands in workspaces
- 📈 **Performance Analytics** - Track your collaboration success
- 💰 **Earnings Tracker** - Monitor payments and income
- 🎬 **AI Creator Studio** - Generate hooks, captions, and scripts with AI

### Platform Features
- 🔐 **Secure Authentication** - JWT-based auth with role-based access
- 🎨 **Premium Dark UI** - Modern, professional design system
- 📱 **Fully Responsive** - Works on desktop, tablet, and mobile
- 🔔 **Real-time Notifications** - Stay updated on all activities
- 🌍 **Multi-language Support** - Hindi, English, and Hinglish
- 🎯 **Transparent Matching** - Deterministic matching algorithm with clear scores

## 🛠 Tech Stack

### Frontend
- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS
- **Routing:** React Router v6
- **State Management:** TanStack Query (React Query)
- **Forms:** React Hook Form + Zod
- **Charts:** Recharts
- **Icons:** Lucide React

### Backend
- **Framework:** FastAPI (Python 3.11+)
- **ORM:** SQLAlchemy 2.x
- **Database:** SQLite (dev) / PostgreSQL (production)
- **Authentication:** JWT with argon2 password hashing
- **Validation:** Pydantic v2
- **Migrations:** Alembic

### AI Features
- **Demo Mode:** Template-based AI responses (no API key required)
- **Live Mode:** Support for Anthropic, OpenAI, and Google Gemini
- **AI Tools:** Campaign brief generation, creator matching, content studio, video analysis

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Python 3.11+
- npm or pnpm

### Backend Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
python -m app.db.seed
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Visit http://localhost:5173 for the frontend and http://localhost:8000/docs for the API documentation.

### Quick Start Script

```bash
./scripts/dev.sh
```

## 📁 Project Structure

```
collabos-ai/
├── README.md
├── DEVELOPMENT_STATUS.md
├── .gitignore
├── scripts/
│   ├── dev.sh                  # Start backend + frontend
│   ├── seed.sh                 # Run seed script
│   └── check_images.py         # Verify image URLs
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/               # Config, security, deps
│   │   ├── db/                 # Database session, seed
│   │   ├── models/             # SQLAlchemy models
│   │   ├── schemas/            # Pydantic schemas
│   │   ├── routers/            # API endpoints
│   │   ├── services/           # Business logic
│   │   └── utils/
│   └── tests/
└── frontend/
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx
    │   ├── config/             # Configuration
    │   ├── lib/                # API client, utils
    │   ├── components/         # UI components
    │   ├── pages/              # Page components
    │   ├── hooks/              # Custom hooks
    │   └── types/              # TypeScript types
    └── public/
        └── images/             # Static assets
```

## 🔐 Environment Variables

### Backend (.env)
```env
APP_ENV=development
DATABASE_URL=sqlite:///./collabos.db
SECRET_KEY=your-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=720
CORS_ORIGINS=http://localhost:5173
ENABLE_DEMO_ACCOUNTS=true
AI_PROVIDER=none
GEMINI_API_KEY=
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
```

### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:8000
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
pytest
```

### Frontend Tests
```bash
cd frontend
npm run test
```

### E2E Tests
```bash
cd frontend
npx playwright test
```

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

## 📧 Contact

For questions or support, please open an issue on GitHub.

---

**Built with ❤️ for local brands and creators**
