# Identity Reconciliation Service

A web service for identifying and linking customer contacts across multiple purchases. Built for the Bitespeed Backend Task.

## Overview

This service helps e-commerce platforms identify when different contact information (email addresses and phone numbers) belongs to the same customer. It intelligently links contacts and maintains a primary-secondary relationship structure.

## Features

- **Contact Reconciliation**: Automatically links contacts with shared email or phone number
- **Primary-Secondary Hierarchy**: Maintains oldest contact as primary, others as secondary
- **Smart Merging**: Converts primary contacts to secondary when multiple clusters need to merge
- **RESTful API**: Simple JSON-based POST endpoint

## Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma

## API Endpoint

### POST /identify

Identifies and consolidates contact information.

**Request Body:**
```json
{
  "email": "string (optional)",
  "phoneNumber": "string (optional)"
}
```

**Note**: At least one of `email` or `phoneNumber` must be provided.

**Response:**
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["primary@example.com", "secondary@example.com"],
    "phoneNumbers": ["123456", "789012"],
    "secondaryContactIds": [2, 3]
  }
}
```

**Response Fields:**
- `primaryContatctId`: ID of the primary contact
- `emails`: Array of all unique emails (primary contact's email listed first)
- `phoneNumbers`: Array of all unique phone numbers (primary contact's phone listed first)
- `secondaryContactIds`: Array of all secondary contact IDs linked to this primary

### Examples

**Example 1: New Contact**
```bash
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"doc@hillvalley.edu","phoneNumber":"555-1234"}'
```

Response:
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["doc@hillvalley.edu"],
    "phoneNumbers": ["555-1234"],
    "secondaryContactIds": []
  }
}
```

**Example 2: Linking Contacts**

First request:
```json
{"email":"lorraine@hillvalley.edu","phoneNumber":"123456"}
```

Second request (shares phone number):
```json
{"email":"mcfly@hillvalley.edu","phoneNumber":"123456"}
```

Response to second request:
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["lorraine@hillvalley.edu", "mcfly@hillvalley.edu"],
    "phoneNumbers": ["123456"],
    "secondaryContactIds": [2]
  }
}
```

## Local Development Setup

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd identityReconciliation
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and update the `DATABASE_URL` with your PostgreSQL credentials:
   ```
   DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/identity_reconciliation?schema=public"
   PORT=3000
   ```

4. **Set up the database**
   ```bash
   # Create the database
   createdb identity_reconciliation

   # Run migrations
   npm run prisma:migrate
   ```

5. **Generate Prisma Client**
   ```bash
   npm run prisma:generate
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

The server will start at `http://localhost:3000`

### Build for Production

```bash
npm run build
npm start
```

## Database Schema

### Contact Table

| Field | Type | Description |
|-------|------|-------------|
| id | Int | Auto-incrementing primary key |
| phoneNumber | String? | Phone number (optional) |
| email | String? | Email address (optional) |
| linkedId | Int? | ID of linked primary contact (null for primary contacts) |
| linkPrecedence | String | Either "primary" or "secondary" |
| createdAt | DateTime | Timestamp of creation |
| updatedAt | DateTime | Timestamp of last update |
| deletedAt | DateTime? | Soft delete timestamp (optional) |

**Indexes:**
- email
- phoneNumber
- linkedId

## How It Works

### Contact Linking Logic

1. **No Match Found**: Creates a new primary contact
2. **Partial Match**: If email OR phone matches an existing contact, creates a secondary contact linked to the primary
3. **Multiple Clusters**: If a request matches multiple separate primary contacts, the newer primary is converted to secondary and linked to the older one

### Primary Contact Rules

- The oldest contact in a cluster is always the primary
- All other contacts in the cluster are secondary
- Secondary contacts have their `linkedId` pointing to the primary contact's ID
- When two primary contacts need to merge, the newer one becomes secondary

## Deployment

### Deploying to Render.com

1. **Create a new Web Service** on [Render.com](https://render.com)

2. **Connect your GitHub repository**

3. **Configure the service:**
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment**: Node

4. **Add a PostgreSQL database:**
   - Create a new PostgreSQL database in Render
   - Link it to your web service
   - The `DATABASE_URL` environment variable will be automatically set

5. **Add environment variables:**
   - `PORT` is automatically set by Render
   - Ensure `DATABASE_URL` is connected from your Postgres instance

6. **Deploy!**

The service will automatically run migrations and start serving requests.

## Project Structure

```
identityReconciliation/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── routes/
│   │   └── identify.ts        # API route handler
│   ├── services/
│   │   └── contactService.ts  # Business logic
│   ├── utils/
│   │   └── prisma.ts          # Prisma client singleton
│   └── index.ts               # Application entry point
├── .env                       # Environment variables (not in repo)
├── .env.example               # Example environment variables
├── package.json
├── tsconfig.json
└── README.md
```

## Testing

You can test the API using curl, Postman, or any HTTP client:

```bash
# Health check
curl http://localhost:3000/health

# Identify contact
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","phoneNumber":"123456"}'
```

## Live Demo

**Hosted Endpoint**: [Will be added after deployment]

## Task Specification

This project implements the Bitespeed Backend Task for Identity Reconciliation.

Specification: [Bitespeed Backend Task](https://bitespeed.notion.site/Bitespeed-Backend-Task-Identity-Reconciliation-1fb21bb2a930802eb896d4409460375c)

## License

ISC
