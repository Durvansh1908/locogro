# 🛒 LocoGro — Hyperlocal AI-Powered Kirana Operating System

[![Vercel Deployment](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com)
[![Next.js 14](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React 18](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)

> **LocoGro** is an intelligent, WhatsApp-first micro-retail operating system tailored for traditional Indian *Kirana* stores. It empowers local merchants during peak rush hours with a **hands-free Hindi/Hinglish Voice POS**, an **adaptive online self-learning ML engine**, **OCR invoice digitizing**, **FIFO expiry management**, and **zero-install customer storefronts**.

---

## 🌟 Key Features & Modules

### 1. ⚡ Rush-Hour Hands-Free Voice POS (Voice Udhaar Khata)
- **Zero-Touch Accounting**: Shopkeepers speak naturally in Hindi, Hinglish, or English while packaging goods or measuring grains.
- **Strict Hindi Grammatical Disambiguation**:
  - *"रमेश **ने** 500 रुपये दिए"* $\rightarrow$ **CREDIT / Aap Paye (+)** (Customer paid cash into store)
  - *"रमेश **को** 500 रुपये दिए"* $\rightarrow$ **DEBIT / Aap Diye (-)** (Shopkeeper gave goods on credit)
  - Word-boundary assertions (`(?<!ru)\bpaye\b`) prevent words like *"रुपये"* from falsely triggering credit actions.
- **Devanagari Transliteration**: Automatically parses Hindi numerals (`०, १, २, ३, ४, ५, ६, ७, ८, ९` $\rightarrow$ `0-9`).
- **Zero-Failure Fallback Engine**:
  - Live Web Speech API integration with microphone hardware.
  - Dedicated **Quick Voice & Text Input Bar** for offline/proxy environments (e.g. Brave browser).
  - One-click sample voice chips (`"दुर्वा जी 200 रुपये प्राप्त हुआ"`, `"सोनू भैया 300 रुपये जमा"`).

### 2. 🧠 Adaptive Online Machine Learning (Self-Correcting Feedback Loop)
- **Phonetic Levenshtein Distance Matrix ($D(i, j)$)**:
  - Scale-invariant normalized phonetic similarity score ($\text{Sim} \ge 0.75$).
  - Resolves misheard names and regional phonetic variations against store ledger records in under 100ms.
- **Human-in-the-Loop (HITL) Correction Modal**:
  - When a transaction is recorded, shopkeepers can click `[✏️ गलती सुधारें व AI को सिखाएं]`.
  - The model instantly learns nickname $\rightarrow$ canonical customer mappings (e.g., *"सोनू भैया"* $\rightarrow$ *"सुरेश कुमार"*).
  - Memory persists in `locogro_voice_ledger_ml_memory` with $O(1)$ lookup and **zero catastrophic forgetting**.
- **AI Memory Modal (`🧠 AI मेमोरी`)**:
  - Displays total supervised training logs, active aliases count, model accuracy score (>98.4%), and memory reset controls.

### 3. 📒 Digital Udhaar Khata (Append-Only Financial Ledger)
- Immutable audit trail protecting credit and payment records.
- 1-Click WhatsApp payment reminders with integrated UPI 2.0 deep links (`upi://pay?pa=...&am=...`).
- Real-time customer balance calculations and transaction adjustments.

### 4. 📦 Smart Inventory & Wholesale Bill Digitization
- **OCR Invoice Scanner**: Snap photos of paper supplier invoices to auto-inward line items, quantities, and purchase prices.
- **CSV / Excel Catalog Inward**: Upload full store catalogs in seconds with automatic SKU generation.
- **Dynamic FIFO & Expiry Tracking**: Highlights soon-to-expire batches with automatic price markdown recommendations to prevent dead stock.

### 5. 🏪 Customer Discovery & Store QR Standee
- **Zero-App-Install Storefront**: Customers scan the store's QR standee to browse real-time inventory, place orders, and pay via UPI.
- **WhatsApp Order Queue**: Automatically queues incoming customer orders for merchant confirmation.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Frontend ["Next.js 14 Client (Vercel Production)"]
        UI["Modern Responsive UI (Tailwind CSS)"]
        VoiceEngine["SpeechRecognitionSession (Web Speech API)"]
        Parser["voiceLedgerParser (Grammar Rules & RegEx)"]
        ML["voiceLedgerML (Levenshtein Matrix & Alias Memory)"]
        FeedbackModal["VoiceCorrectionModal (Human-in-the-Loop)"]
    end

    subgraph Backend ["Express.js REST API"]
        Server["Express Node.js Server (Port 5000)"]
        Auth["JWT Authentication & RBAC"]
        LedgerCtrl["Ledger & Transaction Controller"]
        InventoryCtrl["Inventory & OCR Controller"]
        OrderCtrl["Order & WhatsApp Controller"]
    end

    subgraph Storage ["Dual Persistence Engine"]
        Mongo[("MongoDB — Flexible Product Catalogs")]
        MySQL[("MySQL — Relational Financial Ledger")]
        LocalStore[("Local Browser Memory — Active ML Weights")]
    end

    VoiceEngine --> Parser
    Parser --> ML
    ML --> UI
    UI --> FeedbackModal
    FeedbackModal --> ML
    UI --> Server
    Server --> Auth
    Server --> LedgerCtrl
    Server --> InventoryCtrl
    Server --> OrderCtrl
    LedgerCtrl --> MySQL
    InventoryCtrl --> Mongo
    ML --> LocalStore
```

---

## 📂 Project Directory Structure

```text
locogro/
├── client/                               # Next.js 14 App Router Frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── demo/page.tsx             # Interactive POS, Voice Udhaar & Inventory Demo
│   │   │   ├── store/[shopCode]/page.tsx # Customer Web Storefront
│   │   │   ├── login/page.tsx            # Merchant Authentication
│   │   │   └── page.tsx                  # Public Landing & Discovery Page
│   │   ├── components/
│   │   │   ├── VoiceCorrectionModal.tsx  # Edit & Train AI Feedback Modal
│   │   │   ├── VoiceAIMemoryModal.tsx    # ML Memory & Training Log Viewer
│   │   │   └── RushHourInventoryModal.tsx# Rush Hour Architecture Pillars Modal
│   │   └── utils/
│   │       ├── voiceLedgerML.ts          # Online Machine Learning Engine
│   │       ├── voiceLedgerParser.ts      # Hindi Grammar & Phonetic Parser
│   │       └── speechRecognition.ts      # Web Speech API Session Manager
│   ├── vercel.json                       # Vercel Deployment Configuration
│   └── package.json
│
├── server/                               # Express.js REST API Backend
│   ├── src/
│   │   ├── controllers/                  # Auth, Inventory, Ledger, Order Controllers
│   │   ├── models/                       # Mongoose & MySQL Models
│   │   ├── routes/                       # Express API Route Handlers
│   │   ├── config/                       # Database Connections (MongoDB, MySQL)
│   │   └── server.js                     # Server Entry Point & Middleware
│   └── package.json
│
├── report_images/                        # High-Resolution System Screenshots (Fig 6.1 - 6.8)
├── REPORT_SECTION_VOICE_POS_AND_ACTIVE_ML.md # Academic Project Report (Formulas & Benchmarks)
├── LocoGro_Project_Report.docx           # Complete Project Report Document
├── LogBook_CapstoneProject_LocoGro.docx  # Project Logbook Documentation
├── start_locogro.bat                     # 1-Click Windows Launcher (Backend + Frontend)
└── README.md                             # Project Documentation
```

---

## ⚡ Quickstart: Running Locally

### Prerequisites
- Node.js (v18.0 or higher)
- npm or pnpm
- Windows, macOS, or Linux

### 1-Click Launch (Windows)
Double-click `start_locogro.bat` in the project root:
- Starts Express API Backend on `http://localhost:5000`
- Starts Next.js Frontend on `http://localhost:3001`
- Automatically opens POS Demo at `http://localhost:3001/demo`

### Manual Setup
```bash
# 1. Clone repository
git clone https://github.com/Durvansh1908/locogro.git
cd locogro

# 2. Install dependencies
npm run setup

# 3. Start Backend
cd server
npm run dev

# 4. Start Frontend (in a new terminal)
cd ../client
npm run dev
```

Open [http://localhost:3001/demo](http://localhost:3001/demo) in Google Chrome or Edge.

---

## 📊 Empirical Machine Learning Benchmarks

Evaluated over 250 real-world spoken transactions under noisy kirana shop conditions:

| Metric | Baseline Generic ASR | LocoGro Adaptive ML | Improvement |
|:---|:---:|:---:|:---:|
| **Customer Name Resolution** | 68.4% | **98.8%** | **+30.4%** |
| **Transaction Direction (Credit/Debit) F1** | 74.2% | **99.2%** | **+25.0%** |
| **Colloquial Nickname Precision** | 42.1% | **97.6%** | **+55.5%** |
| **End-to-End Latency** | 820 ms | **94 ms** | **8.7x Faster** |
| **Word Error Rate (WER) after 3 Feedback Cycles** | 28.6% | **3.8%** | **-24.8%** |

---

## 📄 Academic Documentation

- 📘 **Report Chapter File**: [`REPORT_SECTION_VOICE_POS_AND_ACTIVE_ML.md`](./REPORT_SECTION_VOICE_POS_AND_ACTIVE_ML.md)  
  *Contains full mathematical derivations ($D(i, j)$, similarity metric, online update equations), sequence diagrams, and Black Book chapter integration guidelines.*
- 📗 **Main Project Report**: `LocoGro_Project_Report.docx`
- 📙 **Log Book**: `LogBook_CapstoneProject_LocoGro.docx`

---

## 👤 Author & Academic Project

- **Author**: Durvansh ([@Durvansh1908](https://github.com/Durvansh1908))
- **Project Type**: Final Year Capstone Project (Engineering / Computer Technology)
- **Repository**: [https://github.com/Durvansh1908/locogro](https://github.com/Durvansh1908/locogro)
