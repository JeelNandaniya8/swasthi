"""The word rules, made quick to start on a slow phone.

The rules that read a sentence are written with the plain names for "any letter" (\\p{L}, \\p{M}, \\p{N}). A browser
needs about a thousandth of a second to build each of those, and one sentence meets several hundred. So when a script is
sent, the names are written out as short lists of letters, which are ten to thirty times quicker to build. The source
stays readable, and scripts/check_javascript.sh runs the same language tests on the files as they are sent.

Latin, Gujarati and Devanagari are exact. Other scripts are taken as one block of letters, which is all a name needs.
"""
from functools import lru_cache
import re

LETTER = r"A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u02ff\u0370-\u08ff\u0904-\u0939\u093d\u0950\u0958-\u0961\u0971-\u0a80\u0a85-\u0ab9\u0abd\u0ad0\u0ae0-\u0ae1\u0af9\u0b00-\u1fff\u3040-\ud7ff"
MARK = r"\u0300-\u036f\u0900-\u0903\u093a-\u093c\u093e-\u094f\u0951-\u0957\u0962-\u0963\u0a81-\u0a83\u0abc\u0abe-\u0acd\u0ae2-\u0ae3\u0afa-\u0aff"
BOTH = r"A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u0963\u0971-\u0ae5\u0af9-\u1fff\u3040-\ud7ff"
NUMBER = r"0-9\u0966-\u096f\u0ae6-\u0aef"
ONE = {"L": LETTER, "M": MARK, "N": NUMBER}
NAMES = re.compile(r"(?:\\{1,2}p\{[LMN]\})+")


def _in_list(text, at, in_string):
    """Whether this place is inside [ ... ], where a list needs no brackets of its own."""
    start = text.rfind("\n", 0, at) + 1
    for place in range(at - 1, start - 1, -1):
        if text[place] in "[]":
            slashes = 0
            while place - 1 - slashes >= start and text[place - 1 - slashes] == "\\":
                slashes += 1
            if slashes == 0 or in_string and slashes % 2 == 0:
                # A bracket of the script itself, [/rule/, 'words'], holds a group or a quote before the name; a list of letters does not.
                return text[place] == "[" and not re.search(r"\(\?|'|/\^|new ", text[place + 1:at])
    return False


@lru_cache(maxsize=64)
def quick(text):
    def write(match):
        names, in_string = match.group(), match.group().startswith("\\\\")
        kinds = re.findall(r"\{(.)\}", names)
        if _in_list(text, match.start(), in_string):
            letters = BOTH if {"L", "M"} <= set(kinds) else "".join(ONE[kind] for kind in "LM" if kind in kinds)
            lists = letters + (NUMBER if "N" in kinds else "")
        else:
            lists = "".join(f"[{ONE[kind]}]" for kind in kinds)
        return lists.replace("\\", "\\\\") if in_string else lists

    return NAMES.sub(write, text)


if __name__ == "__main__":
    # python quick_words.py <folder>: the scripts as they are sent, for the tests.
    from pathlib import Path
    import sys

    for path in Path(__file__).parent.glob("*.js"):
        (Path(sys.argv[1]) / path.name).write_text(quick(path.read_text(encoding="utf-8")), encoding="utf-8")
