// Starts the real API against a disposable PostgreSQL database for the E2E suite.
// Create one first with the bundled psql (see README "Persistence"), e.g. CREATE DATABASE
// dealseeker_e2e plus CREATE EXTENSION postgis/pg_trgm inside it, then set:
//   $env:DEALSEEKER_E2E_CONNECTION_STRING = "Host=localhost;Port=5432;Database=dealseeker_e2e;Username=postgres;Password=dealseeker"
const { spawn } = require('child_process');
const path = require('path');

const repoRoot = path.resolve(__dirname, '../..');
const artifacts = path.join(__dirname, '.artifacts');
const fs = require('fs');
fs.mkdirSync(artifacts, { recursive: true });

const connectionString = process.env.DEALSEEKER_E2E_CONNECTION_STRING;
if (!connectionString) {
  console.error(
    'DEALSEEKER_E2E_CONNECTION_STRING is not set. Create a disposable database with ' +
    'the bundled psql (see README "Persistence") and point this variable at it.'
  );
  process.exit(1);
}

const child = spawn(
  'dotnet',
  [
    'run',
    '--project',
    'src/DealsSeeker.Api/DealsSeeker.Api.csproj',
    '--no-launch-profile',
    '--urls',
    'http://localhost:5005',
  ],
  {
    cwd: repoRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      ASPNETCORE_ENVIRONMENT: 'Development',
      Database__ConnectionString: connectionString,
      LoggingPersistence__EnableDatabaseSink: 'false',
      ASPNETCORE_URLS: 'http://localhost:5005',
    },
  }
);

function stop() {
  if (!child.killed) {
    child.kill('SIGTERM');
  }
}

process.on('SIGTERM', stop);
process.on('SIGINT', stop);
child.on('exit', (code) => process.exit(code ?? 0));
