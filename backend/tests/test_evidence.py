# Tests that quotations are accepted only when they match the original request text.
from app.services.evidence import find_exact_quote

SOURCE = "Build a modern website quickly,\n budget limited."


def test_exact_quote_is_returned():
    assert find_exact_quote(SOURCE, "modern website") == "modern website"


def test_whitespace_differences_return_source_text():
    assert find_exact_quote(SOURCE, "quickly, budget") == "quickly,\n budget"


def test_paraphrase_is_rejected():
    assert find_exact_quote(SOURCE, "fast delivery") is None


def test_case_difference_is_rejected():
    assert find_exact_quote(SOURCE, "Modern") is None


def test_empty_quote_is_rejected():
    assert find_exact_quote(SOURCE, "   ") is None
