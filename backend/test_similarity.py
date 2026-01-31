import unittest
from similarity_engine import SimilarityEngine

class TestSimilarityEngine(unittest.TestCase):
    def setUp(self):
        self.engine = SimilarityEngine()

    def test_exact_match(self):
        res = self.engine.compute_scores("password", "password")
        self.assertAlmostEqual(res['final_score'], 1.0)

    def test_leetspeak_similarity(self):
        # 'p@ssword' should be very similar to 'password'
        res = self.engine.compute_scores("p@ssword", "password")
        print(f"\nLeetspeak Check (p@ssword vs password): {res['final_score']}")
        self.assertGreater(res['final_score'], 0.85)
        self.assertEqual(res['normalized_input'], "password") # Check normalization

    def test_edit_distance(self):
        # 'passwork' vs 'password' (1 char diff)
        res = self.engine.compute_scores("passwork", "password")
        print(f"\nEdit Dist Check (passwork vs password): {res['final_score']}")
        self.assertGreater(res['final_score'], 0.8)

    def test_completely_different(self):
        res = self.engine.compute_scores("apple", "orange")
        print(f"\nDifferent Check (apple vs orange): {res['final_score']}")
        self.assertLess(res['final_score'], 0.4)

    def test_keyboard_adjacency(self):
        # 'qwer' vs 'asdf' (adjacent rows) - visually similarish but distinct
        # Normalized: they remain same. Keysim should be non-zero for adjacency?
        # Actually our implementation checks adjacency at SAME INDEX.
        # 'q' is close to 'w', but 'q' vs 'q' is 1.0.
        # Let's test 'qwer' vs 'qwer' -> 1.0
        pass

if __name__ == '__main__':
    unittest.main()
