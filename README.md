# XYZ Events — Event Management System

Full-stack individual capstone built with React + ASP.NET Core Web API + SQL Server.

## Included
- JWT authentication and ASP.NET Core Identity password hashing
- Roles: `SuperAdmin`, `EventOrganiser`, `Participant`
- Event creation, editing, publishing and cancellation
- Event registration, cancellation, booking history and waitlist
- Capacity-safe booking workflow with a SQL transaction and unique user/event index
- Role-aware dashboards and basic reports
- GitHub Actions CI workflow
- Azure App Service deployment workflow template

## Requirements
- .NET 10 SDK
- Node.js 22+
- SQL Server LocalDB / SQL Server Express / SQL Server Developer
- Git

## 1. Configure the backend
Open `backend/XYZEvents.Api/appsettings.Development.json` and set the SQL Server connection string for your machine.

Default LocalDB connection:
`Server=(localdb)\\MSSQLLocalDB;Database=XYZEventsDb;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=true`

From the repository root:
```bash
cd backend/XYZEvents.Api
dotnet restore
dotnet run
```
The API runs at `http://localhost:5080` and `https://localhost:7080` (depending on launch profile). The API creates the database schema on first startup using EF Core `EnsureCreated`.

### Bootstrap the first Super Admin
Set these environment variables before starting the API. The seed routine creates the first Super Admin if it does not already exist:
- `SEED_ADMIN_EMAIL` (example: `admin@xyz-events.local`)
- `SEED_ADMIN_PASSWORD` (use a strong private password)

PowerShell:
```powershell
$env:SEED_ADMIN_EMAIL="admin@xyz-events.local"
$env:SEED_ADMIN_PASSWORD="ChangeThis!12345"
dotnet run
```
If these variables are not supplied, a development-only admin is seeded as `admin@xyz-events.local` with password `Admin@12345`. Change it immediately and never use this fallback in production.

## 2. Run the frontend
In another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. The frontend uses `VITE_API_URL` and defaults to `http://localhost:5080/api`.

Create accounts using the Register page. Public registration always creates a `Participant`; only a Super Admin can assign elevated roles.

## 3. Demo walkthrough
1. Sign in as the seeded Super Admin.
2. Open Users and promote a registered account to `EventOrganiser`.
3. Sign in as the organiser and create an event, then publish it.
4. Register a separate participant account.
5. Browse published events and book one.
6. Set a small capacity and test the waitlist with another participant.
7. Cancel a confirmed booking and verify that the earliest waitlisted participant is promoted.
8. Open Dashboard and Reports to show counts and event-wise booking totals.

## 4. GitHub
Create your own repository and push this project:
```bash
git init
git add .
git commit -m "Initial XYZ Events capstone"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/xyz-events-capstone.git
git push -u origin main
```
The workflow at `.github/workflows/ci.yml` restores, builds and tests the backend and builds the frontend on pushes and pull requests.

## 5. Azure deployment (final manual steps)
Recommended low-complexity deployment:
- Azure App Service (Linux, .NET 10) for the API
- Azure SQL Database for production data
- Azure Static Web Apps for the React SPA, or host the built SPA separately

Before deployment:
1. Create an Azure SQL database and allow the App Service outbound access / configure firewall as appropriate.
2. Configure App Service application settings:
   - `ConnectionStrings__DefaultConnection` = Azure SQL connection string
   - `Jwt__Key` = long random secret (32+ bytes)
   - `Jwt__Issuer` = `XYZEvents`
   - `Jwt__Audience` = `XYZEventsClient`
   - `Frontend__Origin` = your deployed frontend URL
   - `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` = secure bootstrap credentials
   - `ASPNETCORE_ENVIRONMENT` = `Production`
3. Set `VITE_API_URL` in the frontend build environment to `https://YOUR-API.azurewebsites.net/api`.
4. Deploy API and frontend. Verify `GET /api/health`, login, event browsing and booking.
5. Remove or rotate bootstrap credentials after creating the admin.

The API uses `EnsureCreated` for a quick first-run capstone setup. For a production system with ongoing schema changes, replace this with reviewed EF Core migrations (`dotnet ef migrations add InitialCreate`, then `dotnet ef database update`) and deploy migrations as a controlled release step.

## Security and scope notes
- Passwords are managed by ASP.NET Core Identity; plaintext passwords are never stored.
- JWTs are signed using a secret supplied through configuration/environment variables.
- Elevated roles cannot be self-selected during registration.
- Do not commit secrets, real user data, or production connection strings.
- This is a capstone/demo baseline, not a substitute for a production security review. Add email verification, password reset delivery, refresh-token rotation, rate limiting, audit logging and full integration tests before production use.
