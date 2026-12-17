#!/usr/bin/python3 -I
"""Restricted receiver installed and owned by the VPS administrator."""
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile
import time

ROOT = Path('/opt/apps/igames')
SITE = 'igames.livingthreadstudios.com'
COMPOSE = ['docker', 'compose', '-p', 'igames', '-f', str(ROOT / 'compose.yaml')]
REV = re.compile(r'[0-9a-f]{40}')
MAX_UPLOAD = 256 * 1024 * 1024
MAX_BUNDLE = 768 * 1024 * 1024


def unpack(archive, directory):
    """Allow only plain files and directories below bundle/ with bounded sizes."""
    total = 0
    with tarfile.open(archive, mode='r|gz') as stream:
        for index, member in enumerate(stream):
            path = Path(member.name)
            if (not path.parts or path.parts[0] != 'bundle' or '..' in path.parts
                    or any(p in ('.local', '.git', '.claude') or p.startswith('.env') for p in path.parts)
                    or index >= 60000 or member.size < 0):
                raise ValueError('Unexpected archive entry')
            total += member.size
            if total > MAX_BUNDLE:
                raise ValueError('Bundle too large')
            target = directory / path
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
            elif member.isfile() and not member.issparse():
                target.parent.mkdir(parents=True, exist_ok=True)
                with stream.extractfile(member) as source, target.open('xb') as dest:
                    shutil.copyfileobj(source, dest)
            else:
                raise ValueError('Links and special entries are prohibited')
    for required in ('server.js', '.next/BUILD_ID', 'package.json'):
        if not (directory / 'bundle' / required).is_file():
            raise ValueError('Incomplete Next.js release')


def receive(directory):
    source = sys.stdin.buffer
    line = source.readline(120).decode('ascii')
    match = re.fullmatch(r'([0-9a-f]{40}) ([0-9a-f]{64})\n', line)
    if not match:
        raise ValueError('Missing revision or digest')
    revision, digest = match.groups()
    path = directory / 'incoming.tgz'
    hashed = hashlib.sha256()
    with path.open('xb') as file:
        while chunk := source.read(1024 * 1024):
            if file.tell() + len(chunk) > MAX_UPLOAD:
                raise ValueError('Upload too large')
            file.write(chunk)
            hashed.update(chunk)
    if hashed.hexdigest() != digest:
        raise ValueError('Checksum mismatch')
    unpack(path, directory)
    path.unlink()
    return revision


def activate(revision):
    subprocess.run(COMPOSE + ['up', '-d', '--wait', '--wait-timeout', '120'],
                   check=True, env=dict(os.environ, IMAGE_TAG=revision))


def smoke_test(revision):
    # Check the exact hostname locally through Traefik, including its TLS chain.
    for attempt in range(24):
        try:
            base = ['curl', '-fsS', '--max-time', '6', '--noproxy', '*',
                    '--resolve', SITE + ':443:127.0.0.1']
            response = subprocess.check_output(base + ['-i', 'https://' + SITE + '/'])
            headers, html = response.split(b'\r\n\r\n', 1)
            key = ('x-igames-revision: ' + revision).encode()
            if key not in headers.lower().splitlines() or b'Casino Games' not in html:
                raise ValueError('Unexpected revision or shell')
            health = subprocess.check_output(base + ['https://' + SITE + '/api/health'])
            if json.loads(health).get('status') == 'ok':
                return
        except (subprocess.CalledProcessError, ValueError):
            pass
        time.sleep(5)
    raise RuntimeError('HTTPS smoke test failed')


def record(path, value):
    pending = path.with_suffix('.next')
    pending.write_text(value + '\n')
    pending.replace(path)


def deploy():
    if os.getuid() != 0 or len(sys.argv) != 1:
        raise SystemExit('Run only via the restricted deployment account')
    os.environ.clear()
    os.environ.update(PATH='/usr/sbin:/usr/bin:/sbin:/bin', HOME='/root', LANG='C.UTF-8')
    os.umask(0o077)
    os.chdir(ROOT)
    current = ROOT / 'current-revision'
    previous = ROOT / 'previous-revision'
    signal.alarm(300)
    with (ROOT / 'receive.lock').open('a') as lock, tempfile.TemporaryDirectory(dir=ROOT) as folder:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        work = Path(folder)
        if shutil.disk_usage(ROOT).free < 3 * 1024**3:
            raise RuntimeError('Insufficient free disk')
        revision = receive(work)
        signal.alarm(0)
        old = current.read_text().strip() if current.exists() else ''
        older = previous.read_text().strip() if previous.exists() else ''
        if old and not REV.fullmatch(old):
            raise RuntimeError('Invalid existing revision')
        # Docker receives only our staged bundle and the administrator-owned Dockerfile.
        shutil.copyfile(ROOT / 'Dockerfile', work / 'Dockerfile')
        with Path('/run/lock/studio-deploy.lock').open('a') as shared:
            fcntl.flock(shared, fcntl.LOCK_EX)
            tag = 'igames:' + revision
            if revision != old:
                subprocess.run(['docker', 'build', '--network=none', '--tag', tag, str(work)],
                               check=True, timeout=360)
            try:
                activate(revision)
                smoke_test(revision)
            except Exception:
                if old:
                    activate(old)
                    smoke_test(old)
                else:
                    subprocess.run(COMPOSE + ['down'], env=dict(os.environ, IMAGE_TAG=revision), check=True)
                raise
            if old and old != revision:
                record(previous, old)
            record(ROOT / '.env', 'IMAGE_TAG=' + revision)
            record(current, revision)
            if REV.fullmatch(older) and older not in (old, revision):
                subprocess.run(['docker', 'image', 'rm', 'igames:' + older], check=False)
            print('Healthy igames release', revision)


if __name__ == '__main__':
    deploy()
