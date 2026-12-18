"""The wait for the build results: found at once, found later, a failed build job and no result in time."""
import unittest
import urllib.error

import wait_for_artifacts
from wait_for_artifacts import NoResult, failed_producers, find, wait

PACKAGE = 'igames-release-' + 'd' * 40 + '-attempt-1.tar.gz'
GALLERY = 'igames-gallery-' + 'd' * 40 + '-attempt-1.tar.gz'
WANTED = {'package': PACKAGE, 'gallery': GALLERY}


def artifact(name, identifier, sha256='a' * 64, **changes):
    result = {'id': identifier, 'name': name, 'expired': False, 'digest': 'sha256:' + sha256}
    result.update(changes)
    return result


def job(name, status='in_progress', conclusion=None):
    return {'name': name, 'status': status, 'conclusion': conclusion}


class Clock:
    """Each sleep moves the time on, so a test takes no real time."""

    def __init__(self):
        self.now = 0
        self.sleeps = 0

    def read(self):
        return self.now

    def sleep(self, seconds):
        self.now += seconds
        self.sleeps += 1


def answers(*lists):
    """Each read gives the next list; the last list stays."""
    remaining = list(lists)

    def read():
        answer = remaining[0] if len(remaining) == 1 else remaining.pop(0)
        if isinstance(answer, Exception):
            raise answer
        return answer
    return read


class Wait(unittest.TestCase):
    def wait(self, artifacts, jobs=None):
        clock = Clock()
        result = wait(WANTED, artifacts, jobs or answers([]), clock.read, clock.sleep)
        return result, clock

    def test_results_that_are_there_need_no_wait(self):
        result, clock = self.wait(answers([artifact(GALLERY, 2, 'b' * 64), artifact(PACKAGE, 1)]))
        self.assertEqual(result, {'package': (1, 'a' * 64), 'gallery': (2, 'b' * 64)})
        self.assertEqual(clock.sleeps, 0)

    def test_each_result_is_taken_when_it_comes(self):
        result, clock = self.wait(answers([], [artifact(PACKAGE, 1)], [artifact(PACKAGE, 1)],
                                          [artifact(PACKAGE, 1), artifact(GALLERY, 2)]))
        self.assertEqual(result, {'package': (1, 'a' * 64), 'gallery': (2, 'a' * 64)})
        self.assertEqual(clock.sleeps, 3)

    def test_a_result_of_another_tree_or_attempt_is_not_taken(self):
        other = 'igames-release-' + 'e' * 40 + '-attempt-1.tar.gz'
        earlier = PACKAGE.replace('attempt-1', 'attempt-2')
        with self.assertRaises(NoResult) as raised:
            self.wait(answers([artifact(other, 1), artifact(earlier, 3), artifact(GALLERY, 2)]))
        self.assertIn(PACKAGE, str(raised.exception))
        self.assertNotIn(GALLERY, str(raised.exception))

    def test_a_failed_build_job_ends_the_wait_at_once(self):
        jobs = answers([job('Checks / Release package', 'completed', 'failure'), job('Checks / Gallery build')])
        clock = Clock()
        with self.assertRaises(NoResult) as raised:
            wait(WANTED, answers([]), jobs, clock.read, clock.sleep)
        self.assertEqual(str(raised.exception), 'These build jobs did not pass: Release package')
        self.assertEqual(clock.sleeps, 0)

    def test_a_failed_job_does_not_count_when_its_result_is_there(self):
        jobs = answers([job('Release package', 'completed', 'failure'), job('Gallery build', 'completed', 'success')])
        result, _ = self.wait(answers([artifact(PACKAGE, 1)], [artifact(PACKAGE, 1), artifact(GALLERY, 2)]), jobs)
        self.assertEqual(sorted(result), ['gallery', 'package'])

    def test_no_result_in_time_ends_the_wait(self):
        clock = Clock()
        with self.assertRaises(NoResult) as raised:
            wait(WANTED, answers([]), answers([job('Checks / Release package'), job('Checks / Gallery build')]),
                 clock.read, clock.sleep)
        self.assertIn('No build result after 300 seconds', str(raised.exception))
        self.assertEqual(clock.now, wait_for_artifacts.TIMEOUT_SECONDS)

    def test_an_api_that_does_not_answer_for_a_moment_is_read_again(self):
        result, clock = self.wait(answers(urllib.error.URLError('limit'), [artifact(PACKAGE, 1), artifact(GALLERY, 2)]))
        self.assertEqual(sorted(result), ['gallery', 'package'])
        self.assertEqual(clock.sleeps, 1)


class Find(unittest.TestCase):
    def test_an_artifact_needs_one_match_a_digest_and_must_not_be_expired(self):
        self.assertEqual(find([artifact(PACKAGE, 1)], PACKAGE), (1, 'a' * 64))
        for artifacts in ([], [artifact(PACKAGE, 1), artifact(PACKAGE, 2)], [artifact(PACKAGE, 1, expired=True)],
                          [artifact(PACKAGE, 1, digest=None)], [artifact(PACKAGE, 1, digest='sha1:' + 'a' * 40)],
                          [artifact(PACKAGE, '1')]):
            self.assertIsNone(find(artifacts, PACKAGE))


class FailedProducers(unittest.TestCase):
    def test_only_the_named_build_jobs_that_ended_without_success_count(self):
        jobs = [job('Checks / Release package', 'completed', 'cancelled'), job('Gallery build', 'completed', 'success'),
                job('Checks / Quality checks', 'completed', 'failure'), job('Checks / Browser tests (webkit, 1 of 7)')]
        self.assertEqual(failed_producers(jobs, ['package', 'gallery']), ['Release package'])
        self.assertEqual(failed_producers(jobs, ['gallery']), [])


if __name__ == '__main__':
    unittest.main()
