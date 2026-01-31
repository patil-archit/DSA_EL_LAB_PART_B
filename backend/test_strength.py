import unittest
from strength_engine import StrengthEngine

class TestStrengthEngine(unittest.TestCase):
    def setUp(self):
        self.engine = StrengthEngine()

    def test_weak_password(self):
        res = self.engine.analyze("123456")
        print(f"\nWeak Check (123456): {res['score']} - {res['warnings']}")
        self.assertLess(res['score'], 40)
        self.assertIn("Too short (<8 chars)", res['warnings'])

    def test_keyboard_walk(self):
        res = self.engine.analyze("qwertyuiop")
        print(f"\nWalk Check (qwertyuiop): {res['score']} - {res['warnings']}")
        self.assertTrue(res['metrics']['keyboard_walk'])

    def test_dictionary_match(self):
        # 'p@ssword' should match 'password' in BK-Tree via canonicalization
        res = self.engine.analyze("p@ssword")
        print(f"\nDict Check (p@ssword): {res['score']} - {res['warnings']}")
        self.assertTrue(res['metrics']['dictionary_match'])

    def test_strong_password(self):
        res = self.engine.analyze("CorrectHorseBatteryStaple")
        print(f"\nStrong Check (CorrectHorseBatteryStaple): {res['score']} - {res['metrics']}")
        self.assertGreater(res['score'], 80)
        self.assertEqual(res['tier'], "Cryptographically Strong")

if __name__ == '__main__':
    unittest.main()
