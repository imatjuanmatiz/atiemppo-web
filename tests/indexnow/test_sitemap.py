"""Ejecutar con python3 -B tests/indexnow/test_sitemap.py. No se usa la red."""
import os
from pathlib import Path
import textwrap
import unittest
from unittest.mock import Mock, patch


ROOT = Path(__file__).resolve().parents[2]
SHA = "a" * 40
XML = b'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://atiemppo.com/</loc></url></urlset>'


class PublishedSitemap(unittest.TestCase):
    def setUp(self):
        workflow = (ROOT / ".github/workflows/indexnow.yml").read_text()
        script = textwrap.dedent(workflow.split("shell: python3 {0}\n        run: |\n", 1)[1])
        self.ns = {}
        exec(script.split("raise SystemExit(main())")[0], self.ns)
        self.ns["summary"] = Mock()
        self.ns["log"] = Mock()
        self.ns["fetch"] = Mock()
        self.ns["time"] = Mock()
        self.ns["time"].monotonic.side_effect = [100, 103]
        template = (ROOT / "sitemap.xml").read_text()
        marker = "<!-- pages-revision:{{ site.github.build_revision }} -->"
        self.assertIn(marker, template)
        self.current = marker.replace("{{ site.github.build_revision }}", SHA).encode() + XML

    def load(self, revision, *results):
        self.ns["fetch"].side_effect = results
        with patch.dict(os.environ, PAGES_REVISION=revision):
            return self.ns["published_sitemap"]()

    def test_exact_revision_reuses_first_response(self):
        status, body = self.load(SHA, (200, self.current))
        self.assertEqual(status, 200)
        self.assertEqual(self.ns["urls_from_sitemap"](body), ["https://atiemppo.com/"])
        self.ns["fetch"].assert_called_once_with(self.ns["SITEMAP_URL"])
        self.ns["time"].sleep.assert_not_called()

    def test_old_missing_invalid_or_unavailable_retries_once(self):
        for first in ((200, self.current.replace(SHA.encode(), b"b" * 40)), (200, XML),
                      (200, self.current[:-1]), (503, b""), TimeoutError()):
            with self.subTest(first=first):
                self.ns["time"].monotonic.side_effect = [100, 103]
                self.ns["time"].sleep.reset_mock()
                self.ns["fetch"].reset_mock()
                self.assertEqual(self.load(SHA, first, (200, XML)), (200, XML))
                self.ns["time"].sleep.assert_called_once_with(57)
                self.assertEqual(self.ns["fetch"].call_count, 2)

    def test_manual_dispatch_keeps_single_delayed_read(self):
        self.assertEqual(self.load("", (200, XML)), (200, XML))
        self.ns["time"].sleep.assert_called_once_with(57)
        self.ns["fetch"].assert_called_once_with(self.ns["SITEMAP_URL"])


if __name__ == "__main__":
    unittest.main()
