# DevPulse -  ***A collaborative platform for software teams to report bugs, suggest features, and coordinate resolutions*** 

***This is a modular REST API backend for managing issues (bugs & feature requests) with role-based access control using JWT authentication.***

## Live URL :
### https://dev-pulse-j6991r9b3-shafa-s-projects.vercel.app

## Features
### 
- JWT Authentication (Login / Signup)
- Role-based Authorization (Contributor / Maintainer)
- Create, Read, Update, Delete Issues
- Filtering & Sorting (type, status, date)

## Tech Stack
### 
- Node.js
- Express.js
- TypeScript
- PostgreSQL
- JWT (Authentication)
- bcrypt (Password hashing)
- dotenv (Environment variables)

## Setup Instructions
### Step 1 - Clone Repository
```bash
git clone https://github.com/ShafaIslam04/DevPulse.git
cd devpulse-backend
```

### Step 2 - Install Dependencies
```bash
npm install
```

### step 3 - Create Environment File
#### Create a file named .env in root directory:
```python
PORT=5000
DATABASE_URL=your_postgres_connection_string
JWT_SECRET=your_secret_key
```

### Step 4: Setup Database

#### Make sure PostgreSQL is connected to NeonDB

### Step 5 : Install Dependency and Dev dependencies

```bash
npm install -D typescript
npm i tsx
```

### Package Script 
```python
"scripts": {
    "test": "echo \"Error: no test specified\" && exit 1",
    "dev": "tsx watch ./src/server.ts"
  }
```

## API Endpoints
### Auth Routes
#### Register User
```bash
POST /api/auth/signup
```
#### Login User
```bash
POST /api/auth/login
```

### Issue Routes
#### Create Issue
```bash
POST /api/issues
```
#### Get All Issues
```bash
GET /api/issues?sort=newest&type=bug&status=open
```
#### Get Issue by ID
```bash
GET /api/issues/:id
```
#### Update Issue (Maintainer (any issue) OR Contributor (own issue, only if status is open))
```bash
PATCH /api/issues/:id
```
#### Delete Issue (Maintainer only)
```bash
DELETE /api/issues/:id
```

## Database Schema Summary
### Users Table
- id (PK)
- name
- email (unique)
- password (hashed)
- role (contributor | maintainer)
- created_at
- updated_at

### Issues Table
- id (PK)
- title (max 150 chars)
- description (min 20 chars)
- type (bug | feature_request)
- status (open | in_progress | resolved)
- reporter_id (references user)
- created_at
- updated_at

