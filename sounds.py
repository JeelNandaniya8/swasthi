"""The same word in another script. Someone writes "Gas cylinder" and later asks for ગેસ, or for गैस, by voice.

A word is taken apart into its sounds, and those sounds become one pattern that the database can look for.
It is a plain rule of letters: nothing is sent anywhere, and no list of words has to be kept.
"""
import re

# One sound, as Latin letters write it, and as Gujarati writes it. Hindi letters stand 0x180 below the Gujarati ones.
LATIN = {
    'K': '(?:ck|kh?|ch(?=r|oo|e)|qu?|c)+', 'G': '(?:gh?)+', 'C': '(?:t?ch|c)+h?', 'J': '(?:jh?|z|dg|g(?=[eiy]))+', 'T': '(?:(?:gh)?th?)+', 'D': '(?:dh?)+',
    'N': 'n+', 'M': '[mn]+', 'P': 'p+', 'F': '(?:ph|f)+', 'B': '(?:bh?)+', 'Y': 'y', 'R': 'r+h?', 'L': 'l+', 'V': '(?:v|w)+h?', 'S': '(?:sh?|c(?=[eiy])|z)+', 'H': 'h',
}
GUJARATI = {'K': 'કખ', 'G': 'ગઘ', 'C': 'ચછ', 'J': 'જઝ', 'T': 'ટઠતથ', 'D': 'ડઢદધ', 'N': 'નણઙઞંઁ', 'M': 'મંઁ', 'P': 'પ', 'F': 'ફ', 'B': 'બભ', 'Y': 'ય', 'R': 'રઋૃ', 'L': 'લળ', 'V': 'વ', 'S': 'સશષ', 'H': 'હ'}
# Letters that are said in two ways: physics, chemistry, charger.
UNSURE = {'s': 'સશષઝ', 'ch': 'ચછકખ', 'g': 'ગઘજ'}
# A vowel is written in many ways, so only how it begins is held to.
VOWELS = {'a': 'ાઆઅ', 'e': 'ેૅૈએઍઐ', 'i': 'િીઇઈ', 'o': 'ોૌઓઔ', 'w': 'ૉઑ', 'u': 'ુૂઉઊ'}
HEARD = {'a': 'aew', 'e': 'ei', 'i': 'iae', 'o': 'owu', 'u': 'ua'}
SPELT = {'': 'au', 'a': 'a', 'e': 'eai', 'i': 'iey', 'o': 'ou', 'w': 'oa', 'u': 'uo'}
FRONT, BACK = 'ei', 'owu'
ENDINGS = 'નાં|ના|ની|નો|નું|નુ|ને|માં|મા|થી|વાળો|વાળી|ઓ|ો|એ'


def both(letters):
    """Gujarati letters, and the same ones in Hindi. An optional sign may not stand in Hindi, and then it is skipped."""
    return letters + ''.join(chr(ord(one) - 0x180) if '\u0a80' <= one <= '\u0aff' else one for one in letters)


INDIC = '\u0900-\u0963\u0966-\u097f\u0a80-\u0aff'
HALANT, NUKTA = both('્'), both('઼')
SIGN = {one: name for name, letters in VOWELS.items() for one in both(letters)}
SOUND = {one: name for name, letters in reversed(GUJARATI.items()) for one in both(letters)} | {one: 'M' for one in both('ંઁ')}
ANY = both(''.join(VOWELS.values()))
GLIDE = f"[{both('ય')}]"


def from_latin(word):
    """Sounds and vowels in turn: "gas" is G, a, S. A vowel is known by its first letter."""
    word = re.sub(r'ight', 'it', re.sub(r'x', 'ks', word))
    # The e that is not heard, but changes what comes before it: cake, rice.
    word = re.sub(r'a(?=[^aeiouy]e$)', 'ai', word)
    word = re.sub(r'sch(?=oo)', 'sk', word)
    units, at = [], 0
    while at < len(word):
        rest = word[at:]
        vowel = re.match('[aeiou]+|ay(?![aeiou])|y(?![aeiou])', rest)
        if vowel:
            units.append(({'ee': 'i', 'ea': 'i', 'oo': 'u', 'ai': 'e', 'ei': 'e', 'ay': 'e', 'y': 'i'}.get(vowel[0], vowel[0][0]), vowel[0], False))
            at += len(vowel[0])
            continue
        for name, letters in (('C', 't?ch(?!r)h?'), ('S', 's+h?|c(?=[eiy])|z(?=z)'), ('K', 'c?kh?|k+|ch|c+|q'), ('F', 'ph|f+'), ('G', 'g+h?'), ('J', 'j+h?|z+'),
                              ('T', 't+h?'), ('D', 'd+h?'), ('B', 'b+h?'), ('P', 'p+'), ('N', 'n+'), ('M', 'm+'), ('Y', 'y'), ('R', 'r+h?'), ('L', 'l+'), ('V', '[vw]+h?'), ('H', 'h')):
            found = re.match(letters, rest)
            if found:
                units.append((name, found[0], True))
                at += len(found[0])
                break
        else:
            return []
    return units


def from_indic(word):
    units = []
    for one in word:
        if one in SIGN:
            # ાઇ is one vowel, and what it begins with is enough.
            if not units or units[-1][2]:
                units.append((SIGN[one], one, False))
            elif SIGN[one] == 'i' and units[-1][0] == 'a':
                units[-1] = ('y', units[-1][1] + one, False)
        elif one in SOUND:
            units.append((SOUND[one], one, True))
        elif one in HALANT and units and units[-1][2]:
            units[-1] = (units[-1][0], units[-1][1] + one, True)
        elif one not in NUKTA and one not in '\u200c\u200d':
            return []
    # સ્ક and મ્મ: the same sound twice is heard once.
    return [unit for place, unit in enumerate(units) if not (place and unit[2] and units[place - 1][2] and units[place - 1][0] == unit[0] and units[place - 1][1][-1] in HALANT)]


def sounds_like(word):
    """A pattern for the same word in another script, or nothing when the word is too short to be sure of."""
    word = word.lower()
    latin = bool(re.fullmatch('[a-z]+', word))
    units = from_latin(word) if latin else from_indic(word) if re.fullmatch(f'[{INDIC}\u200c\u200d]+', word) else []
    steps = sum(unit[2] for unit in units) + bool(units and not units[0][2])
    if steps < 2 or not 3 <= len(word) + (not latin) <= 30:
        return ''
    sure = steps > 2
    return f'(?:{in_indic(units, sure, latin)})' + ('' if latin else f'|(?:{in_latin(units, sure)})')


def in_indic(units, sure, latin):
    made = ''
    for place, (name, letters, hard) in enumerate(units):
        last = place == len(units) - 1
        if hard:
            heard = both(latin and UNSURE.get(letters) or GUJARATI[name])
            group = f'[{heard}][{NUKTA}]?(?:[{HALANT}][{heard}])?[{HALANT}]?'
            silent = name == 'H' and latin and place and not last and units[place + 1][2]
            plural = latin and last and letters == 's' and len(units) > 3
            made += f'(?:{group})?' if silent or plural else group
            continue
        begins = HEARD[name] if latin else {'y': 'aei', 'e': 'ei', 'o': 'ow', 'w': 'owa'}.get(name, name)
        if sure:
            begins = 'aei' if name in FRONT + 'y' else 'awou' if name in BACK else 'aeiowu'
        some = f'{GLIDE}?[{both("".join(VOWELS[one] for one in begins))}]{GLIDE}?[{ANY}]*'
        # A short a has no sign of its own, and the e at the end of "rice" is not heard.
        quiet = latin and name in 'aue' and not last or last and letters == 'e' or sure and (not last or name == 'a')
        made += f'(?:{some})?' if quiet else some
    return f'(?:^|[^{INDIC}]){made}(?:{"|".join(ENDINGS.split("|") + [both(one)[len(one):] for one in ENDINGS.split("|")])}|का|की|के|को|में)?(?![{INDIC}])'


def in_latin(units, sure):
    made, before, between = '', '', ''
    for place, (name, letters, hard) in enumerate(units):
        last = place == len(units) - 1
        if not hard:
            begins = 'aiy' if name == 'y' else SPELT[name]
            if sure:
                begins = 'aeiy' if name in FRONT + 'y' else 'aou' if name in BACK else 'aeiou'
            made += f'[{begins}][aeiouy]*'
            before = name
            continue
        glide = name == 'Y' and place and not last and not units[place + 1][2]
        if name == 'S' and place and units[place - 1][0] == 'K' and units[place - 1][1][-1] in HALANT:
            # ક્સ is one letter in Latin.
            made = f"{made[:-len(LATIN['K'] + between)]}(?:x|{LATIN['K']}{between}{LATIN['S']})"
        else:
            made += LATIN[name] + ('?' if glide else '') if letters not in both('ઝ') else '(?:' + LATIN['J'] + '|s+)'
        if last:
            # કેક is written cake, but કામ is never came.
            made += '[ae]?' if sure else 'e?' if before in tuple('eiowuy') else ''
        elif units[place + 1][2]:
            # Two letters side by side: a short a may stand between them, unless they are joined.
            joined = letters[-1] in HALANT or name in 'NM' and letters in both('ંઁ')
            between = ('[aeiou]?' if sure else '' if joined else '[au]') if joined or not sure else '[aeiou]*'
            made += between
            before = ''
    return f"(?:^|[^[:alnum:]]){made}(?:'?s|es)?(?![[:alnum:]])"
