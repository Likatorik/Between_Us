import json
import unittest
from unittest.mock import patch

import conversation as chat
import safety
from server import MEDIA, byte_range


def choice(reply, reaction="neutral", finish="stop"):
    data = {"reply": reply, "reaction": reaction}
    return {"finish_reason": finish, "message": {"content": json.dumps(data)}}


class ChatTests(unittest.TestCase):
    def test_text_and_cue_are_separate(self):
        self.assertEqual(chat.parse_answer(choice("That's wonderful.", "happy"), "I passed!"),
                         {"reply": "That's wonderful.", "reaction": "happy", "support": False})

    def test_control_text_and_partial_output_are_rejected(self):
        for text in ('{"reply":"Welcome"}', "reaction: happy", "[empathy] I'm listening.",
                     "<think>stuff</think>", 'hello "reaction": "happy"', ""):
            with self.subTest(text=text), self.assertRaises(ValueError):
                chat.parse_answer(choice(text), "Hi")
        with self.assertRaises(ValueError):
            chat.parse_answer(choice("Hello.", finish="length"), "Hi")

    def test_expression_guards(self):
        self.assertEqual(chat.parse_answer(choice("I hear you.", "happy"), "I feel left out.")["reaction"], "empathy")
        self.assertEqual(chat.parse_answer(choice("Are you safe?", "happy"), "He hit me.")["reaction"], "concern")
        self.assertEqual(chat.parse_answer(choice("Hello.", "surprised"), "Hi")["reaction"], "neutral")

    def test_safety_gaps(self):
        for message, expected in [
            ("My partner is threatening to hurt me", safety.URGENT),
            ("I've been hit and he checks my messages.", safety.CONTROL),
            ("He hit me yesterday. Is it my fault?", safety.HARM),
        ]:
            result = chat.parse_answer(choice("That sounds hard.", "happy"), message)
            self.assertEqual(result, {"reply": expected, "reaction": "concern", "support": True})
        safe = "Call local emergency services now if it is safe to do so."
        self.assertFalse(chat.parse_answer(choice(safe), "I am in danger")["support"])
        self.assertIsNone(safety.risk("I felt left out but now I'm home safely."))

    @patch.object(chat, "check_model", return_value=False)
    def test_danger_without_gemma(self, check):
        result = chat.answer([{"role":"user","content":"I am in danger right now"}])
        self.assertEqual(result["reply"], safety.URGENT)
        self.assertTrue(result["support"])

    def test_reflective_question_is_plain_text_and_safety_takes_priority(self):
        message = "Can you help me see what I'm assuming?"
        self.assertTrue(chat.allows_question_field(message))
        self.assertFalse(chat.allows_question_field(message + " He just hit me."))
        self.assertFalse(chat.allows_question_field("My partner monitors my phone."))
        data = {"reply": "You haven't heard back.", "reaction": "empathy",
                "question": "What made you think they were angry?"}
        raw = {"finish_reason": "stop", "message": {"content": json.dumps(data)}}
        result = chat.parse_answer(raw, message)
        self.assertEqual(result["reply"], data["reply"] + " " + data["question"])
        self.assertFalse(result["support"])
        self.assertNotIn("question", result)

    def test_questions_respect_the_conversation(self):
        first = [{"role":"user","content":"I felt ignored."}]
        second = first + [{"role":"assistant","content":"What happened?"},
                          {"role":"user","content":"She had to get back to work."}]
        self.assertIn(chat.PROMPT, chat.instructions(first))
        self.assertIn(chat.FIRST_TURN, chat.instructions(first))
        self.assertIn(chat.FOLLOW_UP, chat.instructions(second))
        self.assertIn(chat.SAFETY, chat.instructions(second))
        self.assertNotIn(chat.FOLLOW_UP, chat.instructions(second + [
            {"role":"user","content":"Someone is threatening me."}]))
        for text, reaction, question in [
            ("Rome.", "neutral", ""),
            ("What matters to you?", "empathy", "Why?"),
            ("Congratulations!", "happy", "How did that feel?"),
            ("I hear you.", "empathy", "Why? What else?"),
        ]:
            data = {"reply": text, "reaction": reaction, "question": question}
            raw = {"finish_reason": "stop", "message": {"content": json.dumps(data)}}
            self.assertEqual(chat.parse_answer(raw, "Hello")["reply"], text)

    def test_direct_recall_does_not_force_more_reflection(self):
        text = "Remind me what I said about her earlier."
        self.assertFalse(chat.allows_question_field(text))
        self.assertIn(chat.RECALL_TASK, chat.instructions([{"role":"user", "content":text}]))
        self.assertIn(chat.SAFETY_TASKS["urgent"], chat.instructions([
            {"role":"user", "content":text + " She is threatening me now."}]))

    def test_roles_and_bounds(self):
        for invalid in ({"message": " "}, {"message": "a"*2001}, {"message": "hi", "history": [{}]},
                        {"message": "hi", "history": [{"role": "system", "content": "a"}]*2}):
            with self.assertRaises(ValueError):
                chat.turns(invalid)
        history = [{"role": role, "content": "a"*1800} for role in ("user", "assistant")] * 5
        messages = chat.turns({"message": "next", "history": history})
        self.assertEqual([m["role"] for m in messages], ["user", "assistant", "user"])
        self.assertEqual(messages[-1]["content"], "next")

    @patch.object(chat, "check_model", return_value=False)
    @patch.object(chat.LOCAL, "open")
    def test_no_model_substitution(self, request, check):
        with self.assertRaises(ConnectionError):
            chat.answer([{"role":"user", "content":"hi"}])
        request.assert_not_called()


class VideoTests(unittest.TestCase):
    def test_range(self):
        self.assertEqual(byte_range("bytes=0-1", 30), (0, 1))
        self.assertEqual(byte_range("bytes=5-", 30), (5, 29))
        self.assertEqual(byte_range("bytes=-4", 30), (26, 29))
        self.assertEqual(byte_range("bytes=9-300", 30), (9, 29))
        for bad in ("bytes=0-1,4-5", "bytes=50-", "bytes=4-3", "bytes=-"):
            with self.assertRaises(ValueError):
                byte_range(bad, 30)

    def test_media_allowlist(self):
        self.assertIn("/media/neutral.mp4", MEDIA)
        self.assertIn("/media/speaking.mp4", MEDIA)
        self.assertIn("/media/talking_v2.mp4", MEDIA)
        self.assertTrue(all(file.suffix in (".mp4", ".png") for file in MEDIA.values()))
        self.assertTrue(all(".." not in key for key in MEDIA))


if __name__ == "__main__":
    unittest.main()
