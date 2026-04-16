# Chat App Backend

Simple Node.js + Express + PostgreSQL backend.

## Setup Instructions

### 1. Database Setup
Ensure you have PostgreSQL installed. Open your terminal and run:
```sql
CREATE DATABASE chat_app;
```
Connect to `chat_app` and run the script in `schema.sql` to create the tables.

### 2. Configure Environment
Update the `.env` file with your PostgreSQL credentials:
- `DB_USER`: Your postgres username (default: `postgres`)
- `DB_PASSWORD`: Your postgres password (default: `postgres`)

### 3. Install Dependencies
```bash
npm install
```

### 4. Start Server
```bash
npm start
```

## API Endpoints

- `POST /register`: `{ "username": "...", "password": "..." }`
- `POST /login`: `{ "username": "...", "password": "..." }`
- `GET /messages`: Retrieves all messages
- `POST /messages`: `{ "username": "...", "content": "..." }`
