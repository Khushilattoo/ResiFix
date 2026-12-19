# Resifix

**Simplifying Resident Management.**

Resifix is a full-stack resident management and complaint resolution system built using the MERN stack. It provides a centralized platform for residents to report issues, track complaints, and receive announcements, while administrators can efficiently manage residents and resolve complaints.

The system integrates AI-powered complaint classification to automatically identify complaint categories and prioritize issues based on urgency.

## Features

### Resident

- Secure registration and login
- Personalized dashboard
- Submit and track complaints
- Search and filter complaint history
- View complaint status and resolution remarks
- View society announcements
- Manage personal profile

### Administrator

- Dedicated admin dashboard
- View and manage registered residents
- Manage and prioritize complaints
- Update complaint status, category, and priority
- Add resolution remarks
- Create, edit, and delete announcements
- View real-time database-driven statistics

### AI Integration

- Automatic complaint classification
- Urgency detection based on complaint descriptions
- Keyword-based fallback when the AI service is unavailable
- Manual correction of AI-generated classifications

## Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Vite | Frontend build tool |
| CSS | Styling and responsive design |
| React Router | Client-side navigation |
| Axios | API communication |
| Lucide React | Interface icons |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MongoDB | Database |
| Mongoose | Database modeling |
| JWT | Authentication |
| bcryptjs | Password hashing |
| AI API | Complaint classification |

## System Architecture

```text
React Frontend
      |
      | HTTP / REST API
      |
Express.js + Node.js
      |
      |---- JWT Authentication
      |---- Role-Based Authorization
      |---- AI Classification Service
      |
   MongoDB
```

The frontend communicates with the backend through REST APIs. The backend handles authentication, authorization, complaint classification, and database operations.

## Complaint Classification

Complaints are automatically categorized into one of the following types:

- Water
- Electricity
- Cleaning
- Internet
- Maintenance
- Security
- Other

Each complaint is assigned a priority based on its urgency.

| Complaint | Category | Example Priority |
|---|---|---|
| Water leakage | Water | Medium |
| Exposed electrical wiring | Electricity | High |
| Dirty corridor | Cleaning | Low |
| Wi-Fi not working | Internet | Medium |
| Broken door lock | Security | High |

### Complaint Lifecycle

```text
Complaint Submitted
        |
Automatic Classification
        |
      Pending
        |
    In Progress
        |
     Resolved
```

## Project Structure

```text
Resifix/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── main.jsx
│   │   └── style.css
│   ├── .env.example
│   ├── index.html
│   └── package.json
│
├── server/
│   ├── config/
│   │   └── db.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── roleMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Complaint.js
│   │   └── Announcement.js
│   ├── scripts/
│   │   └── seedAdmin.js
│   ├── services/
│   │   └── aiService.js
│   ├── utils/
│   │   └── classifyComplaint.js
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- Node.js 20 or later
- npm
- MongoDB Community Server or MongoDB Atlas
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Khushilattoo/ResiFix.git
cd ResiFix
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the `server` directory using `.env.example` as a template.

### 4. Live Demo

[Open ResiFix](https://resifix-web.onrender.com/login) · [Original sign-in link](https://resifix-hhsx.onrender.com/login)

The static site displays the sign-in form while the API starts. The first sign-in after inactivity may take longer. The two sites maintain separate sessions.
