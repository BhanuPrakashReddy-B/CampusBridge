import re
import unicodedata


# ---------------- SECTION HEADINGS ----------------

SECTION_HEADINGS = {
    "summary": [
        "summary",
        "professional summary",
        "profile",
        "career objective",
        "objective",
        "about me"
    ],

    "education": [
        "education",
        "educational qualifications",
        "academic background",
        "academic qualifications"
    ],

    "skills": [
        "skills",
        "technical skills",
        "technical expertise",
        "core competencies",
        "technologies",
        "skills and technologies"
    ],

    "experience": [
        "experience",
        "work experience",
        "professional experience",
        "internship",
        "internships",
        "internship experience",
        "employment history"
    ],

    "projects": [
        "projects",
        "academic projects",
        "personal projects",
        "technical projects",
        "project experience"
    ],

    "certifications": [
        "certifications",
        "certificates",
        "courses",
        "courses and certifications",
        "licenses and certifications"
    ],

    "achievements": [
        "achievements",
        "awards",
        "honors",
        "honors and awards",
        "accomplishments"
    ],

    "activities": [
        "activities",
        "extracurricular activities",
        "leadership",
        "volunteering",
        "positions of responsibility"
    ],

    "languages": [
        "languages",
        "spoken languages",
        "language proficiency"
    ],

    "interests": [
        "interests",
        "hobbies",
        "hobbies and interests"
    ]
}


# ---------------- CLEAN RESUME TEXT ----------------

def clean_text(text: str) -> str:

    if not text:
        return ""

    # Normalize Unicode characters
    text = unicodedata.normalize("NFKC", text)

    # Normalize line endings
    text = text.replace("\r\n", "\n")
    text = text.replace("\r", "\n")

    # Remove invisible characters
    text = re.sub(
        r"[\u200b\u200c\u200d\ufeff\u00ad]",
        "",
        text
    )

    # Remove unwanted control characters
    text = re.sub(
        r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]",
        "",
        text
    )

    # Normalize bullet points
    text = re.sub(
        r"(?m)^[ \t]*[•●▪◦‣][ \t]*",
        "- ",
        text
    )

    # Replace multiple spaces and tabs
    text = re.sub(r"[ \t]+", " ", text)

    # Remove unnecessary spaces from each line
    lines = [
        line.strip()
        for line in text.split("\n")
    ]

    text = "\n".join(lines)

    # Reduce excessive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


# ---------------- NORMALIZE SECTION HEADING ----------------

def normalize_heading(heading: str) -> str:

    heading = heading.lower().strip()

    heading = re.sub(
        r"^\d+[.)]\s*",
        "",
        heading
    )

    heading = heading.strip(" :-–—")

    heading = re.sub(
        r"\s+",
        " ",
        heading
    )

    return heading


# ---------------- DETECT SECTION ----------------

def detect_section(line: str) -> str | None:

    normalized_line = normalize_heading(line)

    for section, headings in SECTION_HEADINGS.items():

        if normalized_line in headings:
            return section

    return None


# ---------------- EXTRACT RESUME SECTIONS ----------------

def extract_sections(text: str) -> dict:

    sections = {
        "header": []
    }

    current_section = "header"

    for line in text.splitlines():

        line = line.strip()

        if not line:
            continue

        # Detect standalone section heading
        detected_section = detect_section(line)

        if detected_section:

            current_section = detected_section

            sections.setdefault(
                current_section,
                []
            )

            continue

        # Handle inline headings
        # Example: Skills: Python, Java, SQL

        if ":" in line:

            heading, content = line.split(":", 1)

            detected_section = detect_section(
                heading
            )

            if detected_section:

                current_section = detected_section

                sections.setdefault(
                    current_section,
                    []
                )

                if content.strip():
                    sections[current_section].append(
                        content.strip()
                    )

                continue

        sections[current_section].append(line)

    # Convert lists of lines into strings

    return {
        section: "\n".join(lines).strip()
        for section, lines in sections.items()
        if lines
    }


# ---------------- TEXT STATISTICS ----------------

def get_text_statistics(text: str) -> dict:

    words = text.split()

    lines = [
        line
        for line in text.splitlines()
        if line.strip()
    ]

    return {
        "character_count": len(text),
        "word_count": len(words),
        "line_count": len(lines)
    }


# ---------------- PREPROCESS RESUME ----------------

def preprocess_resume(text: str) -> dict:

    cleaned_text = clean_text(text)

    if not cleaned_text:
        raise ValueError(
            "Resume does not contain readable text"
        )

    sections = extract_sections(cleaned_text)

    statistics = get_text_statistics(cleaned_text)

    detected_sections = [
        section
        for section in sections
        if section != "header"
    ]

    return {
        "cleaned_text": cleaned_text,
        "sections": sections,
        "detected_sections": detected_sections,
        "statistics": statistics
    }


# ---------------- PREPROCESS JOB DESCRIPTION ----------------

def preprocess_job_description(text: str) -> str:

    cleaned_text = clean_text(text)

    if not cleaned_text:
        raise ValueError(
            "Job description cannot be empty"
        )

    return cleaned_text