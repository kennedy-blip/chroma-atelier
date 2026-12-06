import unittest
from python_chroma.color_science import hex_to_rgb, rgb_to_hex, rgb_to_oklch, contrast_ratio
from python_chroma.harmony_moodboard_engine import harmony_hues, moodboard_layout

class ColorScienceTests(unittest.TestCase):
    def test_hex_round_trip(self): self.assertEqual(rgb_to_hex(hex_to_rgb('#3B82F6')),'#3B82F6')
    def test_blue_oklch(self):
        L,C,h=rgb_to_oklch(hex_to_rgb('#3B82F6'))
        self.assertAlmostEqual(L,.6232,places=3);self.assertAlmostEqual(C,.1883,places=3);self.assertAlmostEqual(h,259.8,places=0)
    def test_contrast(self): self.assertAlmostEqual(contrast_ratio('#000000','#FFFFFF'),21.0)
    def test_harmony(self): self.assertEqual(len(harmony_hues(20,'triadic')),3)
    def test_layout(self): self.assertEqual(len(moodboard_layout([{'id':'a'},{'id':'b'}])),2)

if __name__=='__main__':unittest.main()
