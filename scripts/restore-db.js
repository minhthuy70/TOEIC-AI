const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

function loadEnv(envPath) {
  if (!fs.existsSync(envPath)) {
    throw new Error(`Không tìm thấy file ${envPath}. Hãy copy từ apps/api/.env.example sang apps/api/.env và điền DATABASE_URL trước.`);
  }
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (m) {
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[m[1]]) process.env[m[1]] = val;
    }
  }
}

function findPsql() {
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['psql'], { encoding: 'utf8' });
  if (probe.status === 0 && probe.stdout) {
    const first = probe.stdout.split(/\r?\n/).map((s) => s.trim()).find(Boolean);
    if (first && fs.existsSync(first)) return first;
  }

  if (process.platform === 'win32') {
    for (const ver of ['17', '16', '15', '14']) {
      const candidate = `C:\\Program Files\\PostgreSQL\\${ver}\\bin\\psql.exe`;
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  throw new Error('Không tìm thấy psql CLI. Vui lòng cài đặt PostgreSQL (14–17) hoặc thêm thư mục bin vào PATH.');
}

function main() {
  const rootDir = process.cwd();
  loadEnv(path.join(rootDir, 'apps', 'api', '.env'));

  if (!process.env.DATABASE_URL) {
    throw new Error('Thiếu DATABASE_URL trong apps/api/.env');
  }

  const dumpFile = path.join(rootDir, 'database', 'toeic_ai_full.sql');
  if (!fs.existsSync(dumpFile)) {
    throw new Error(`Không tìm thấy file SQL dump tại ${dumpFile}`);
  }

  const psql = findPsql();
  const dbUrl = new URL(process.env.DATABASE_URL);
  const host = dbUrl.hostname;
  const port = dbUrl.port || '5432';
  const user = decodeURIComponent(dbUrl.username);
  const password = decodeURIComponent(dbUrl.password || '');
  const dbName = dbUrl.pathname.replace(/^\//, '');
  const env = { ...process.env, PGPASSWORD: password };

  console.log(`> Đang kiểm tra & tạo database "${dbName}" tại ${host}:${port}...`);
  const check = spawnSync(
    psql,
    ['-h', host, '-p', port, '-U', user, '-d', 'postgres', '-t', '-A', '-c', `SELECT 1 FROM pg_database WHERE datname='${dbName}';`],
    { env, encoding: 'utf8' }
  );

  if (!check.stdout || !check.stdout.includes('1')) {
    execFileSync(psql, ['-h', host, '-p', port, '-U', user, '-d', 'postgres', '-c', `CREATE DATABASE "${dbName}";`], { env, stdio: 'inherit' });
  }

  console.log('> Đang nạp toàn bộ schema & dữ liệu TOEIC-AI...');
  execFileSync(psql, ['-h', host, '-p', port, '-U', user, '-d', dbName, '-v', 'ON_ERROR_STOP=1', '-q', '-f', dumpFile], {
    env,
    stdio: 'inherit',
  });

  const summary = execFileSync(
    psql,
    ['-h', host, '-p', port, '-U', user, '-d', dbName, '-t', '-A', '-c', 'SELECT (SELECT count(*) FROM vocabulary) || \' từ vựng | \' || (SELECT count(*) FROM questions) || \' câu hỏi | \' || (SELECT count(*) FROM tests) || \' đề thi | \' || (SELECT count(*) FROM "User") || \' người dùng\';'],
    { env, encoding: 'utf8' }
  );
  console.log('> Khôi phục thành công:', summary.trim());
}

main();
