"""The split of the test list: each test is in one part, and the tests of one file spread over the parts."""
import unittest

from take_part import take_part

LISTING = ['Listing tests:'] + [
    '  [chromium-desktop] \u203a shell.spec.ts:%d:3 \u203a Shell \u203a test %d' % (line, line) for line in range(1, 8)
] + [
    '  [chromium-gallery] \u203a gallery/dialog.spec.ts:%d:5 \u203a Dialog \u203a slow test %d' % (line, line)
    for line in range(1, 13)
] + ['Total: 19 tests in 2 files']


class TakePart(unittest.TestCase):
    def test_each_test_is_in_exactly_one_part(self):
        for parts in (1, 2, 3, 4, 7):
            taken = [test for part in range(1, parts + 1) for test in take_part(LISTING, part, parts)]
            self.assertEqual(sorted(taken), sorted(line.strip() for line in LISTING[1:-1]))

    def test_the_lines_that_name_no_test_are_left_out(self):
        self.assertEqual(len(take_part(LISTING, 1, 1)), 19)

    def test_the_slow_tests_of_one_file_spread_over_the_parts(self):
        counts = [sum('slow test' in test for test in take_part(LISTING, part, 4)) for part in range(1, 5)]
        self.assertEqual(counts, [3, 3, 3, 3])

    def test_a_part_outside_the_range_is_refused(self):
        for part, parts in ((0, 4), (5, 4), (1, 0)):
            with self.assertRaises(ValueError):
                take_part(LISTING, part, parts)


if __name__ == '__main__':
    unittest.main()
