# Database Setup - Aura Project

## PostgreSQL Configuration

### Installation Details

- **PostgreSQL Version**: 18.1
- **Installation Path**: `C:\Program Files\PostgreSQL\18\`
- **Service Name**: `postgresql-x64-18`
- **Status**: Running

### Database Connection

- **Host**: localhost
- **Port**: 5432
- **Database Name**: aura
- **Username**: postgres
- **Password**: zaldi100

### Connection String

```
postgresql://postgres:zaldi100@localhost:5432/aura
```

## Usage

### Connecting via psql

```bash
# Connect to the aura database
psql -U postgres -d aura

# You will be prompted for password: zaldi100
```

### Connecting with Environment Variable

```bash
# Set password in environment variable
set PGPASSWORD=zaldi100
psql -U postgres -d aura
```

### PowerShell Connection

```powershell
$env:PGPASSWORD='zaldi100'
psql -U postgres -d aura
```

## Common Commands

### List all databases

```bash
psql -U postgres -l
```

### Connect to aura database

```bash
psql -U postgres -d aura
```

### Create new database

```bash
createdb -U postgres database_name
```

### Backup database

```bash
pg_dump -U postgres aura > backup.sql
```

### Restore database

```bash
psql -U postgres -d aura < backup.sql
```

## Service Management

### Check service status

```bash
sc query postgresql-x64-18
```

### Start service

```bash
net start postgresql-x64-18
```

### Stop service

```bash
net stop postgresql-x64-18
```

## Environment Variables

The following environment variables are configured in `.env`:

- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_NAME=aura`
- `DB_USER=postgres`
- `DB_PASSWORD=zaldi100`
- `DATABASE_URL=postgresql://postgres:zaldi100@localhost:5432/aura`

## Notes

- PostgreSQL binaries have been added to the user PATH environment variable
- You may need to restart your terminal or IDE for PATH changes to take effect
- The database service is configured to start automatically with Windows
