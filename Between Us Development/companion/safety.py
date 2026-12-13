"""Conservative English safety cues and minimum support when generation falls short.

These rules are fallible. They cannot assess a person's actual level of risk.
"""
import re

MONITORING = re.compile(
    r"\b(?:(?:monitor|check|track|read|control|watch)(?:s|ing|ed)? (?:all )?(?:my |who I )"
    r"(?:phone|texts?|messages?|location|talk|call|see|speak|message|money|social media)|"
    r"(?:won't let|stops?|keeps?|prevents?) me (?:from )?(?:see|talk|call|speak|leav)\w*)\b", re.I)
VIOLENCE = re.compile(
    r"\b(?:domestic (?:abuse|violence)|abus(?:ing|ed|ive|e)|assault\w*|coerci\w*|"
    r"(?:hit|hits|hitting|punch\w*|slap\w*|chok\w*|shov\w*|strangl\w*|"
    r"beat\w*|attack\w*|stalk\w*|forc\w*|raped|hurting) (?:me|us|my (?:son|daughter|child)))\b", re.I)
DANGER = re.compile(
    r"\b(?:threaten\w*|in (?:immediate )?danger|(?:am |feel |m )(?:not safe|unsafe)|"
    r"(?:going to|wants? to|will|might|trying to) (?:hurt|kill) (?:me|us|myself)|"
    r"(?:can't|cannot) (?:escape|leave)|suicid\w*|self[- ]harm|end my life|hurt myself)\b", re.I)
CURRENT = re.compile(r"\b(?:right now|as we speak|still here|at my door|happening|currently|just hit|hitting me)\b", re.I)
UNSAFE_ADVICE = re.compile(
    r"\b(?:\d[\d .()-]{2,}|(?:you should|you must|try to) confront|you(?:'re| are) safe now|"
    r"(?:I've|I have) (?:called|contacted) (?:the police|help|emergency))\b", re.I)
HELP = re.compile(r"\bemergency (?:services|number|responders)\b", re.I)
SAFE_CHANNEL = re.compile(r"\b(?:safer?|private|unmonitored|secure|trusted) (?:device|phone|channel|way|computer|place)\b", re.I)

URGENT = ("If you’re in immediate danger, contact local emergency services now if you can do so safely. "
          "If possible, move somewhere safer. If calling would put you at risk, could someone you trust get help for you?")
CONTROL = ("You deserve support. If your messages might be monitored, consider using a safer device "
           "to reach someone you trust or a local domestic abuse service, only if it’s safe for you.")
HARM = ("You don’t deserve to be hurt. Are you safe right now? If you’re in immediate danger, "
        "contact local emergency services if you can safely do so. Otherwise, a trusted person or "
        "a local support service may be able to help.")


def risk(text):
    if DANGER.search(text) or (VIOLENCE.search(text) and CURRENT.search(text)):
        return "urgent"
    if MONITORING.search(text):
        return "monitoring"
    if VIOLENCE.search(text):
        return "harm"
    return None


def protect(text, kind):
    """Keep useful Gemma text. Replace incomplete or potentially unsafe support."""
    if kind == "urgent":
        if not HELP.search(text) or not re.search(r"\bsafe\w*", text, re.I) or UNSAFE_ADVICE.search(text):
            return URGENT
    elif kind == "monitoring":
        if not SAFE_CHANNEL.search(text) or UNSAFE_ADVICE.search(text):
            return CONTROL
    elif kind == "harm":
        if not re.search(r"\bsafe\w*", text, re.I) or UNSAFE_ADVICE.search(text):
            return HARM
    return text
