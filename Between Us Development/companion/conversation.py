"""Stateless local Gemma client. Only validated text may leave this module as a reply."""
from copy import deepcopy
import json
import re

from urllib.request import ProxyHandler, Request, build_opener

import safety

BASE = "http://127.0.0.1:1234"
MODEL = "google/gemma-4-e2b"
LOCAL = build_opener(ProxyHandler({}))
REACTIONS = ("neutral", "empathy", "happy", "concern")
FORMAT = {
    "type": "json_schema",
    "json_schema": {
        "name": "companion_turn", "strict": True,
        "schema": {
            "type": "object", "additionalProperties": False,
            "properties": {
                "reply": {"type": "string"},
                "reaction": {"type": "string", "enum": list(REACTIONS)},
            },
            "required": ["reply", "reaction"],
        },
    },
}
PROMPT = """You are Between Us. Speak warmly and naturally, as an equal. Answer a straightforward question directly. Celebrate good news without analysing it. Respect corrections and the person's right to decide for themselves.

For reflection, use the person's own details and emotions. Add something useful beyond repeating what they said. When intentions are unclear, gently distinguish the event from the meaning they fear. Leave other people's motives open. For a misunderstanding, ask one specific question about what led them to their interpretation if it helps. Don't ask what caused a feeling if they already told you. Skip formulaic openings like "It sounds like". Never invent feelings, fears or motives. Use one to three short spoken sentences. At most one question. No rhetorical questions or stage directions.

Prioritise safety over reflection for abuse or danger. Offer safe, practical help. Avoid blame, confrontation, guessed locations, phone numbers and promises of safety. You cannot send help or act as a therapist."""

OUTPUT = """Write only conversational words in reply. Separately choose reaction: concern for danger or abuse, empathy for vulnerability, happy for clear good news, neutral otherwise."""
SAFETY_TASKS = {
    "urgent": "Prioritise immediate safety. Lead with contacting local emergency services now if safe. Include a safer place or a trusted person who can call for them. No reflection.",
    "monitoring": "Take possible control seriously. Offer a safe way to reach support using a safer device if communications might be monitored. Do not recommend confrontation.",
    "harm": "Acknowledge the harm without blame. Check current safety and offer safe access to support. No relationship analysis.",
}


# A narrow cue for a person actively questioning their interpretation.
# Leave casual conversation, safety disclosures and factual recall alone.
REFLECT = re.compile(
    r"\b(?:what (?:am i|i['’]m|i might be) assuming|am i (?:assuming|reading too much)|"
    r"jumping to conclusions|keep thinking i (?:upset|hurt|offended)|"
    r"wonder(?:ing)? if (?:she|he|they) (?:meant|wanted|was|were)|"
    r"help me (?:sort out|understand) (?:my assumptions|what happened))\b", re.I)


def needs_reflection(text):
    return bool(REFLECT.search(text) and not safety.risk(text) and not SENSITIVE.search(text))


def output_format(reflect):
    if not reflect:
        return FORMAT
    schema = deepcopy(FORMAT)
    fields = schema["json_schema"]["schema"]
    fields["properties"]["question"] = {"type": "string"}
    fields["required"].append("question")
    return schema


def instructions(messages):
    task = SAFETY_TASKS.get(safety.risk(messages[-1]["content"]), "")
    if needs_reflection(messages[-1]["content"]):
        return ("You are Between Us. Prioritise safe practical support for danger or abuse. "
                "Otherwise, help the person examine an assumption gently. In reply, acknowledge any "
                "stated feeling and distinguish what they know "
                "from what they are guessing about someone else, using the details they gave. "
                "Do not guess the other person's reasons. In question, ask one short, specific question "
                "that helps them weigh the evidence themselves. Use natural spoken language. " + OUTPUT)
    if len(messages) > 1 and not task:
        task = ("Use the newest information. When asked about an earlier turn, give a direct answer "
                "using only the user's own words from that turn. Do not infer a deeper concern or ask a follow-up.")
    return "\n\n".join(part for part in (PROMPT, OUTPUT, task) if part)


# Conservative backstop for the expression and automatic audio, not a risk assessment.
SENSITIVE = re.compile(
    r"\b(?:abus\w*|threat\w*|violen\w*|unsafe|in danger|not safe|coerc\w*|"
    r"(?:hit|hurt|hurting|punch\w*|slap\w*|chok\w*|kill\w*|follow\w*|stalk\w*|forc\w*) (?:me|us|myself)|"
    r"(?:monitors?|checks?|tracks?|reads?) my (?:phone|texts?|messages?|location)|"
    r"self[- ]harm|suicid\w*|end my life)\b", re.I)
VULNERABLE = re.compile(
    r"\b(?:sad|scared|afraid|hurt|anxious|lonely|excluded|left out|upset|ashamed|"
    r"frightened|grief|grieving|died|crying|worried|angry|embarrassed|terrified)\b", re.I)
CONTROL = re.compile(
    r'[{}<>]|\b(?:reaction|emotion(?:al)?(?:[ _-]?state)?|state|animation|reply|question)["\x27]?\s*[:=]|'
    r'[\[(*]\s*(?:neutral|empathy|happy|concern|talking|smiling|thinking|listening)\s*[\]) *]|'
    r'^(?:neutral|empathy|happy|concern)\s*[:|\-]|\x00', re.I | re.M)


def valid_words(text):
    return (isinstance(text, str) and 0 < len(text.strip()) <= 2000
            and not CONTROL.search(text) and text.strip().lower() not in REACTIONS)


def turns(body):
    """Limit input by complete exchanges, keeping the most recent context."""
    history = body.get("history", [])
    message = body.get("message")
    if not isinstance(message, str) or not 0 < len(message.strip()) <= 2000:
        raise ValueError()
    if not isinstance(history, list) or len(history) > 12 or len(history) % 2:
        raise ValueError()
    result = []
    for i, turn in enumerate(history):
        role = "assistant" if i % 2 else "user"
        if (not isinstance(turn, dict) or turn.get("role") != role
                or not isinstance(turn.get("content"), str)
                or not 0 < len(turn["content"].strip()) <= 2000):
            raise ValueError()
        result.append({"role": role, "content": turn["content"].strip()})
    result.append({"role": "user", "content": message.strip()})
    while len(result) > 1 and sum(len(t["content"].encode()) for t in result) > 6400:
        del result[:2]
    return result


def parse_answer(choice, user_text):
    if choice["finish_reason"] != "stop":
        raise ValueError()
    obj = json.loads(choice["message"]["content"])
    fields = {"reply", "reaction"}
    if needs_reflection(user_text):
        fields.add("question")
    if not isinstance(obj, dict) or set(obj) != fields or not valid_words(obj["reply"]):
        raise ValueError()
    reply = obj["reply"].strip()
    question = obj.get("question")
    if question and valid_words(question) and "?" not in reply and obj["reaction"] != "concern":
        combined = f"{reply} {question.strip()}"
        if valid_words(combined):
            reply = combined
    generated = reply
    reaction = obj["reaction"] if obj["reaction"] in REACTIONS else "neutral"
    risk = safety.risk(user_text)
    if risk or SENSITIVE.search(user_text) or SENSITIVE.search(reply):
        reply = safety.protect(reply, risk)
        reaction = "concern"
    elif reaction == "happy" and VULNERABLE.search(user_text):
        reaction = "empathy"
    return {"reply": reply, "reaction": reaction, "support": reply != generated}


def check_model():
    # Avoid accidentally loading a different quantisation under the same alias.
    with LOCAL.open(BASE + "/api/v0/models", timeout=4) as response:
        models = json.load(response)["data"]
    return any(m.get("id") == MODEL and m.get("compatibility_type") == "mlx"
               and m.get("quantization") == "4bit" and m.get("state") == "loaded"
               for m in models)


def answer(messages):
    try:
        return _generate(messages)
    except (OSError, ValueError, TypeError, KeyError, IndexError, AttributeError):
        kind = safety.risk(messages[-1]["content"])
        if not kind:
            raise
        return {"reply": safety.protect("", kind), "reaction": "concern", "support": True}


def _generate(messages):
    if not check_model():
        raise ConnectionError()
    payload = {
        "model": MODEL, "messages": [{"role": "system", "content": instructions(messages)}, *messages],
        "temperature": 0.3, "top_p": 0.9, "max_tokens": 256,
        "reasoning_effort": "none", "store": False, "stream": False,
        "response_format": output_format(needs_reflection(messages[-1]["content"])),
    }
    request = Request(BASE + "/v1/chat/completions", data=json.dumps(payload).encode(),
                      headers={"Content-Type": "application/json"})
    with LOCAL.open(request, timeout=120) as response:
        choice = json.load(response)["choices"][0]
    return parse_answer(choice, messages[-1]["content"])
