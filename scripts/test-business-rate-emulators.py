"""Local-only Firestore emulator audit; no deploy or production credentials required."""
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time

root = Path(__file__).resolve().parent.parent
jar = Path(os.environ.get('SM_FIRESTORE_EMULATOR_JAR', ''))
deps = Path(os.environ.get('SM_FIRESTORE_TEST_DEPS', ''))
if not jar.is_file() or not (deps / 'package.json').is_file():
    sys.exit('Set SM_FIRESTORE_EMULATOR_JAR and SM_FIRESTORE_TEST_DEPS to local test dependencies.')
out = Path(os.environ.get('SM_BUSINESS_AUDIT_LOG_DIR') or tempfile.mkdtemp(prefix='sm-business-emulator-'))
out.mkdir(parents=True, exist_ok=True)
with (out / 'emulator-server.log').open('w') as server_log, (out / 'emulator-tests.log').open('w') as test_log:
    server = subprocess.Popen(['java', '-jar', str(jar.resolve()), '--host=127.0.0.1', '--port=8180', '--project_id=demo-business-rate-audit'], cwd=root, stdout=server_log, stderr=subprocess.STDOUT)
    try:
        deadline = time.monotonic() + 15
        while True:
            if server.poll() is not None:
                raise RuntimeError('Local emulator exited during startup; inspect emulator-server.log.')
            try:
                with socket.create_connection(('127.0.0.1', 8180), timeout=.2):
                    break
            except OSError:
                if time.monotonic() > deadline:
                    raise RuntimeError('Local emulator startup deadline exceeded.')
                time.sleep(.1)
        env = {**os.environ, 'FIRESTORE_EMULATOR_HOST': '127.0.0.1:8180', 'SM_FIRESTORE_TEST_DEPS': str(deps.resolve()), 'METADATA_SERVER_DETECTION': 'none'}
        result = subprocess.run(['node', '--test', '--test-isolation=none', 'tests/business-rate-rules-emulator.test.mjs', 'tests/payment-webhook-rules-emulator.test.mjs', 'tests/authenticated-rate-rules-emulator.test.mjs', 'tests/public-rate-rules-emulator.test.mjs'], cwd=root, env=env, stdout=test_log, stderr=subprocess.STDOUT, timeout=60)
        print('Logs:', out, 'Exit:', result.returncode)
        sys.exit(result.returncode)
    finally:
        server.terminate()
        try:
            server.wait(timeout=10)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()
