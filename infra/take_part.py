"""Give one browser job its part of the tests.

The input is the output of `playwright test --list`. Part k of n takes each
test whose position in that list is k, k + n, k + 2n and so on. The slow tests
of one file then go to each part in equal numbers, so the parts take about the
same time. A split of the list into n pieces in a row gives one part most of
the slow tests. The output is a file for the `--test-list` option.
"""
import io
import sys


def take_part(lines, part, parts):
    """The test lines of this part. A line of the list that names a test holds the separator of its path."""
    if not 1 <= part <= parts:
        raise ValueError('The part must be from 1 to %d, got %d' % (parts, part))
    tests = [line.strip() for line in lines if ' \u203a ' in line]
    return tests[part - 1::parts]


def main():
    part, parts = (int(argument) for argument in sys.argv[1:3])
    tests = take_part(io.TextIOWrapper(sys.stdin.buffer, encoding='utf-8'), part, parts)
    if not tests:
        raise SystemExit('No test for part %d of %d' % (part, parts))
    sys.stdout.buffer.write(('\n'.join(tests) + '\n').encode('utf-8'))


if __name__ == '__main__':
    main()
