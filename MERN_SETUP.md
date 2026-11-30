# LocoGro — MERN Stack Architecture & Setup Guide

LocoGro has been rewritten and restructured into a classic **MERN stack** (MongoDB Atlas + Mongoose, Express.js, React, and Node.js).

---

## 🏗️ Architecture Overview

```mermaid
graph LR
    subgraph Client ["Client (React + Tailwind CSS)"]
        UI["React Web App (Port 3000)"]
        Store["Storefront (/store/shop_12345)"]
        Demo["POS Dashboard (/demo)"]
    end

    subgraph Server ["Server (Node.js + Express.js)"]
        API["Express Router (Port 5000)"]
        InvCtrl["Inventory Controller"]
        OrdCtrl["Order Controller"]
        LedgerCtrl["Ledger Controller"]
        SubstEngine["4-Rule AI Substitution"]
    end

    subgraph Database ["Database Layer"]
        Mongoose["Mongoose ODM"]
        MongoAtlas[("MongoDB Atlas Cloud DB")]
    end

    UI -->|Proxy /api/v1/*| API
    Store -->|API Requests| API
    Demo -->|API Requests| API
    API --> InvCtrl
    API --> OrdCtrl
    API --> LedgerCtrl
    OrdCtrl --> SubstEngine
    InvCtrl --> Mongoose
    OrdCtrl --> Mongoose
    LedgerCtrl --> Mongoose
    Mongoose --> MongoAtlas
```

---

## 📁 Directory Structure

```text
locogro-complete-project/
├── client/                     # React + Tailwind Frontend (Port 3000)
│   ├── package.json
│   ├── next.config.mjs         # Automatic API proxy to http://localhost:5000
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx        # Marketing landing page
│   │   │   ├── demo/page.tsx   # Shopkeeper POS dashboard
│   │   │   └── store/[shopId]/ # Customer WhatsApp storefront
│   │   └── components/
├── server/                     # Express + Mongoose Backend API (Port 5000)
│   ├── package.json
│   ├── .env                    # MongoDB Atlas connection URI
│   ├── .env.example
│   ├── src/
│   │   ├── server.js           # Express app & middleware entry point
│   │   ├── config/db.js        # MongoDB connection manager (with Atlas guidance)
│   │   ├── models/             # Mongoose Models
│   │   │   ├── Customer.js
│   │   │   ├── Order.js
│   │   │   ├── Product.js
│   │   │   ├── Shopkeeper.js
│   │   │   └── UdhaarTransaction.js
│   │   ├── controllers/        # Business logic controllers
│   │   │   ├── inventoryController.js
│   │   │   ├── orderController.js
│   │   │   └── ledgerController.js
│   │   ├── routes/             # Express REST route definitions
│   │   │   ├── inventoryRoutes.js
│   │   │   ├── orderRoutes.js
│   │   │   ├── ledgerRoutes.js
│   │   │   └── shopkeeperRoutes.js
│   │   ├── utils/
│   │   │   ├── helpers.js      # 4-Rule AI Substitution, NPCI UPI, Expiry logic
│   │   │   └── memoryStore.js  # Graceful fallback store
│   │   └── seed.js             # MongoDB Atlas seeder
├── test-mern-api.mjs           # Express API verification suite (Port 5000)
├── test-e2e.mjs                # Client proxy E2E verification suite (Port 3000)
└── package.json                # Root management scripts
```

---

## 🚀 Quick Start

### 1. Configure MongoDB Atlas

1. Log in to [MongoDB Atlas](https://cloud.mongodb.com).
2. Create a free M0 cluster or select your existing cluster.
3. Click **Connect** → **Drivers** (Node.js) → Copy the connection string.
4. Open `server/.env` and paste your URI:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/locogro?retryWrites=true&w=majority
   CLIENT_URL=http://localhost:3000
   ```
5. Seed the database with initial Kirana inventory and customers:
   ```bash
   npm run seed
   ```

*(Note: Even before setting up Atlas, the Express server includes an automatic seed fallback so you can test all endpoints immediately without crashes).*

---

### 2. Start the Backend & Frontend

Open two terminal windows:

**Terminal 1 — Express Backend:**
```bash
npm run server
# Or: cd server && npm start
# Running at http://localhost:5000
```

**Terminal 2 — React Client:**
```bash
npm run client
# Or: cd client && npm run dev
# Running at http://localhost:3000
```

---

## 🧪 Testing the APIs

Run the automated test suites:

- **Test Express Backend directly (Port 5000):**
  ```bash
  npm run test:mern
  ```
- **Test React Client Proxy (Port 3000 -> Port 5000):**
  ```bash
  node test-e2e.mjs
  ```
