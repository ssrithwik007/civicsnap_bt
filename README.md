# CivicSnap Backend

Backend for CivicSnap civic complaint PWA.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in your values
3. Start MongoDB
4. Seed departments: `node seed.js`
5. Run: `npm start` or `npm run dev` for development

## API Endpoints

### Auth
- POST /api/auth/officer/login
- POST /api/auth/admin/login

### Citizen
- POST /api/citizen/complaints
- GET /api/citizen/complaints
- GET /api/citizen/complaints/:id
- POST /api/citizen/complaints/:id/review

### Officer
- GET /api/officer/complaints
- PUT /api/officer/complaints/:id/accept
- PUT /api/officer/complaints/:id/reject
- PUT /api/officer/complaints/:id/resolve
- PUT /api/officer/complaints/:id/transfer

### Admin
- POST /api/admin/departments
- GET /api/admin/departments
- POST /api/admin/officers
- GET /api/admin/complaints
- GET /api/admin/flagged

### General
- GET /api/health