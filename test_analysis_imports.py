"""Keep the analysis pipeline independent of optional image arithmetic."""

import ast
import json
from pathlib import Path
import subprocess
import unittest


ROOT = Path(__file__).resolve().parent
BLOCKED = {"ImageMath", "_imagingmath"}


def uses_image_math(source):
    tree = ast.parse(source)
    aliases = {"PIL"}
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for item in node.names:
                if item.name == "PIL":
                    aliases.add(item.asname or "PIL")
                if item.name in {"PIL." + name for name in BLOCKED}:
                    return True
        if isinstance(node, ast.ImportFrom):
            if node.module == "PIL" and any(a.name in BLOCKED for a in node.names):
                return True
            if node.module in {"PIL." + name for name in BLOCKED}:
                return True
    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute) and node.attr in BLOCKED:
            if isinstance(node.value, ast.Name) and node.value.id in aliases:
                return True
        if isinstance(node, ast.Call) and node.args:
            fn = node.func
            if getattr(fn, "id", None) == "__import__" or getattr(fn, "attr", None) == "import_module":
                if isinstance(node.args[0], ast.Constant) and node.args[0].value in {
                    "PIL." + name for name in BLOCKED
                }:
                    return True
    return False


class AnalysisImports(unittest.TestCase):
    def test_policy(self):
        for sample in (
            "from PIL import ImageMath as math",
            "import PIL._imagingmath",
            "from PIL.ImageMath import eval",
            "import PIL as p; p.ImageMath",
            "importlib.import_module('PIL.ImageMath')",
        ):
            self.assertTrue(uses_image_math(sample))
        self.assertFalse(uses_image_math("from PIL import Image"))

    def test_tracked_analysis_sources(self):
        # Inspect code without executing notebook cells or importing packages.
        paths = subprocess.check_output(
            ["git", "ls-files", "-z", "--", "*.py", "*.ipynb"], cwd=ROOT
        ).decode().split("\0")
        self.assertTrue(any(p.endswith(".ipynb") for p in paths))
        for path in filter(None, paths):
            source = (ROOT / path).read_text(encoding="utf-8-sig")
            cells = [source]
            if path.endswith(".ipynb"):
                cells = [
                    "".join(cell["source"]) for cell in json.loads(source)["cells"]
                    if cell["cell_type"] == "code"
                ]
            for index, cell in enumerate(cells):
                with self.subTest(path=path, cell=index):
                    self.assertFalse(uses_image_math(cell), "Review image arithmetic dependency")
