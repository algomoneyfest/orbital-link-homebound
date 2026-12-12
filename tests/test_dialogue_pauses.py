import array
import importlib.util
import math
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('dialogue_pauses', ROOT / 'tools' / 'trim-dialogue-pauses.py')
pauses = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pauses)


class DialoguePausesTests(unittest.TestCase):
    def test_spoken_samples_keep_duration_pitch_and_values_while_a_long_silent_middle_is_shortened(self):
        rate = 24000
        phrase = array.array('h', [round(4000 * math.sin(2 * math.pi * 220 * i / rate)) for i in range(rate)])
        samples = phrase + array.array('h', [0] * (rate * 2)) + phrase
        edited, edits = pauses.shorten_gaps(samples)
        self.assertEqual(edited[:rate], phrase)
        self.assertEqual(edited[-rate:], phrase)
        self.assertEqual(len(edited), round(rate * 2.6))
        self.assertEqual(len(edits), 1)
        self.assertAlmostEqual(edits[0]['removedSeconds'], 1.4)

    def test_normal_breaths_beginning_end_and_quiet_but_audible_material_are_not_removed(self):
        for samples in [array.array('h', [0] * 48000), array.array('h', [1000] * 24000 + [0] * 12000 + [1000] * 24000), array.array('h', [1000] * 24000 + [100] * 48000 + [1000] * 24000)]:
            edited, edits = pauses.shorten_gaps(samples)
            self.assertEqual(samples, edited); self.assertEqual(edits, [])


if __name__ == '__main__':
    unittest.main()
