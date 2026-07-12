# Geo Lock Files

Location Based Secure Document Access System.

**Repository:** [SAMUVELREEGAN/College-project-7-vimal](https://github.com/SAMUVELREEGAN/College-project-7-vimal)

## Project structure

```
College-project-7-vimal/
├── backend/          # Express + MongoDB API
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── utils/
│   ├── server.js
│   └── .env.example
├── frontend/         # React (CRA) web app
│   ├── src/
│   └── .env.example
└── README.md
```

## Stack

- **Frontend:** React (Create React App), React Router, Leaflet maps, Recharts
- **Backend:** Node.js, Express, MongoDB, JWT, Multer

## Setup

### Prerequisites

- Node.js 18+
- MongoDB running locally

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

API runs at `http://localhost:5001`.

Default admin (auto-seeded):

- Email: `admin@geolock.com`
- Password: `Admin@123`

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

App runs at `http://localhost:3000`.

## Features

- User signup/login and admin login with JWT sessions
- Role-based dashboards (User / Admin)
- Interactive OpenStreetMap geo-fencing (KM / M / CM)
- Multi-file document packages (PDF, Word, Excel, images, text + text boxes)
- Location-gated document viewer with access logging and analytics
- Admin current location, live user activity, and paginated access history
