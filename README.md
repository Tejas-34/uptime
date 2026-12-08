# Uptime Monitor

Uptime Monitor is an enterprise-grade website and API availability monitoring platform. It is engineered with a modular Java Spring Boot microservice architecture, PostgreSQL for relational state persistence, and a responsive Next.js web application.

---

## High Level Design

The platform uses a decoupled two-service architecture for core backend operations. Administrative operations, user authentication, IAM management, and reporting are handled by the API Service, while high-frequency scheduled health checks and alerting are decoupled into the autonomous Monitor Worker service.

### Architecture Diagram

```mermaid
flowchart TD
    Client["Client Web Browser"]
    Frontend["Next.js Frontend (Port 3000)"]
    APIService["API Service (Port 8080)"]
    WorkerService["Monitor Worker (Port 8083)"]
    Database[("PostgreSQL Database (Port 5432)")]
    MailServer["SMTP Server / Mailpit (Port 1025)"]
    GoogleOIDC["Google Identity Provider (OAuth 2.0 / OIDC)"]
    TargetServer["Target Endpoints (External HTTP / HTTPS)"]

    Client -->|HTTPS / UI Operations| Frontend
    Frontend -->|REST API Requests with Session Cookie| APIService
    APIService -->|OAuth 2.0 Authentication Flow| GoogleOIDC
    APIService -->|Persist & Query System State| Database
    WorkerService -->|Poll Monitors Due for Execution| Database
    WorkerService -->|SSRF Validation & DNS Verification| WorkerService
    WorkerService -->|Execute HTTP Health Checks| TargetServer
    WorkerService -->|Write Check Results & State Updates| Database
    WorkerService -->|Dispatch Alert Emails on State Change| MailServer
```

### Component Overview

1. **Frontend (Next.js 16)**
   - Dashboard interface for monitor configuration, latency graphs, project grouping, and workspace controls.
   - Client-side executive PDF report generation using jsPDF and AutoTable.
   - Session-backed authenticated routing and IAM credential login support.

2. **API Service (Spring Boot 3.3)**
   - Identity management supporting Google OAuth 2.0 (OIDC) and root-delegated IAM sub-users.
   - Resource access control enforcing tenant and project-level ownership boundaries.
   - CRUD management for projects, monitors, notification preferences, and workspace settings.
   - Aggregated uptime statistics, response time metrics, and audit log tracking.
   - Interactive OpenAPI documentation via Swagger UI.

3. **Monitor Worker (Spring Boot 3.3)**
   - Autonomous scheduled execution engine leveraging non-blocking scheduling routines.
   - SSRF protection layer validating targets against local, private, and cloud metadata IP ranges.
   - High-performance HTTP client with configurable timeouts and strict redirect suppression.
   - State transition engine detecting UP-to-DOWN and DOWN-to-UP events to trigger email dispatches.

4. **Persistence Layer (PostgreSQL 16)**
   - Normalized relational schema managed through Flyway database migrations.
   - High-throughput sequential IDENTITY indexing for high-volume health check logs.

5. **Notification Gateway (SMTP / Mailpit)**
   - Automated email alerting using Thymeleaf templates for downtime alerts and recovery notices.

---

## Entity Relationship Diagram

The database model is structured to support multi-tenancy, project grouping, delegated IAM access, high-volume check history, and granular notification preferences.

### ER Diagram

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ IAM_USERS : manages
    USERS ||--o{ MONITORS : owns
    USERS ||--o| USER_NOTIFICATION_PREFERENCES : configures
    USERS ||--o{ AUTH_AUDIT_LOGS : records
    PROJECTS ||--o{ MONITORS : groups
    MONITORS ||--o{ MONITOR_CHECK_RESULTS : records
    MONITORS ||--|| MONITOR_NOTIFICATION_SETTINGS : configures
    MONITORS ||--o{ NOTIFICATION_EVENTS : generates

    USERS {
        uuid id PK
        string google_subject UK
        string email UK
        string account_id UK
        string name
        string picture_url
        string workspace_name
        string status
        timestamp created_at
        timestamp updated_at
    }

    PROJECTS {
        uuid id PK
        uuid user_id FK
        string name
        string description
        timestamp created_at
        timestamp updated_at
    }

    IAM_USERS {
        uuid id PK
        uuid root_user_id FK
        string username
        string password_hash
        string name
        string role
        string permissions
        string assigned_project_ids
        string status
        timestamp created_at
        timestamp updated_at
    }

    MONITORS {
        uuid id PK
        uuid user_id FK
        uuid project_id FK
        string name
        string url
        string http_method
        int expected_status_code
        int interval_seconds
        int timeout_ms
        boolean enabled
        string current_status
        timestamp last_checked_at
        timestamp created_at
        timestamp updated_at
    }

    MONITOR_CHECK_RESULTS {
        bigint id PK
        uuid monitor_id FK
        string status
        int http_status
        bigint response_time_ms
        string error_message
        timestamp checked_at
    }

    MONITOR_NOTIFICATION_SETTINGS {
        uuid id PK
        uuid monitor_id FK
        boolean email_enabled
        boolean notify_on_down
        boolean notify_on_recovery
        timestamp created_at
        timestamp updated_at
    }

    NOTIFICATION_EVENTS {
        uuid id PK
        uuid monitor_id FK
        string type
        string channel
        string recipient
        string status
        string error_message
        timestamp created_at
    }

    USER_NOTIFICATION_PREFERENCES {
        uuid id PK
        uuid user_id FK
        boolean email_enabled
        boolean notify_on_down
        boolean notify_on_recovery
        boolean notify_on_slow
        int slow_threshold_ms
        string repeat_reminder
        string muted_project_ids
        timestamp created_at
        timestamp updated_at
    }

    AUTH_AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        uuid actor_id
        string actor_type
        string event_type
        string location
        string ip_address
        string user_agent
        string session_duration
        timestamp created_at
    }
```

### Schema Details

- **users**: Represents the root account owner authenticated via Google OAuth 2.0. Holds workspace configurations and 12-character unique account identifiers.
- **projects**: Logical grouping for monitors within an organization. Monitors belong to exactly one project.
- **iam_users**: Sub-accounts created by root owners with role-based permissions (ADMIN, READ, READ_WRITE) and scoped project access.
- **monitors**: Target endpoint configurations including URL, interval, method, expected HTTP status code, timeout, and operational status.
- **monitor_check_results**: Time-series log of all executed checks with latency, response code, and error messages.
- **monitor_notification_settings**: Specific alert toggle rules defined per monitor.
- **notification_events**: Historical audit log of all outbound notifications and delivery statuses.
- **user_notification_preferences**: Global notification preferences for an account, including slow response thresholds and muted project lists.
- **auth_audit_logs**: Immutable security log recording authentication events, source IP addresses, user agents, and session details.

---

## Security Architecture

1. **Authentication and Identity**
   - Root users authenticate via Google OpenID Connect (OAuth 2.0). The primary internal identifier relies on Google's immutable `sub` claim.
   - Delegated operators authenticate via IAM credentials with BCrypt password hashing.
   - Session management uses server-side state with HTTP-only, secure, SameSite cookies.

2. **Server-Side Request Forgery (SSRF) Protection**
   - All user-defined URLs are validated before outbound socket establishment.
   - Prohibited networks:
     - IPv4 loopback: 127.0.0.0/8
     - Private networks: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16
     - Link-local and cloud metadata endpoints: 169.254.0.0/16 (e.g. AWS/GCP metadata)
     - IPv6 loopback and unique local addresses: ::1, fc00::/7, fe80::/10
   - Prohibited hostnames: `localhost`, `*.localhost`, `metadata.google.internal`.
   - Outbound protocols restricted to HTTP and HTTPS only.
   - HTTP redirects are explicitly disabled to prevent redirection into protected internal subnets.

3. **Data Isolation and Authorization**
   - Multi-tenant data segregation enforced at the persistence query layer.
   - API endpoints authenticate the principal and verify resource ownership before processing read or write requests.

---

## Tech Stack

| Component | Technology | Version | Purpose |
|---|---|---|---|
| Backend Framework | Java / Spring Boot | Java 21 / 3.3.4 | Core business services and scheduler worker |
| Security | Spring Security / OAuth2 Client | 6.x | Session management, OAuth 2.0 OIDC, and IAM |
| Persistence | Spring Data JPA / Hibernate | 6.x | Object-relational mapping |
| Database | PostgreSQL | 16 | Relational data and metric storage |
| Database Migrations | Flyway | 10.x | Version-controlled schema migrations |
| Testing | Testcontainers / JUnit 5 | 1.20 | Containerized integration testing |
| Email System | Spring Mail / Thymeleaf | 3.3 | Automated email notifications and templating |
| Frontend Framework | Next.js / React | 16.3 / 19 | Responsive web user interface |
| Styling | Tailwind CSS | 3.4 | UI layout and component styling |
| Data Visualization | Recharts | 2.15 | Real-time latency and uptime graphs |
| Document Export | jsPDF / AutoTable | 3.0 | Executive PDF report generation |
| Local Infrastructure | Docker / Docker Compose | 2.x | Multi-container local orchestration |
| Mail Sandbox | Mailpit | Latest | Local SMTP interception and testing |

---

## API Reference

### Authentication and Identity
- `GET /api/auth/me`: Retrieve currently authenticated user context and role.
- `GET /api/auth/login`: Initiate Google OAuth 2.0 authorization redirect.
- `POST /api/auth/logout`: Invalidate user session and clear authentication context.
- `POST /api/auth/iam/login`: Authenticate IAM sub-user with account ID, username, and password.
- `POST /api/auth/test-email`: Dispatch a test notification email to the authenticated user.
- `GET /api/auth/audit-logs`: Query authentication audit logs with IP and device metadata.

### Workspace and IAM Sub-Users
- `GET /api/workspace`: Retrieve current workspace details and member accounts.
- `PUT /api/workspace`: Update workspace name and configuration.
- `GET /api/iam/users`: List all IAM users under the active account.
- `POST /api/iam/users`: Provision a new IAM sub-user with project assignments and permissions.
- `GET /api/iam/users/{id}`: Retrieve single IAM user details.
- `PUT /api/iam/users/{id}`: Modify an IAM user's credentials, role, or assigned projects.
- `DELETE /api/iam/users/{id}`: Deactivate or remove an IAM sub-user.

### Projects
- `GET /api/projects`: List all projects within the user's scope.
- `POST /api/projects`: Create a new project workspace.
- `GET /api/projects/{id}`: Retrieve project details and associated monitors.
- `PUT /api/projects/{id}`: Update project metadata.
- `DELETE /api/projects/{id}`: Delete project and cascade-remove child monitors.

### Monitors
- `GET /api/monitors`: List monitors for the user with status summaries.
- `POST /api/monitors`: Register a new monitor endpoint (enforces plan limit).
- `GET /api/monitors/{id}`: Retrieve single monitor configuration.
- `PUT /api/monitors/{id}`: Update target URL, interval, timeout, or name.
- `DELETE /api/monitors/{id}`: Permanently delete a monitor and check history.
- `POST /api/monitors/{id}/pause`: Temporarily halt scheduled health checks.
- `POST /api/monitors/{id}/resume`: Resume paused health checks.
- `GET /api/monitors/{id}/checks`: Query historical check execution logs with pagination.
- `GET /api/monitors/{id}/statistics`: Calculate uptime percentage and average response times.
- `GET /api/monitors/{id}/notifications`: Retrieve monitor-level notification rules.
- `PUT /api/monitors/{id}/notifications`: Update monitor-level notification rules.

### Metrics, Alerts, and Preferences
- `GET /api/overview`: Retrieve aggregate system overview, average uptime, and status breakdown.
- `GET /api/alerts`: Retrieve chronological incident notification log.
- `POST /api/alerts/test`: Trigger a manual test alert event.
- `GET /api/settings/notifications`: Retrieve account notification preferences.
- `PUT /api/settings/notifications`: Update notification rules, slow response thresholds, and mute list.

---

## Directory Structure

```
.
|-- docker-compose.yml          Docker multi-container composition
|-- .env.example                Environment template
|-- README.md                   Project technical documentation
|-- docs/                       Architecture and threat model documentation
|   |-- architecture/
|   |   \-- overview.md
|   |-- database/
|   |   \-- schema.md
|   \-- security/
|       \-- ssrf.md
|-- frontend/                   Next.js frontend application
|   |-- src/
|   |   |-- app/                Next.js app router pages
|   |   |-- components/         Reusable dashboard and UI components
|   |   \-- lib/                API clients, authentication context, PDF generation
|   |-- package.json
|   \-- tailwind.config.ts
\-- services/                   Java Maven multi-module services
    |-- pom.xml                 Root Maven build file
    |-- common/                 Shared domain entities, repositories, and enums
    |-- api-service/            REST API, Google OIDC, IAM authentication, CRUD operations
    \-- monitor-worker/         Scheduler, SSRF validation, HTTP execution, SMTP alerting
```

---

## Getting Started

### Prerequisites

- Java Development Kit (JDK) 21 or higher
- Node.js 18 or higher with npm
- Docker and Docker Compose
- Google Cloud OAuth 2.0 Credentials (Authorized redirect: `http://localhost:8080/login/oauth2/code/google`)

### Environment Configuration

Create a local environment file by copying the template:

```bash
cp .env.example .env
```

Set the required environment parameters:

| Variable | Description | Default |
|---|---|---|
| `POSTGRES_DB` | PostgreSQL database name | `uptimemonitor` |
| `POSTGRES_USER` | PostgreSQL username | `postgres` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `postgres` |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID | Required |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 Client Secret | Required |
| `APP_URL` | Base frontend URL | `http://localhost:3000` |
| `API_URL` | Base backend API URL | `http://localhost:8080` |
| `MAIL_HOST` | SMTP server host | `mailpit` (or `localhost`) |
| `MAIL_PORT` | SMTP server port | `1025` |

---

### Running with Docker Compose

The complete stack can be started with a single command:

```bash
docker compose up -d --build
```

Service endpoints:
- Frontend Dashboard: `http://localhost:3000`
- API Service: `http://localhost:8080`
- Swagger Documentation: `http://localhost:8080/swagger-ui.html`
- Monitor Worker Actuator: `http://localhost:8083/actuator/health`
- Mailpit Web Interface: `http://localhost:8025`
- PostgreSQL Instance: `localhost:5432`

---

### Manual Local Development

To run each component directly on the host machine:

1. **Start database and mail services:**
   ```bash
   docker compose up -d postgres mailpit
   ```

2. **Run API Service:**
   ```bash
   cd services
   ./mvnw spring-boot:run -pl api-service
   ```

3. **Run Monitor Worker:**
   ```bash
   cd services
   ./mvnw spring-boot:run -pl monitor-worker
   ```

4. **Run Frontend Application:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

### Testing and Verification

- **Backend Tests:** Run unit and integration tests using Testcontainers:
  ```bash
  cd services
  ./mvnw clean test
  ```

- **Frontend Build:** Validate TypeScript typings and Next.js production build:
  ```bash
  cd frontend
  npm run build
  ```
# uptime
