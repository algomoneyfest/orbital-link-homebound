import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('pause_edits', Path(__file__).resolve().parent.parent / 'tools' / 'shorten-voice-pauses.py')
edits = importlib.util.module_from_spec(spec)
spec.loader.exec_module(edits)


class VoicePauseTests(unittest.TestCase):
    def test_only_the_middle_of_confirmed_long_internal_silence_is_removed(self):
        log = 'silence_start: 8.01\nsilence_end: 9.911417 | silence_duration: 1.901417'
        cuts = edits.silence_cuts(log, 11.62)
        self.assertEqual(cuts, [(8.31, 9.611417)])
        self.assertEqual(edits.kept_ranges(cuts, 11.62), [(0., 8.31), (9.611417, 11.62)])

    def test_short_pauses_and_file_edges_are_not_changed(self):
        log = 'silence_start: 0\nsilence_end: 2\nsilence_start: 3\nsilence_end: 4\nsilence_start: 7\nsilence_end: 9'
        self.assertEqual(edits.silence_cuts(log, 9), [])

    def test_unfinished_or_overlapping_detections_fail_closed(self):
        self.assertEqual(edits.silence_cuts('silence_start: 3', 9), [])
        for cuts in [[(3, 5), (4, 6)], [(4, 3)], [(0, 4)], [(3, 10)]]:
            with self.assertRaises(ValueError):
                edits.kept_ranges(cuts, 9)


if __name__ == '__main__':
    unittest.main()
