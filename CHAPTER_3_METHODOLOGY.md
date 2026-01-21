# CHAPTER 3: METHODOLOGY

## 3.1 Introduction

This chapter presents the methodology employed in the development of the Smart Hostel Power Management Application. The chapter outlines the systematic approach used to design, develop, and implement the system, including the software development methodology, system analysis, system design, technology selection, and implementation strategy. The methodology ensures that the project objectives are achieved systematically and the final system meets all functional and non-functional requirements.

The development of this project follows an iterative and incremental approach, allowing for continuous refinement based on testing and user feedback. This chapter is structured to provide a comprehensive understanding of the processes involved in transforming the conceptual design into a functional application.

---

## 3.2 Project Framework

### 3.2.1 Software Development Life Cycle (SDLC)

This project adopts the **Agile Iterative Development Methodology** for the following reasons:

**Justification for Agile Methodology:**
1. **Flexibility**: Allows for changes in requirements during development based on testing and feedback
2. **Incremental Delivery**: Features can be developed and tested in sprints, ensuring continuous progress
3. **Risk Mitigation**: Early detection of issues through iterative testing cycles
4. **User Feedback Integration**: Continuous stakeholder involvement ensures the system meets actual needs
5. **Rapid Prototyping**: Quick development of working prototypes for early validation

**Development Phases:**

**Phase 1: Planning and Analysis (Week 1-2)**
- Project scope definition
- Requirements gathering
- Feasibility study
- Resource planning

**Phase 2: System Design (Week 3-4)**
- System architecture design
- Database design
- UI/UX wireframing
- API integration planning

**Phase 3: Development - Sprint 1 (Week 5-6)**
- Firebase setup and configuration
- User authentication implementation
- Basic UI components development

**Phase 4: Development - Sprint 2 (Week 7-8)**
- Tuya IoT integration
- Device management module
- Proxy server implementation

**Phase 5: Development - Sprint 3 (Week 9-10)**
- Dashboard development (User, Admin, HR)
- Real-time monitoring features
- Alert system implementation

**Phase 6: Development - Sprint 4 (Week 11-12)**
- Reporting module
- Admin management features
- UI/UX refinement

**Phase 7: Testing and Refinement (Week 13-14)**
- Comprehensive testing
- Bug fixing
- Performance optimization

**Phase 8: Deployment and Documentation (Week 15-16)**
- System deployment
- User documentation
- Final testing and handover

### 3.2.2 Project Planning

**Project Timeline**

A Gantt chart illustrating the project timeline is shown in Figure 3.1 [Insert Gantt chart here]. The project is planned to be completed within 16 weeks, with clear milestones at the end of each phase.

**Resource Allocation:**

| Resource Type | Description | Quantity |
|--------------|-------------|----------|
| Hardware | Development Computer (Laptop/PC) | 1 |
| | Tuya Smart Plugs | 3-5 units |
| | Testing Mobile Devices | 2-3 devices |
| Software | Visual Studio Code | 1 license |
| | Firebase (Spark/Blaze Plan) | 1 account |
| | Tuya IoT Platform | 1 developer account |
| | Node.js Runtime | Latest LTS |
| | Git Version Control | Free |
| Cloud Services | Firebase Hosting | As needed |
| | Firebase Firestore Database | As needed |
| | Firebase Authentication | As needed |
| | Proxy Server Hosting | 1 instance |
| Human Resources | Developer/Researcher | 1 person |
| | Project Supervisor | 1 person |
| | Test Users | 10-15 people |

**Risk Assessment and Mitigation:**

| Risk | Impact | Probability | Mitigation Strategy |
|------|--------|-------------|---------------------|
| Tuya API integration complexity | High | Medium | Thorough API documentation study, proxy server implementation, early testing |
| CORS issues in web deployment | High | High | Implement dedicated proxy server, test early in development |
| Firebase quota limitations | Medium | Low | Monitor usage, upgrade plan if needed, optimize queries |
| Smart plug device compatibility | Medium | Medium | Test with multiple device models, maintain device compatibility list |
| Authentication security vulnerabilities | High | Low | Implement Firebase security rules, follow security best practices |
| Real-time synchronization delays | Medium | Medium | Optimize database queries, implement efficient listeners |
| Project timeline delays | Medium | Medium | Buffer time in schedule, prioritize core features |
| User acceptance issues | Medium | Low | Conduct regular user testing, incorporate feedback iteratively |

---

## 3.3 System Analysis

### 3.3.1 Requirements Analysis

**Functional Requirements:**

**FR1: User Authentication and Authorization**
- FR1.1: System shall allow users to register with email and password
- FR1.2: System shall authenticate users before granting access
- FR1.3: System shall support three user roles: Admin, HR Staff, and Regular User
- FR1.4: System shall allow users to reset forgotten passwords
- FR1.5: System shall allow users to update their profile information
- FR1.6: System shall maintain secure session management

**FR2: Device Management**
- FR2.1: System shall allow linking of Tuya smart plugs to user accounts
- FR2.2: System shall display all linked devices with their current status
- FR2.3: System shall allow users to assign devices to specific rooms/locations
- FR2.4: Admin shall be able to view and manage all devices in the system
- FR2.5: System shall support device unlinking and removal
- FR2.6: System shall store device metadata (name, location, user assignment)

**FR3: Real-time Device Control**
- FR3.1: System shall allow users to turn devices ON/OFF remotely
- FR3.2: System shall provide real-time status updates of devices
- FR3.3: System shall display device power consumption data (if available)
- FR3.4: System shall show connection status of each device
- FR3.5: System shall provide immediate feedback on control actions
- FR3.6: System shall handle control failures with appropriate error messages

**FR4: Dashboard and Monitoring**
- FR4.1: User dashboard shall display all devices assigned to the user
- FR4.2: Admin dashboard shall provide overview of all users and devices
- FR4.3: HR dashboard shall display relevant statistics and metrics
- FR4.4: Dashboard shall show real-time device status with visual indicators
- FR4.5: Dashboard shall display recent activity and alerts
- FR4.6: Dashboard shall provide quick access to common actions

**FR5: Alerts and Notifications**
- FR5.1: System shall generate alerts for unusual device activity
- FR5.2: System shall display alerts on the alerts screen
- FR5.3: System shall maintain alert history
- FR5.4: System shall allow users to acknowledge alerts
- FR5.5: Admin shall receive notifications for critical system events

**FR6: Reporting**
- FR6.1: System shall generate usage reports
- FR6.2: System shall provide device activity logs
- FR6.3: Reports shall be filterable by date range, user, or device
- FR6.4: System shall support exporting reports in common formats
- FR6.5: Admin shall access comprehensive system reports

**FR7: Administrative Functions**
- FR7.1: Admin shall manage user accounts (create, edit, delete, block)
- FR7.2: Admin shall manage room/block assignments
- FR7.3: Admin shall view comprehensive system logs
- FR7.4: Admin shall configure system settings
- FR7.5: Admin shall manage device assignments across users

**Non-Functional Requirements:**

**NFR1: Performance**
- NFR1.1: System shall respond to user actions within 2 seconds
- NFR1.2: Device status updates shall be reflected in real-time (< 3 seconds)
- NFR1.3: System shall support at least 50 concurrent users
- NFR1.4: Database queries shall execute in less than 1 second
- NFR1.5: Application shall load initial screen within 3 seconds

**NFR2: Security**
- NFR2.1: All user passwords shall be encrypted using industry-standard algorithms
- NFR2.2: API keys and credentials shall be stored securely (environment variables)
- NFR2.3: System shall implement HTTPS for all communications
- NFR2.4: System shall validate all user inputs to prevent injection attacks
- NFR2.5: Session tokens shall expire after 24 hours of inactivity
- NFR2.6: Database access shall be restricted by role-based security rules

**NFR3: Usability**
- NFR3.1: User interface shall be intuitive and require minimal training
- NFR3.2: System shall be responsive and work on mobile devices (320px+)
- NFR3.3: System shall provide clear error messages and feedback
- NFR3.4: Navigation shall be consistent across all screens
- NFR3.5: System shall support both light and dark themes (optional)

**NFR4: Reliability**
- NFR4.1: System shall have 99% uptime
- NFR4.2: System shall handle errors gracefully without crashing
- NFR4.3: Database operations shall be transactional to ensure data integrity
- NFR4.4: System shall implement automatic retry for failed API calls
- NFR4.5: System shall maintain data consistency across all modules

**NFR5: Maintainability**
- NFR5.1: Code shall follow TypeScript best practices and style guidelines
- NFR5.2: System shall use modular architecture for easy updates
- NFR5.3: Code shall be well-documented with inline comments
- NFR5.4: System shall use version control (Git)
- NFR5.5: Configuration shall be externalized for easy deployment

**NFR6: Scalability**
- NFR6.1: System architecture shall support horizontal scaling
- NFR6.2: Database structure shall accommodate growing data volumes
- NFR6.3: System shall support addition of new device types
- NFR6.4: API integration shall be modular for easy extension

### 3.3.2 Feasibility Study

**Technical Feasibility:**

The technical feasibility analysis examines whether the required technology and expertise are available to develop the system.

- **Frontend Development**: React with TypeScript is a mature and well-documented framework with extensive community support. The developer has sufficient knowledge in modern JavaScript/TypeScript development.

- **Backend Infrastructure**: Firebase provides a comprehensive Backend-as-a-Service (BaaS) solution that eliminates the need for complex server management. Firebase Authentication, Firestore, and Cloud Functions are proven technologies used by millions of applications.

- **IoT Integration**: Tuya IoT Platform provides robust APIs for smart device control. The platform is industry-standard with comprehensive documentation and developer support.

- **CORS Handling**: Implementing a Node.js proxy server to handle CORS restrictions is a standard practice with proven solutions available.

**Conclusion**: The project is technically feasible with available technologies and expertise.

**Economic Feasibility:**

The economic feasibility evaluates the cost-effectiveness of the project.

**Development Costs:**
| Item | Cost (RM) |
|------|-----------|
| Development Computer (existing) | 0 |
| Tuya Smart Plugs (3 units @ RM30) | 90 |
| Firebase Spark Plan (Free Tier) | 0 |
| Proxy Server Hosting (Render/Heroku free tier) | 0 |
| Domain Name (optional) | 50 |
| Total Development Cost | 140 |

**Operational Costs (Monthly):**
| Item | Cost (RM) |
|------|-----------|
| Firebase Usage (estimated for small scale) | 0-50 |
| Proxy Server Hosting (if scaled) | 0-100 |
| Total Monthly Cost | 0-150 |

**Expected Benefits:**
- Energy cost savings through better monitoring
- Improved operational efficiency for hostel management
- Reduced manual intervention in device management
- Enhanced security and control
- Scalable solution for future expansion

**Conclusion**: The project is economically feasible with minimal investment and significant potential benefits.

**Operational Feasibility:**

Operational feasibility assesses whether the system will be used effectively by the target users.

- **User Acceptance**: The system provides clear benefits to hostel residents (convenience, control) and management (monitoring, efficiency), increasing likelihood of adoption.

- **Ease of Use**: Modern, mobile-responsive interface with intuitive navigation ensures users of varying technical skills can operate the system.

- **Training Requirements**: Minimal training required due to user-friendly design. Quick-start guides and tooltips can facilitate adoption.

- **Integration with Existing Processes**: The system complements existing hostel management processes without requiring major procedural changes.

- **Support and Maintenance**: React and Firebase have extensive documentation and community support, ensuring long-term maintainability.

**Conclusion**: The system is operationally feasible and likely to be adopted by users.

**Schedule Feasibility:**

Schedule feasibility determines if the project can be completed within the given timeframe.

- **Project Duration**: 16 weeks
- **Available Time**: Matches typical academic semester timeline
- **Complexity**: Moderate complexity suitable for bachelor's final year project
- **Development Approach**: Agile methodology allows for flexible timeline management
- **Risk Buffer**: Schedule includes buffer time for unexpected challenges
- **Milestone-based Progress**: Clear milestones enable progress tracking and early detection of delays

**Conclusion**: The project is schedule-feasible and can be completed within the academic timeframe.

---

## 3.4 System Design

### 3.4.1 System Architecture

The Smart Hostel Power Management Application follows a **three-tier client-server architecture** with cloud-based backend services.

**Architecture Components:**

**1. Presentation Layer (Client-Side)**
- React-based web application
- Responsive user interface
- Component-based architecture
- State management using React Context API
- Client-side routing

**2. Application Layer (Business Logic)**
- Firebase Cloud Functions (serverless)
- Node.js Proxy Server
- Business logic processing
- API integration orchestration
- Authentication middleware

**3. Data Layer (Backend Services)**
- Firebase Authentication (user management)
- Firebase Firestore (NoSQL database)
- Tuya IoT Cloud Platform (device management)
- Real-time data synchronization

**System Architecture Diagram:**

```
┌─────────────────────────────────────────────────────────────┐
│                     PRESENTATION LAYER                       │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         React Web Application (Frontend)             │   │
│  │  - React Components                                  │   │
│  │  - TypeScript                                        │   │
│  │  - Vite Build Tool                                   │   │
│  │  - shadcn/ui Components                              │   │
│  └─────────────────────────────────────────────────────┘   │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        │ HTTPS/WebSocket
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    APPLICATION LAYER                         │
│  ┌──────────────────┐          ┌──────────────────┐         │
│  │ Node.js Proxy    │          │ Firebase Cloud   │         │
│  │ Server           │◄────────►│ Functions        │         │
│  │ - CORS Handling  │          │ - Business Logic │         │
│  │ - API Gateway    │          │ - Serverless     │         │
│  └──────────────────┘          └──────────────────┘         │
└───────────┬────────────────────────────┬────────────────────┘
            │                            │
            │                            │
            ▼                            ▼
┌─────────────────────┐      ┌─────────────────────────────┐
│   Tuya IoT Cloud    │      │        DATA LAYER           │
│   Platform          │      │  ┌────────────────────────┐ │
│   - Device Control  │      │  │ Firebase Authentication │ │
│   - Device Status   │      │  └────────────────────────┘ │
│   - IoT Services    │      │  ┌────────────────────────┐ │
└─────────────────────┘      │  │ Firebase Firestore DB  │ │
                             │  │ - Users Collection     │ │
                             │  │ - Devices Collection   │ │
                             │  │ - Rooms Collection     │ │
                             │  │ - Logs Collection      │ │
                             │  │ - Alerts Collection    │ │
                             │  └────────────────────────┘ │
                             └─────────────────────────────┘
            │
            ▼
┌─────────────────────┐
│  Tuya Smart Plugs   │
│  (Physical Devices) │
└─────────────────────┘
```

**Figure 3.1**: System Architecture Diagram

**Component Interactions:**

1. **User ↔ Frontend**: Users interact with the React application through web browsers
2. **Frontend ↔ Firebase**: Direct communication for authentication and database operations
3. **Frontend ↔ Proxy Server**: Tuya API calls routed through proxy to handle CORS
4. **Proxy Server ↔ Tuya Cloud**: Proxy forwards requests to Tuya IoT platform
5. **Firebase ↔ Tuya**: Cloud functions may synchronize data between services
6. **Tuya Cloud ↔ Smart Plugs**: Cloud platform communicates with physical devices

### 3.4.2 Database Design

The application uses **Firebase Firestore**, a NoSQL document-oriented database. The database structure is designed for scalability, real-time synchronization, and efficient querying.

**Entity Relationship Diagram:**

```
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│    Users     │         │   Devices    │         │    Rooms     │
├──────────────┤         ├──────────────┤         ├──────────────┤
│ uid (PK)     │1      * │ deviceId(PK) │ *     1 │ roomId (PK)  │
│ email        │◄────────┤ userId (FK)  │────────►│ roomName     │
│ name         │         │ roomId (FK)  │         │ blockName    │
│ role         │         │ deviceName   │         │ floor        │
│ phoneNumber  │         │ status       │         │ capacity     │
│ blockName    │         │ isOnline     │         └──────────────┘
│ roomNumber   │         │ localKey     │                 │
│ createdAt    │         │ createdAt    │                 │
│ isActive     │         └──────────────┘                 │
└──────────────┘                  │                       │
       │                          │                       │
       │                          ▼                       │
       │                 ┌──────────────┐                 │
       │                 │    Logs      │                 │
       │                 ├──────────────┤                 │
       │                 │ logId (PK)   │                 │
       │                 │ userId (FK)  │                 │
       │                 │ deviceId(FK) │                 │
       │                 │ action       │                 │
       │                 │ timestamp    │                 │
       │                 │ details      │                 │
       │                 └──────────────┘                 │
       │                                                  │
       └──────────────────┐       ┌──────────────────────┘
                          ▼       ▼
                    ┌──────────────┐
                    │   Alerts     │
                    ├──────────────┤
                    │ alertId (PK) │
                    │ userId (FK)  │
                    │ deviceId(FK) │
                    │ roomId (FK)  │
                    │ type         │
                    │ message      │
                    │ severity     │
                    │ timestamp    │
                    │ isRead       │
                    └──────────────┘
```

**Figure 3.2**: Entity Relationship Diagram

**Firestore Collections Structure:**

**1. Users Collection**

```typescript
users/{uid}
{
  uid: string,                    // Unique user identifier (from Firebase Auth)
  email: string,                  // User email address
  name: string,                   // Full name
  role: 'admin' | 'hr' | 'user',  // User role
  phoneNumber: string,            // Contact number
  blockName: string,              // Assigned block
  roomNumber: string,             // Assigned room
  createdAt: Timestamp,           // Account creation date
  updatedAt: Timestamp,           // Last profile update
  isActive: boolean,              // Account status
  profileImage?: string           // Optional profile image URL
}
```

**2. Devices Collection**

```typescript
devices/{deviceId}
{
  deviceId: string,               // Tuya device ID (primary key)
  userId: string,                 // Owner user ID
  roomId: string,                 // Assigned room ID
  deviceName: string,             // User-defined device name
  deviceType: string,             // Device type (e.g., 'smart_plug')
  status: 'on' | 'off',           // Current power status
  isOnline: boolean,              // Connection status
  localKey: string,               // Tuya local key (encrypted)
  productId: string,              // Tuya product ID
  mac: string,                    // Device MAC address
  ip: string,                     // Device IP address
  createdAt: Timestamp,           // Device registration date
  linkedAt: Timestamp,            // Date linked to user
  lastControlled: Timestamp,      // Last control action timestamp
  metadata: {
    model: string,
    manufacturer: string,
    firmwareVersion: string
  }
}
```

**3. Rooms Collection**

```typescript
rooms/{roomId}
{
  roomId: string,                 // Unique room identifier
  roomName: string,               // Room name/number
  blockName: string,              // Block name
  floor: number,                  // Floor number
  capacity: number,               // Maximum occupants
  currentOccupants: number,       // Current occupant count
  deviceCount: number,            // Number of devices in room
  status: 'active' | 'inactive',  // Room status
  createdAt: Timestamp
}
```

**4. Logs Collection**

```typescript
logs/{logId}
{
  logId: string,                  // Unique log identifier
  userId: string,                 // User who performed action
  deviceId: string,               // Affected device
  action: string,                 // Action type (e.g., 'device_on', 'device_off')
  timestamp: Timestamp,           // Action timestamp
  ipAddress: string,              // User IP address
  userAgent: string,              // Browser/device info
  details: {
    previousState: string,
    newState: string,
    success: boolean,
    errorMessage?: string
  }
}
```

**5. Alerts Collection**

```typescript
alerts/{alertId}
{
  alertId: string,                // Unique alert identifier
  userId: string,                 // User receiving alert
  deviceId: string,               // Related device
  roomId: string,                 // Related room
  type: 'warning' | 'error' | 'info', // Alert type
  severity: 'low' | 'medium' | 'high', // Severity level
  message: string,                // Alert message
  description: string,            // Detailed description
  timestamp: Timestamp,           // Alert creation time
  isRead: boolean,                // Read status
  isResolved: boolean,            // Resolution status
  resolvedAt?: Timestamp,         // Resolution timestamp
  resolvedBy?: string             // User who resolved
}
```

**Data Dictionary:**

| Collection | Field | Type | Description | Constraints |
|------------|-------|------|-------------|-------------|
| users | uid | string | Unique user identifier | Primary Key, Required |
| users | email | string | User email address | Required, Unique, Valid email format |
| users | role | string | User role | Required, Enum: admin/hr/user |
| devices | deviceId | string | Tuya device identifier | Primary Key, Required |
| devices | status | string | Device power status | Required, Enum: on/off |
| rooms | roomId | string | Room identifier | Primary Key, Required |
| logs | action | string | Action performed | Required |
| alerts | severity | string | Alert severity | Required, Enum: low/medium/high |

**Database Indexing Strategy:**

To optimize query performance, the following composite indexes are created:

1. `devices` collection: `(userId, status)` - For filtering user devices by status
2. `logs` collection: `(userId, timestamp DESC)` - For retrieving user activity logs
3. `alerts` collection: `(userId, isRead, timestamp DESC)` - For fetching unread alerts
4. `devices` collection: `(roomId, isOnline)` - For room-based device queries

### 3.4.3 User Interface Design

**UI/UX Design Principles:**

The user interface design follows modern UX best practices:

1. **Mobile-First Approach**: Design prioritizes mobile usability, then scales to desktop
2. **Consistency**: Uniform design language across all screens
3. **Simplicity**: Minimal cognitive load with clear navigation
4. **Accessibility**: WCAG 2.1 AA compliance for inclusive design
5. **Responsive Design**: Adapts to screen sizes from 320px to 4K displays
6. **Visual Hierarchy**: Important information prominently displayed
7. **Feedback**: Immediate visual feedback for all user actions

**Color Scheme:**

- Primary Color: #4F46E5 (Indigo) - Action buttons, primary elements
- Secondary Color: #10B981 (Green) - Success states, ON status
- Error Color: #EF4444 (Red) - Error states, OFF status, warnings
- Background: #F9FAFB (Light gray) - Main background
- Text: #111827 (Dark gray) - Primary text
- Borders: #E5E7EB (Light gray) - Dividers and borders

**Typography:**

- Font Family: Inter (sans-serif) - Modern, readable font
- Headings: Font weights 600-700
- Body Text: Font weight 400
- Small Text: Font size 0.875rem
- Base Font Size: 16px (1rem)

**Wireframes:**

**3.4.3.1 Login Screen Wireframe**

```
┌───────────────────────────────────────┐
│                                       │
│         [App Logo/Icon]               │
│                                       │
│     Smart Hostel Power Manager        │
│                                       │
│  ┌─────────────────────────────────┐ │
│  │ Email                           │ │
│  │ [email@example.com]             │ │
│  └─────────────────────────────────┘ │
│                                       │
│  ┌─────────────────────────────────┐ │
│  │ Password                        │ │
│  │ [••••••••]                      │ │
│  └─────────────────────────────────┘ │
│                                       │
│       [Forgot Password?]              │
│                                       │
│  ┌─────────────────────────────────┐ │
│  │         LOGIN                   │ │
│  └─────────────────────────────────┘ │
│                                       │
│   Don't have an account? [Sign Up]   │
│                                       │
└───────────────────────────────────────┘
```

**Figure 3.3**: Login Screen Wireframe

**3.4.3.2 Dashboard Screen Wireframe**

```
┌───────────────────────────────────────┐
│  ☰  Dashboard            [👤] [🔔]   │
├───────────────────────────────────────┤
│                                       │
│  Welcome, [User Name]                 │
│  [Block A] [Room 101]                 │
│                                       │
│  ┌─────────────┐  ┌─────────────┐   │
│  │   Devices   │  │   Alerts    │   │
│  │      3      │  │      1      │   │
│  └─────────────┘  └─────────────┘   │
│                                       │
│  My Devices                    [+]    │
│  ┌─────────────────────────────────┐ │
│  │ 🔌 Bedroom Light         [⚫ON]│ │
│  │ Last updated: 2 mins ago        │ │
│  └─────────────────────────────────┘ │
│  ┌─────────────────────────────────┐ │
│  │ 🔌 Desk Fan              [⚪OFF]│ │
│  │ Last updated: 5 mins ago        │ │
│  └─────────────────────────────────┘ │
│  ┌─────────────────────────────────┐ │
│  │ 🔌 Phone Charger         [⚫ON]│ │
│  │ Last updated: 1 min ago         │ │
│  └─────────────────────────────────┘ │
│                                       │
├───────────────────────────────────────┤
│ [🏠] [📊] [🔔] [⚙️]                  │
└───────────────────────────────────────┘
```

**Figure 3.4**: User Dashboard Wireframe

**3.4.3.3 Device Control Screen Wireframe**

```
┌───────────────────────────────────────┐
│  ←  Bedroom Light            [Edit]   │
├───────────────────────────────────────┤
│                                       │
│         ┌───────────┐                 │
│         │           │                 │
│         │    🔌     │                 │
│         │           │                 │
│         │   [ON]    │                 │
│         └───────────┘                 │
│                                       │
│  ┌─────────────────────────────────┐ │
│  │       TURN OFF                  │ │
│  └─────────────────────────────────┘ │
│                                       │
│  Status: Online ✓                     │
│  Location: Block A, Room 101          │
│  Last Updated: 30 seconds ago         │
│                                       │
│  ──────────────────────────────       │
│  Device Information                   │
│  ──────────────────────────────       │
│                                       │
│  Device ID: xxxxxxxxxxxxxx            │
│  Model: Smart Plug SP01               │
│  IP Address: 192.168.1.105            │
│                                       │
│  ──────────────────────────────       │
│  Recent Activity                      │
│  ──────────────────────────────       │
│                                       │
│  • Turned ON - 10 mins ago            │
│  • Turned OFF - 2 hours ago           │
│  • Turned ON - 5 hours ago            │
│                                       │
├───────────────────────────────────────┤
│ [🏠] [📊] [🔔] [⚙️]                  │
└───────────────────────────────────────┘
```

**Figure 3.5**: Device Control Screen Wireframe

**3.4.3.4 Admin Dashboard Wireframe**

```
┌───────────────────────────────────────┐
│  ☰  Admin Dashboard      [👤] [🔔]   │
├───────────────────────────────────────┤
│                                       │
│  System Overview                      │
│                                       │
│  ┌───────┐ ┌───────┐ ┌───────┐      │
│  │Users  │ │Devices│ │Alerts │      │
│  │  45   │ │  120  │ │   3   │      │
│  └───────┘ └───────┘ └───────┘      │
│                                       │
│  [Users] [Devices] [Logs] [Settings] │
│  ═════════                            │
│                                       │
│  User Management            [+ New]   │
│                                       │
│  ┌─────────────────────────────────┐ │
│  │ John Doe      [Admin]    [Edit]│ │
│  │ john@email.com                  │ │
│  │ Block A, Room 101               │ │
│  └─────────────────────────────────┘ │
│  ┌─────────────────────────────────┐ │
│  │ Jane Smith    [User]     [Edit]│ │
│  │ jane@email.com                  │ │
│  │ Block B, Room 205               │ │
│  └─────────────────────────────────┘ │
│  ┌─────────────────────────────────┐ │
│  │ Mike Johnson  [HR]       [Edit]│ │
│  │ mike@email.com                  │ │
│  │ Admin Office                    │ │
│  └─────────────────────────────────┘ │
│                                       │
├───────────────────────────────────────┤
│ [🏠] [📊] [🔔] [⚙️]                  │
└───────────────────────────────────────┘
```

**Figure 3.6**: Admin Dashboard Wireframe

**Screen Flow Diagram:**

```
          [Splash Screen]
                 │
                 ▼
          [Login Screen] ←──────┐
                 │              │
                 ├──────────────┼─── [Register Screen]
                 │              │
                 ▼              │
        [Role Detection]        │
                 │              │
        ┌────────┼────────┐     │
        ▼        ▼        ▼     │
   [User     [Admin    [HR       │
  Dashboard] Dashboard] Dashboard]
        │        │        │      │
        ▼        ▼        ▼      │
    [Devices] [Users] [Reports]  │
        │     [Manage]           │
        ▼                        │
  [Device Control]               │
        │                        │
        ├──────┬─────┬─────┐     │
        ▼      ▼     ▼     ▼     │
   [Alerts][Reports][Settings]   │
                 │               │
                 └───[Logout]────┘
```

**Figure 3.7**: Screen Flow Diagram

**Navigation Structure:**

The application uses a bottom navigation bar for main sections:

1. **Home** (🏠): Dashboard/Home screen
2. **Reports** (📊): Reports and analytics
3. **Alerts** (🔔): Alerts and notifications
4. **Settings** (⚙️): User settings and profile

Admin users see additional navigation options:
- Users Management
- Device Management
- System Logs
- System Settings

### 3.4.4 Process Design

**3.4.4.1 Use Case Diagrams**

**Use Case: User Authentication**

```
                    ┌─────────────────┐
                    │   User/Admin    │
                    └────────┬────────┘
                             │
                    ┌────────┴────────┐
                    │                 │
              ┌─────▼─────┐    ┌──────▼──────┐
              │  Register  │    │    Login    │
              └─────┬─────┘    └──────┬──────┘
                    │                 │
                    │    ┌────────────┴─────────────┐
                    │    │                          │
              ┌─────▼────▼──┐         ┌─────────────▼────────┐
              │   Validate   │         │  Reset Password      │
              │   Account    │         └──────────────────────┘
              └─────┬────────┘                    
                    │                          
              ┌─────▼────────┐               
              │  Assign Role  │               
              └──────────────┘               
```

**Figure 3.8**: User Authentication Use Case Diagram

**Use Case: Device Management**

```
                    ┌─────────────────┐
                    │      User       │
                    └────────┬────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
  ┌─────▼──────┐      ┌──────▼─────┐      ┌──────▼──────┐
  │ Link Device│      │View Devices│      │ Control     │
  └─────┬──────┘      └──────┬─────┘      │ Device      │
        │                    │             └──────┬──────┘
        │              ┌─────▼─────┐             │
        │              │ Edit Device│             │
        │              │ Settings   │             │
        │              └─────┬─────┘             │
        │                    │                    │
        └────────────────────┼────────────────────┘
                             │
                             │ «extends»
                       ┌─────▼──────┐
                       │ Unlink     │
                       │ Device     │
                       └────────────┘
```

**Figure 3.9**: Device Management Use Case Diagram

**3.4.4.2 Activity Diagrams**

**Activity Diagram: User Login Process**

```
    [Start]
       │
       ▼
 ┌──────────────┐
 │ Enter Email  │
 │ & Password   │
 └──────┬───────┘
        │
        ▼
 ┌──────────────┐       No      ┌──────────────┐
 │ Validate     ├──────────────► │ Show Error   │
 │ Input        │                │ Message      │
 └──────┬───────┘                └──────┬───────┘
        │Yes                            │
        ▼                               │
 ┌──────────────┐       No              │
 │ Authenticate ├──────────────────────►│
 │ with Firebase│                       │
 └──────┬───────┘                       │
        │Yes                            │
        ▼                               │
 ┌──────────────┐                       │
 │ Fetch User   │                       │
 │ Profile Data │                       │
 └──────┬───────┘                       │
        │                               │
        ▼                               │
 ┌──────────────┐       No              │
 │ Check User   ├──────────────────────►│
 │ Role         │                       │
 └──────┬───────┘                       │
        │Yes                            │
        ▼                               │
 ┌──────────────┐                       │
 │ Redirect to  │                       │
 │ Dashboard    │                       │
 └──────┬───────┘                       │
        │                               │
        ▼                               ▼
     [End] ◄─────────────────────────[End]
```

**Figure 3.10**: User Login Activity Diagram

**Activity Diagram: Device Control Process**

```
    [Start]
       │
       ▼
 ┌──────────────┐
 │ User Taps    │
 │ Device ON/OFF│
 └──────┬───────┘
        │
        ▼
 ┌──────────────┐
 │ Show Loading │
 │ Indicator    │
 └──────┬───────┘
        │
        ▼
 ┌──────────────┐       No      ┌──────────────┐
 │ Check Device ├──────────────► │ Show Offline │
 │ Online Status│                │ Error        │
 └──────┬───────┘                └──────┬───────┘
        │Yes                            │
        ▼                               │
 ┌──────────────┐                       │
 │ Send Control │                       │
 │ Command to   │                       │
 │ Proxy Server │                       │
 └──────┬───────┘                       │
        │                               │
        ▼                               │
 ┌──────────────┐       Fail            │
 │ Proxy Calls  ├──────────────────────►│
 │ Tuya API     │                       │
 └──────┬───────┘                       │
        │Success                        │
        ▼                               │
 ┌──────────────┐                       │
 │ Update Device│                       │
 │ Status in DB │                       │
 └──────┬───────┘                       │
        │                               │
        ▼                               │
 ┌──────────────┐                       │
 │ Log Activity │                       │
 └──────┬───────┘                       │
        │                               │
        ▼                               │
 ┌──────────────┐                       │
 │ Update UI    │                       │
 │ Show Success │                       │
 └──────┬───────┘                       │
        │                               │
        ▼                               ▼
     [End] ◄─────────────────────────[End]
```

**Figure 3.11**: Device Control Activity Diagram

**3.4.4.3 Sequence Diagrams**

**Sequence Diagram: User Authentication**

```
User      Frontend     Firebase Auth    Firestore
 │            │              │              │
 ├──Login────►│              │              │
 │            │              │              │
 │            ├──signIn()───►│              │
 │            │              │              │
 │            │◄──Token──────┤              │
 │            │              │              │
 │            ├──getDoc()────┴─────────────►│
 │            │                             │
 │            │◄────UserData────────────────┤
 │            │                             │
 │            ├──setContext()               │
 │            │                             │
 │◄─Success───┤                             │
 │            │                             │
 ├──Navigate─►│                             │
 │            │                             │
```

**Figure 3.12**: User Authentication Sequence Diagram

**Sequence Diagram: Device Control**

```
User   Frontend   Proxy Server   Tuya API   Firestore
 │        │            │            │           │
 ├─Toggle─►│           │            │           │
 │        │            │            │           │
 │        ├──POST─────►│            │           │
 │        │ /control   │            │           │
 │        │            ├──commands()│           │
 │        │            │            │           │
 │        │            │◄──Result───┤           │
 │        │            │            │           │
 │        │◄──Response─┤            │           │
 │        │            │            │           │
 │        ├──updateDoc()────────────┴──────────►│
 │        │                                     │
 │        ├──addLog()──────────────────────────►│
 │        │                                     │
 │◄─UI────┤                                     │
 │ Update │                                     │
 │        │                                     │
```

**Figure 3.13**: Device Control Sequence Diagram

**Sequence Diagram: Admin User Management**

```
Admin    Frontend    Firestore    Firebase Auth
  │         │            │              │
  ├─Create──►│           │              │
  │ User    │            │              │
  │         │            │              │
  │         ├──createUser()────────────►│
  │         │                           │
  │         │◄──UserID──────────────────┤
  │         │                           │
  │         ├──setDoc()──►│             │
  │         │ userData    │             │
  │         │             │             │
  │         │◄──Success───┤             │
  │         │             │             │
  │         ├──addLog()──►│             │
  │         │             │             │
  │◄Success─┤             │             │
  │         │             │             │
```

**Figure 3.14**: Admin User Management Sequence Diagram

---

## 3.5 Technology Selection

### 3.5.1 Frontend Technologies

**React 18.x with TypeScript**

**Justification:**
- **Component-Based Architecture**: Promotes code reusability and maintainability
- **TypeScript Integration**: Provides type safety, reducing runtime errors
- **Large Ecosystem**: Extensive library support and community resources
- **Virtual DOM**: Efficient rendering and performance optimization
- **Hooks API**: Modern state management with useState, useEffect, useContext
- **Developer Experience**: Excellent tooling and debugging support

**Vite 5.x (Build Tool)**

**Justification:**
- **Fast Development Server**: Hot Module Replacement (HMR) for instant updates
- **Optimized Production Builds**: Efficient bundling with Rollup
- **Native ES Modules**: Leverages browser capabilities for faster builds
- **TypeScript Support**: Out-of-the-box TypeScript compilation
- **Better Performance**: Significantly faster than traditional bundlers

**shadcn/ui Component Library**

**Justification:**
- **Customizable**: Components can be modified to match design requirements
- **Accessible**: Built with accessibility (a11y) best practices
- **Modern Design**: Contemporary UI components with Tailwind CSS
- **Radix UI Primitives**: Robust, tested component foundations
- **No Runtime Overhead**: Components are copied into project, not imported

**TailwindCSS**

**Justification:**
- **Utility-First**: Rapid UI development with utility classes
- **Responsive Design**: Mobile-first responsive design system
- **Consistent Styling**: Design system ensures visual consistency
- **Small Bundle Size**: PurgeCSS removes unused styles
- **Customization**: Easy theming and configuration

**React Router**

**Justification:**
- **Client-Side Routing**: SPA navigation without page reloads
- **Nested Routes**: Hierarchical route structure
- **Protected Routes**: Easy implementation of authentication guards
- **URL Parameters**: Dynamic route handling

### 3.5.2 Backend Technologies

**Firebase Platform**

**Firebase Authentication**

**Justification:**
- **Built-in Security**: Industry-standard security protocols
- **Multiple Providers**: Email/password, Google, Facebook, etc.
- **Session Management**: Automatic token refresh and validation
- **User Management**: Built-in user profile management
- **No Server Required**: Serverless authentication solution
- **SDK Support**: Comprehensive JavaScript/TypeScript SDK

**Firebase Firestore (Database)**

**Justification:**
- **Real-Time Synchronization**: Automatic data sync across clients
- **NoSQL Flexibility**: Schema-less document storage
- **Offline Support**: Local caching and offline data access
- **Scalability**: Automatic scaling with usage
- **Security Rules**: Fine-grained access control
- **Powerful Queries**: Complex filtering and sorting
- **Cost-Effective**: Free tier suitable for development

**Firebase Cloud Functions**

**Justification:**
- **Serverless**: No server management required
- **Event-Driven**: Triggers on database changes, auth events
- **Scalable**: Automatic scaling based on load
- **Integrated**: Seamless integration with other Firebase services
- **Node.js Runtime**: Familiar JavaScript/TypeScript environment

**Firebase Hosting**

**Justification:**
- **Fast CDN**: Global content delivery network
- **HTTPS**: Free SSL certificates
- **Custom Domain**: Support for custom domains
- **Easy Deployment**: CLI-based deployment workflow

**Node.js Proxy Server**

**Justification:**
- **CORS Handling**: Resolves cross-origin resource sharing issues
- **API Gateway**: Central point for Tuya API communications
- **Request Transformation**: Format requests/responses as needed
- **Security**: Hides API credentials from frontend
- **Caching**: Potential for response caching to reduce API calls
- **Rate Limiting**: Protect against API quota exhaustion

**Express.js (Proxy Server Framework)**

**Justification:**
- **Lightweight**: Minimal framework overhead
- **Middleware Support**: Easy integration of CORS, logging, etc.
- **Routing**: Simple request routing
- **Large Community**: Extensive documentation and support

### 3.5.3 Third-Party Integration

**Tuya IoT Platform**

**Justification:**
- **Industry Leader**: Widely adopted IoT cloud platform
- **Comprehensive API**: Full control over smart devices
- **Cloud-to-Cloud**: Reliable cloud communication
- **Device Support**: Compatible with numerous smart plug models
- **Developer Tools**: Well-documented APIs and SDKs
- **Scalability**: Supports millions of devices
- **Security**: Encrypted communication protocols

**Tuya API Integration**

The project uses Tuya's **OpenAPI 2.0** for device control:

- **Device Control API**: Turn devices on/off remotely
- **Device Status API**: Query real-time device status
- **Device Management API**: Link/unlink devices
- **User Management API**: Manage Tuya user accounts (if needed)

**API Authentication:**
- OAuth 2.0 for secure API access
- Access tokens with expiration handling
- Automatic token refresh mechanism

### 3.5.4 Development Tools

**Visual Studio Code**

**Justification:**
- **Free and Open Source**: No licensing costs
- **Extensions**: Rich extension marketplace (ESLint, Prettier, etc.)
- **Integrated Terminal**: Built-in terminal for commands
- **Git Integration**: Version control within IDE
- **IntelliSense**: Intelligent code completion
- **Debugging**: Built-in debugger for Node.js and browser

**Git and GitHub**

**Justification:**
- **Version Control**: Track code changes and history
- **Collaboration**: Facilitates team collaboration
- **Backup**: Cloud-based code repository
- **Branching**: Feature development in isolation
- **Free**: GitHub free tier sufficient for project

**npm (Node Package Manager)**

**Justification:**
- **Dependency Management**: Manages project dependencies
- **Scripts**: Automate build and development tasks
- **Registry**: Access to millions of packages
- **Standard**: Industry-standard for Node.js projects

**ESLint and Prettier**

**Justification:**
- **Code Quality**: Enforce coding standards
- **Consistency**: Maintain consistent code style
- **Error Prevention**: Catch potential bugs early
- **Automation**: Auto-fix common issues

**Browser Developer Tools**

**Justification:**
- **Debugging**: Inspect and debug frontend code
- **Network Analysis**: Monitor API calls and responses
- **Performance Profiling**: Identify performance bottlenecks
- **Responsive Testing**: Test different screen sizes

**Postman**

**Justification:**
- **API Testing**: Test API endpoints independently
- **Request Builder**: Easily construct complex requests
- **Collections**: Organize and save API tests
- **Environment Variables**: Manage different environments

---

## 3.6 Hardware Requirements

### 3.6.1 Development Hardware

**Development Computer:**
- **Processor**: Intel Core i5 (8th gen) or equivalent AMD processor
- **RAM**: Minimum 8GB (16GB recommended)
- **Storage**: 256GB SSD with at least 50GB free space
- **Operating System**: Windows 10/11, macOS, or Linux
- **Internet**: Stable broadband connection (minimum 10 Mbps)

**Testing Devices:**
- **Mobile Phone**: Android 9+ or iOS 13+ for mobile testing
- **Tablet** (Optional): For testing tablet layouts
- **Multiple Browsers**: Chrome, Firefox, Safari, Edge

### 3.6.2 IoT Hardware

**Tuya Smart Plugs:**
- **Model**: Tuya-compatible smart plugs (various models supported)
- **Quantity**: 3-5 units for testing
- **Specifications**:
  - WiFi: 2.4GHz 802.11 b/g/n
  - Max Load: 10A/2500W (typical)
  - Voltage: 100-240V AC
  - Tuya IoT certified
  - Features: Remote control, power monitoring, timer

**Network Requirements:**
- **WiFi Router**: 2.4GHz wireless network
- **Internet Connection**: Required for cloud connectivity
- **Network Security**: WPA2 or higher

### 3.6.3 Server/Hosting Requirements

**Proxy Server Hosting:**
- **Platform**: Render, Heroku, or similar PaaS
- **Specifications**:
  - Node.js runtime support
  - 512MB RAM minimum
  - Always-on or near-instant wake
  - HTTPS support

**Firebase Services:**
- **Hosting**: Included in Firebase plan
- **Database**: Firestore (cloud-hosted)
- **Authentication**: Cloud service
- **Functions**: Serverless (cloud-hosted)

---

## 3.7 Data Collection Methods

### 3.7.1 User Testing Approach

**Testing Phases:**

**Alpha Testing:**
- **Participants**: Developer and project supervisor
- **Focus**: Core functionality, major bugs
- **Duration**: Throughout development
- **Methodology**: Manual testing of each feature

**Beta Testing:**
- **Participants**: 10-15 hostel residents (target users)
- **Focus**: Usability, user experience, real-world usage
- **Duration**: 2 weeks
- **Methodology**: Supervised and unsupervised testing

**User Acceptance Testing (UAT):**
- **Participants**: Mixed group (students, HR staff, admin)
- **Focus**: Requirement verification, satisfaction
- **Duration**: 1 week
- **Methodology**: Structured test scenarios and questionnaire

### 3.7.2 Performance Metrics Collection

**Automated Metrics:**
- **Page Load Time**: Using browser performance API
- **API Response Time**: Logged by proxy server
- **Database Query Time**: Firebase performance monitoring
- **Error Rates**: Error tracking and logging

**Manual Metrics:**
- **User Task Completion Time**: Measured during user testing
- **Task Success Rate**: Percentage of successful task completions
- **User Satisfaction**: Post-test questionnaire responses

### 3.7.3 Usage Analytics

**Data Points Collected:**
- **User Actions**: Login frequency, feature usage
- **Device Interactions**: Control commands, status checks
- **Session Duration**: Time spent in application
- **Error Events**: Types and frequency of errors
- **Performance Data**: Load times, API latencies

**Tools:**
- **Firebase Analytics**: User behavior and app usage
- **Custom Logging**: Application-specific events in Firestore
- **Browser Console**: Development-time debugging

### 3.7.4 User Feedback Collection

**Questionnaire:**
A structured questionnaire will be administered to UAT participants covering:

1. **Demographic Information**
   - Age, gender, technical proficiency
   - Prior experience with smart devices

2. **System Usability Scale (SUS)**
   - 10-item standardized usability assessment
   - 5-point Likert scale responses

3. **Feature-Specific Questions**
   - Ease of device linking
   - Dashboard clarity
   - Control responsiveness
   - Alert usefulness

4. **Overall Satisfaction**
   - Likelihood to recommend
   - Preference over manual switches
   - Perceived value

5. **Open-Ended Feedback**
   - Likes and dislikes
   - Suggested improvements
   - Missing features

**Interview (Optional):**
- Semi-structured interviews with selected users
- Deep dive into user experience
- Gather qualitative insights

---

## 3.8 Chapter Summary

This chapter presented the comprehensive methodology employed in developing the Smart Hostel Power Management Application. The Agile iterative development approach was selected to allow flexibility and continuous improvement throughout the project lifecycle.

The chapter detailed the systematic analysis phase, including functional and non-functional requirements gathering, and a thorough feasibility study covering technical, economic, operational, and schedule aspects. All feasibility dimensions confirmed the project's viability.

The system design section outlined the three-tier architecture, comprehensive database schema using Firebase Firestore, user interface wireframes following mobile-first principles, and detailed process flows using UML diagrams (use case, activity, and sequence diagrams).

Technology selection was justified for each component: React with TypeScript and Vite for frontend development, Firebase platform for backend services, Tuya IoT Platform for device integration, and Node.js for the proxy server. Development tools were selected based on industry standards and project requirements.

Hardware requirements for development, testing, and deployment were specified, along with data collection methods for user testing, performance monitoring, and feedback gathering.

The next chapter will detail the actual implementation of the system based on this methodology, including code development, integration processes, and solutions to challenges encountered during development.
