#!/usr/bin/env python3
"""Reject private/generated paths in Git; ignored runtime files are not source artifacts."""
import fnmatch
from pathlib import Path, PurePosixPath
import subprocess
import sys

PRIVATE_DIRECTORIES = {'.local', '.aws', '.agents', '.codex', 'uploads', 'emulator-data',
                       'backups', 'test-results', 'playwright-report', 'coverage',
                       'node_modules', 'dist', '.firebase', '.vite', '__pycache__'}


def forbidden_path(value):
    path = PurePosixPath(value)
    name = path.name
    if any(part in PRIVATE_DIRECTORIES for part in path.parts):
        return True
    if name == '.env.example':
        return False
    return (name == '.env' or name.startswith('.env.')
            or any(fnmatch.fnmatch(name, pattern) for pattern in (
                '*.log', '*-debug.log*', '*.pem', '*.key', '*-adminsdk-*.json',
                '*service-account*.json', '*.pyc', '*.tsbuildinfo', '.DS_Store')))


def main():
    root = Path(__file__).resolve().parents[1]
    try:
        paths = subprocess.check_output(['git', '-C', str(root), 'ls-files', '-z']).decode().split('\0')
    except (subprocess.CalledProcessError, FileNotFoundError):
        print('Cannot verify tracked artifacts: Git checkout is required.', file=sys.stderr)
        return 1
    rejected = [path for path in paths if path and forbidden_path(path)]
    for path in rejected:
        print('Forbidden tracked private/generated path: ' + repr(path), file=sys.stderr)
    if not rejected:
        print('Tracked-artifact check passed: no private/generated paths in the Git index.')
    return bool(rejected)


if __name__ == '__main__':
    sys.exit(main())
