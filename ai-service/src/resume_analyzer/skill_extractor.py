import re
from functools import lru_cache

from src.resume_analyzer.skill_database import (
    get_all_skills
)

from src.resume_analyzer.preprocessing import (
    clean_text
)


# ---------------- CREATE SKILL PATTERN ----------------

def create_skill_pattern(alias: str) -> str:

    escaped_alias = re.escape(alias.strip())

    escaped_alias = escaped_alias.replace(
        r"\ ",
        r"\s+"
    )

    return (
        r"(?<![\w+#])"
        + escaped_alias +
        r"(?![\w+#])"
    )


# ---------------- COMPILE SKILL PATTERNS ----------------

@lru_cache(maxsize=1)
def get_skill_patterns() -> dict:

    skills = get_all_skills()

    patterns = {}

    for skill, details in skills.items():

        aliases = sorted(
            set(details["aliases"]),
            key=len,
            reverse=True
        )

        alias_patterns = [
            create_skill_pattern(alias)
            for alias in aliases
        ]

        combined_pattern = "|".join(
            alias_patterns
        )

        patterns[skill] = {
            "category": details["category"],

            "pattern": re.compile(
                combined_pattern,
                re.IGNORECASE
            )
        }

    return patterns


# ---------------- FIND ALL SKILL MATCHES ----------------

def find_skill_matches(text: str) -> list[dict]:

    patterns = get_skill_patterns()

    matches = []

    for skill, details in patterns.items():

        for match in details["pattern"].finditer(text):

            matches.append({
                "skill": skill,
                "matched_text": match.group(),
                "start": match.start(),
                "end": match.end(),
                "length": match.end() - match.start()
            })

    return matches


# ---------------- REMOVE OVERLAPPING MATCHES ----------------

def remove_overlapping_matches(
    matches: list[dict]
) -> list[dict]:

    sorted_matches = sorted(
        matches,
        key=lambda match: (
            -match["length"],
            match["start"],
            match["skill"].casefold()
        )
    )

    accepted_matches = []

    for match in sorted_matches:

        is_overlapping = any(

            match["start"] < accepted["end"]
            and
            match["end"] > accepted["start"]

            for accepted in accepted_matches
        )

        if not is_overlapping:

            accepted_matches.append(match)

    return sorted(
        accepted_matches,
        key=lambda match: match["start"]
    )


# ---------------- EXTRACT SKILLS ----------------

def extract_skills(text: str) -> list[str]:

    text = clean_text(text)

    if not text:
        return []

    matches = find_skill_matches(text)

    valid_matches = remove_overlapping_matches(
        matches
    )

    detected_skills = {
        match["skill"]
        for match in valid_matches
    }

    return sorted(
        detected_skills,
        key=str.casefold
    )


# ---------------- GROUP SKILLS BY CATEGORY ----------------

def group_skills(skills: list[str]) -> dict:

    skill_database = get_all_skills()

    grouped_skills = {}

    for skill in skills:

        if skill not in skill_database:
            continue

        category = skill_database[skill]["category"]

        grouped_skills.setdefault(
            category,
            []
        )

        if skill not in grouped_skills[category]:

            grouped_skills[category].append(skill)

    return {
        category: sorted(
            category_skills,
            key=str.casefold
        )

        for category, category_skills
        in grouped_skills.items()
    }


# ---------------- EXTRACT SKILL DETAILS ----------------

def extract_skill_details(text: str) -> dict:

    skills = extract_skills(text)

    categorized_skills = group_skills(skills)

    return {
        "skills": skills,

        "total_skills": len(skills),

        "categorized_skills": categorized_skills
    }
    
    