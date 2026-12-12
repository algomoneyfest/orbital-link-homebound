import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('voice_production', ROOT / 'tools' / 'produce-voices.py')
production = importlib.util.module_from_spec(spec)
spec.loader.exec_module(production)


class VoiceProductionTests(unittest.TestCase):
    def test_normal_production_preserves_a_selected_retake_but_not_stale_or_changed_audio(self):
        with tempfile.TemporaryDirectory(prefix='orbital-voice-test-') as directory:
            destination = Path(directory)
            path = destination / 'retake.mp3'
            path.write_bytes(b'reviewed recording')
            job = {'text': 'Everyone is home.', 'locale': 'en', 'speaker': 'ori'}
            previous = {**job, 'selection': {'reason': 'technical comparison'}, 'file': path.name, 'audioSha256': production.audio_fingerprint(path)}
            self.assertTrue(production.keep_selected_take(previous, job, destination))
            self.assertFalse(production.keep_selected_take(previous, {**job, 'text': 'New script'}, destination))
            path.write_bytes(b'changed recording')
            self.assertFalse(production.keep_selected_take(previous, job, destination))

    def test_fingerprint_identifies_recorded_bytes_not_only_the_script_or_name(self):
        with tempfile.TemporaryDirectory(prefix='orbital-voice-test-') as directory:
            path = Path(directory) / 'same-name.mp3'
            path.write_bytes(b'first fixture recording')
            first = production.audio_fingerprint(path)
            self.assertEqual(len(first), 64)
            self.assertEqual(first, production.audio_fingerprint(path))
            path.write_bytes(b'different fixture recording')
            self.assertNotEqual(first, production.audio_fingerprint(path))

    def test_manifest_is_atomic_utf8_and_persists_casting_metadata(self):
        with tempfile.TemporaryDirectory(prefix='orbital-voice-test-') as directory:
            path = Path(directory) / 'manifest.json'
            value = {'clips': {'es/sera': {'casting': 'capitana sintética'}}}
            production.save_manifest(path, value)
            self.assertEqual(json.loads(path.read_text('utf-8')), value)
            self.assertNotIn(b'\r\n', path.read_bytes())
            self.assertFalse(path.with_suffix('.pending.json').exists())
            value['clips']['es/sera']['casting'] = 'Kokoro af_sarah'
            production.save_manifest(path, value)
            self.assertEqual(json.loads(path.read_text('utf-8')), value)

    def test_a_second_producer_cannot_overwrite_the_live_selection(self):
        with tempfile.TemporaryDirectory(prefix='orbital-voice-test-') as directory:
            path = Path(directory)
            with production.production_lock(path):
                self.assertTrue((path / '.production.lock').is_file())
                with self.assertRaisesRegex(RuntimeError, 'Another production'):
                    with production.production_lock(path):
                        self.fail('Second producer must not enter')
            self.assertFalse((path / '.production.lock').exists())

    def test_errors_release_only_the_lock_owned_by_this_process(self):
        with tempfile.TemporaryDirectory(prefix='orbital-voice-test-') as directory:
            path = Path(directory)
            with self.assertRaisesRegex(ValueError, 'fixture'):
                with production.production_lock(path):
                    raise ValueError('fixture')
            self.assertFalse((path / '.production.lock').exists())


if __name__ == '__main__':
    unittest.main()
