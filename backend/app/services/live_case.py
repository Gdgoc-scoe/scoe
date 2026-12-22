"""The murder mystery verdict form: "The Last Guest". Players choose answers instead of typing them.

The options go to players with the round's settings; the right answers stay on the server. An entry is
stored as one "FIELD: value" line per question, so the ZIP download and the admin list stay readable.
"""

FORM = [
    {"key": "CULPRIT", "label": "Culprit", "multi": False,
     "options": ["Nisha Kapoor", "Dev Sethi", "Kabir Malhotra"],
     "answer": ["Kabir Malhotra"]},
    {"key": "MOTIVE", "label": "Motive", "multi": False,
     "options": ["Personal revenge", "Financial dispute", "Professional rivalry", "Personal relationship conflict", "Other"],
     "answer": ["Financial dispute"]},
    {"key": "KEY_EVIDENCE", "label": "Key evidence", "multi": True,
     "options": [
         "Financial records found in the study",
         "A handwritten note discovered in the study",
         "Statements made by the suspects during interrogation",
         "Suspects' whereabouts during the evening",
         "Differences between the suspects' accounts and the established timeline",
         "Events surrounding Aarav's final announcement",
     ],
     "answer": [
         "Financial records found in the study",
         "A handwritten note discovered in the study",
         "Statements made by the suspects during interrogation",
         "Suspects' whereabouts during the evening",
         "Differences between the suspects' accounts and the established timeline",
     ]},
    {"key": "CONTRADICTION", "label": "Biggest contradiction", "multi": False,
     "options": [
         "Inconsistency in a suspect's statement",
         "Conflict between a suspect's alibi and the timeline",
         "Contradictory accounts of the evening's events",
         "Discrepancy between the available evidence and a suspect's explanation",
     ],
     "answer": ["Conflict between a suspect's alibi and the timeline"]},
]
TEXT_FIELDS = ["TEAM_NAME", "TEAM_MEMBERS"]
FIELDS = ["ROOM", "PLAYER", *TEXT_FIELDS, *(q["key"] for q in FORM)]
SEP = " | "  # between several chosen evidence items


def public_form() -> list[dict]:
    return [{k: v for k, v in q.items() if k != "answer"} for q in FORM]


def parse(content: str) -> dict[str, str]:
    out = {k: "" for k in FIELDS}
    for line in (content or "").splitlines():
        key, sep, value = line.partition(":")
        key = key.strip().upper().replace(" ", "_")
        if sep and key in out:
            out[key] = value.strip()
    return out


def correctness(content: str) -> float:
    """0 to 1. Culprit, motive and contradiction count one each. Evidence counts one too: right picks
    minus wrong ones, out of the right ones, so ticking everything does not pay."""
    given = parse(content)
    total = 0.0
    for q in FORM:
        picked = {p.strip() for p in given[q["key"]].split(SEP) if p.strip()}
        right = set(q["answer"])
        if q["multi"]:
            total += max(0.0, (len(picked & right) - len(picked - right)) / len(right))
        else:
            total += float(picked == right)
    return total / len(FORM)
