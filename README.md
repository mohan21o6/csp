# StagniSafe (స్టాగ్నిసేఫ్ / स्टैग्नीसेफ)
## Complete Community Stagnant Water Reporting & Municipal Management System
> **“Clean Communities • Healthy Tomorrow”**

StagniSafe is a full-stack, civic-tech web application that empowers citizens to report stagnant water, road waterlogging, blocked drainage culverts, and mosquito breeding sites. The platform connects reports directly to Ward Officers, Municipal Sanitary Inspectors, and District Collectors with automated vector-risk priority scoring, interactive geolocation mapping, and transparent public resolution timelines.

---

## 🎨 Visual Identity & Color Palette
In strict adherence to the project specification, StagniSafe utilizes the designated civic color palette:
* **Primary Canvas Background (Cream):** `#FAF3E0`
* **Primary Action / Headers / Accents (Forest Green):** `#2D6A4F`
* **Deep Forest Green:** `#1B4332`
* **Mint / Leaf Accents:** `#52B788`, `#40916C`, `#D8F3DC`
* **Card Canvas:** `#FFFFFF` and soft tinted `#FFFDF9`
* **Status Accents:** Pending (`#D97706`), Verified (`#2563EB`), In Progress (`#4F46E5`), Resolved (`#2D6A4F`), Critical (`#DC2626`)
* **Typography:** Professional Google Fonts (*Poppins* headings, *Inter* UI body)
* **Logo:** Custom SVG water-drop with embedded leaf motif representing water purification and healthy communities.

---

## 🏛️ Application Architecture & Screens

1. **Page A — Homepage (`/`)**
   - Panel 1 matching layout with civic status badge.
   - Hero headline: *"Stop Stagnant Water, Build a Healthier Community"*.
   - Primary action buttons: **Report an Issue** and **View Reports**.
   - Vector control banner: *🦟 Stop Mosquito Breeding • Prevent Dengue & Malaria*.
   - 4 Icon-based feature highlights: *Report with Ease*, *See on Map*, *Connected to Municipality & Collectors*, *Cleaner, Healthier Communities*.
   - Real-time impact counters calculated dynamically from the live database.
   - 4-step *How It Works* workflow.
   - Recent community reports feed with status and priority badges.
   - Actionable mosquito breeding prevention cards & interactive FAQ accordion.
   - Civic footer with emergency toll-free helpline (`1800-425-0012`).

2. **Page B — Report Stagnant Water Issue (`/report`)**
   - Panel 2 matching civic intake form.
   - Administrative jurisdiction hierarchy: State, District, Municipality, Ward.
   - Interactive Leaflet map picker with draggable marker, map-click geocoding, and explicit permission-based GPS detection (`LocateFixed`).
   - Dynamic Smart Priority Engine: computes suggested priority (Low, Medium, High, Critical) based on category, depth, standing duration, and proximity to sensitive zones (schools, hospitals, public markets).
   - Multi-image photo upload (JPG, PNG, WebP) with client-side preview and remove action.
   - Anonymous reporting toggle (shields reporter details from public display).
   - Citizen consent acknowledgment.
   - Confetti celebration upon submission with printable/shareable Civic Acknowledgment Receipt.

3. **Page C — Track Reports & Geolocation Map (`/track`)**
   - Panel 3 matching two-part desktop split view (interactive map + scrollable report cards).
   - Custom colored Leaflet SVG map pins denoting status (Amber for Pending, Blue for Verified, Indigo for In Progress, Forest Green for Resolved).
   - Interactive pin popups with issue category, locality, priority badge, and direct timeline link.
   - Multi-criteria filter bar: Search keyword, Category, Status, Ward, and Priority.
   - Responsive view switcher: *Split View*, *Map Only*, or *List Only*.

4. **Page D — Municipality & Collector Administration Dashboard (`/dashboard`)**
   - Panel 4 matching authority administration console.
   - Real-time database metrics: Total, Pending, In Progress, Resolved, Overdue (>48h SLA), and Critical hotspot counts.
   - Interactive analytics: Category breakdown percentage bars, Ward-wise problem distribution, and Recurring Problem Hotspots.
   - Comprehensive reports queue management table with search, ward filter, and status filter.
   - Action modal for authorized staff:
     - **Verify:** On-site inspection verification and priority override.
     - **Assign:** Route to municipal department (Sanitation, Drainage, Dewatering, Health) and field inspector.
     - **Update Status:** Change workflow state with public status updates.
     - **Resolve:** Record corrective action notes and upload before/after proof photos.
     - **Escalate:** Forward high-risk overdue issues to Municipal Commissioner or District Collector.
     - **Duplicate:** Merge reports with reference to parent report ID.
   - One-click CSV Export for municipal records.
   - Government & Gateway Integrations tab with delivery logs.

5. **Page E — Report Details & Chronological Timeline (`/report/:id`)**
   - Detailed public timeline tracking every event from submission to resolution.
   - Before & after resolution proof comparison.
   - Mini Leaflet map pin with coordinates.
   - Internal staff confidential notes visible only to logged-in officers.

6. **Page F — Authentication & Role-Based Access Control (`/my-reports`)**
   - Secure JWT-based authentication with bcrypt password hashing.
   - Citizen registration and personal report tracking.
   - Pre-configured one-click role switcher in auth modal for instant evaluation.

7. **Multilingual Architecture (`/i18n`)**
   - Full native translations for **English (`en`)**, **Telugu (`te` - తెలుగు)**, and **Hindi (`hi` - हिंदी)**.
   - Extensible dictionary structure for additional languages (Tamil, Kannada, Marathi, etc.).
   - Header language selector updates the entire UI without resetting form inputs.

---

## 🚀 Exact Local URLs

| Service | Local URL | Description |
| :--- | :--- | :--- |
| **Frontend Web App** | `http://localhost:5173` | React + Vite civic reporting interface |
| **Backend Health Check** | `http://localhost:8000/api/health` | FastAPI health status endpoint |
| **API Interactive Docs** | `http://localhost:8000/docs` | Swagger UI with OpenAPI specification |
| **Alternative API Docs** | `http://localhost:8000/redoc` | ReDoc API documentation |

---

## 👥 Fictional Demo Accounts (For Testing & Review)

All demo accounts use the standard password: `Password123!`

| Role | Email / Login | Ward / Jurisdiction | Responsibilities |
| :--- | :--- | :--- | :--- |
| **Citizen** | `citizen@stagnisafe.org` | Citizen User | Submits reports, tracks personal issues |
| **Ward Officer** | `ward.officer@stagnisafe.org` | Ward 12 (Banjara Hills) | Verifies on-site, dispatches teams, uploads proof |
| **Municipal Admin** | `municipal.admin@stagnisafe.org` | GHMC Sanitation Wing | Oversees all wards, department routing, SLA monitoring |
| **District Collector** | `collector@stagnisafe.org` | Hyderabad District | High-level hotspot oversight, rapid escalation review |
| **System Admin** | `admin@stagnisafe.org` | Platform Admin | System audits, integration adapters, user management |

*Note: You can also use the one-click "Quick Role Switcher" in the Login dialog to switch between these roles instantly without retyping credentials.*

---

## 🛠️ Step-by-Step Local Setup Instructions (Windows)

### Prerequisites
* **Node.js** v18+ and **npm**
* **Python** 3.11+ (Python 3.12, 3.13, or 3.14)

### 1. Backend Setup & Run

Open a terminal in the project root (`c:\Users\MERENA ALUGU\Desktop\ROHAN\csi`):

```powershell
# 1. Activate the Python virtual environment
.\.venv\Scripts\Activate.ps1

# 2. Change into the backend directory
cd backend

# 3. Start the FastAPI development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
*The database (`stagni_safe.db`) is automatically initialized and seeded with 8 realistic demo reports, 4 municipal departments, and 5 demo administrative users upon first run!*

### 2. Frontend Setup & Run

Open a second terminal in the project root:

```powershell
# 1. Change into the frontend directory
cd frontend

# 2. Start the Vite development server
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.

---

## 🧪 Running Automated Tests

### Backend Test Suite (Pytest)
Tests cover health check, authentication, registration, citizen report submission, validation, admin status transitions, priority scoring, audit logging, and statistics:

```powershell
cd backend
..\.venv\Scripts\pytest.exe tests -v
```
*(Result: 10/10 tests passing)*

### Frontend Test Suite (Vitest)
Tests verify multilingual dictionary completeness across English, Telugu, and Hindi, as well as color tokens and core components:

```powershell
cd frontend
npm test
```
*(Result: 3/3 tests passing)*

---

## 🌐 Adding New Languages

To add support for a new language (e.g., Tamil `ta` or Kannada `kn`):
1. Create a new dictionary file in `frontend/src/i18n/translations/ta.js`.
2. Translate the keys using the structure established in `en.js`.
3. Import the file in `frontend/src/i18n/LanguageContext.jsx` and register the language in `SUPPORTED_LANGUAGES`.

---

## 🏛️ Government Portal & Gateway Connectivity

StagniSafe is built with an abstraction layer for municipal integration:
* **PGRS API (Telangana/NIC):** Configured adapter in `backend/app/api/integrations.py`.
* **SMS Gateway (CDAC/NIC):** Built-in logging with simulated webhook delivery.
* **Fallback Behavior:** If no external government API credentials are provided, StagniSafe functions autonomously using its internal database, role assignments, audit logs, and in-app notification center.

---

## 🐳 Docker Deployment

To launch both frontend and backend in isolated containers:

```powershell
docker compose up --build
```
This serves the frontend at `http://localhost:5173` and backend at `http://localhost:8000`.

---
*StagniSafe — Clean Communities • Healthy Tomorrow*
