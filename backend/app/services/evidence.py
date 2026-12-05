# Verifies that a quotation appears in the original request, allowing only whitespace differences.
import re


def find_exact_quote(source: str, quote: str) -> str | None:
    tokens = quote.split()
    if not tokens:
        return None
    pattern = r"\s+".join(re.escape(token) for token in tokens)
    match = re.search(pattern, source)
    return match.group(0) if match else None
