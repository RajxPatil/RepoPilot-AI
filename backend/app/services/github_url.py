import re
from dataclasses import dataclass
from urllib.parse import urlparse

OWNER_REPO_PATTERN = re.compile(r"^[A-Za-z0-9_.-]+$")


@dataclass(frozen=True)
class ParsedGitHubRepo:
    owner: str
    name: str
    canonical_url: str


def parse_public_github_url(raw_url: str) -> ParsedGitHubRepo:
    url = raw_url.strip()

    parsed = urlparse(url)

    if parsed.scheme not in {"http", "https"}:
        raise ValueError("Only public GitHub HTTPS URLs are supported in Phase 1.")

    if parsed.netloc.lower() != "github.com":
        raise ValueError("Repository URL must be from github.com.")

    parts = [part for part in parsed.path.strip("/").split("/") if part]

    if len(parts) != 2:
        raise ValueError("Use a root repo URL like https://github.com/owner/repo.")

    owner = parts[0]
    repo = parts[1].removesuffix(".git")

    if not OWNER_REPO_PATTERN.match(owner) or not OWNER_REPO_PATTERN.match(repo):
        raise ValueError("Invalid GitHub owner or repository name.")

    canonical_url = f"https://github.com/{owner}/{repo}"

    return ParsedGitHubRepo(owner=owner, name=repo, canonical_url=canonical_url)
