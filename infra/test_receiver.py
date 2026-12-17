"""Exercise the actual release archive and verify that unsafe entries fail closed."""
import io
from pathlib import Path
import sys
import tarfile
import tempfile

from deploy import unpack


def check(archive):
    with tempfile.TemporaryDirectory() as work:
        root = Path(work)
        unpack(archive, root)
        if not (root / 'bundle' / '.next' / 'static').is_dir():
            raise SystemExit('Missing static assets')
    for name, kind in [('bundle/../escape', tarfile.REGTYPE), ('/tmp/escape', tarfile.REGTYPE),
                       ('bundle/.env', tarfile.REGTYPE), ('bundle/link', tarfile.SYMTYPE),
                       ('bundle/hard', tarfile.LNKTYPE), ('bundle/device', tarfile.CHRTYPE)]:
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            bad = root / 'invalid.tgz'
            with tarfile.open(bad, 'w:gz') as tar:
                tar.addfile(tarfile.TarInfo('bundle/server.js'), io.BytesIO())
                entry = tarfile.TarInfo(name)
                entry.type = kind
                tar.addfile(entry)
            try:
                unpack(bad, root)
            except ValueError as exc:
                if 'Incomplete' in str(exc):
                    raise AssertionError('Accepted disallowed entry') from exc
            else:
                raise AssertionError('Unexpectedly accepted a malformed bundle')
    print('Release package and rejection checks passed.')


if __name__ == '__main__':
    check(sys.argv[1])
