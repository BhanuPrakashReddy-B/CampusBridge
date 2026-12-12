import json
import math
import re

from dataclasses import dataclass, field, asdict

from config.rag_config import RAG_ENABLE_GENERAL_CHAT

from src.retrieval.retriever import validate_query

from src.generation.prompts import INTENT_SYSTEM_PROMPT

from src.services.gemini_service import generate_response


SUPPORTED_INTENTS = (
    "greeting",
    "campus",
    "placement",
    "general",
    "mixed"
)

SUPPORTED_SOURCE_GROUPS = (
    "campus",
    "community"
)

MIN_ROUTER_CONFIDENCE = 0.65
ROUTER_MAX_OUTPUT_LENGTH = 4000


# ---------------- GREETING PATTERNS ----------------

GREETING_PATTERNS = {
    "hello": re.compile(
        r"^(hi+|hello+|hey+|hiya|greetings)[!.?\s]*$",
        re.IGNORECASE
    ),
    "good_morning": re.compile(
        r"^good morning[!.?\s]*$",
        re.IGNORECASE
    ),
    "good_afternoon": re.compile(
        r"^good afternoon[!.?\s]*$",
        re.IGNORECASE
    ),
    "good_evening": re.compile(
        r"^good evening[!.?\s]*$",
        re.IGNORECASE
    ),
    "how_are_you": re.compile(
        r"^(how are you|how are you doing|"
        r"how's it going|what's up)[!.?\s]*$",
        re.IGNORECASE
    ),
    "thanks": re.compile(
        r"^(thanks|thank you|thanks a lot|"
        r"thank you so much)[!.?\s]*$",
        re.IGNORECASE
    ),
    "goodbye": re.compile(
        r"^(bye+|goodbye|see you|see you later|"
        r"good night)[!.?\s]*$",
        re.IGNORECASE
    ),
    "acknowledgement": re.compile(
        r"^(ok|okay|alright|sure|great|nice)[!.?\s]*$",
        re.IGNORECASE
    )
}


GREETING_RESPONSES = {
    "hello": (
        "Hello! I'm CampusBridge AI Assistant. "
        "You can ask me about university information, "
        "interview experiences, placements or general topics."
    ),
    "good_morning": (
        "Good morning! How can I help you today?"
    ),
    "good_afternoon": (
        "Good afternoon! How can I help you today?"
    ),
    "good_evening": (
        "Good evening! How can I help you today?"
    ),
    "how_are_you": (
        "I'm ready to help! What would you like to know?"
    ),
    "thanks": (
        "You're welcome! Feel free to ask if you need more help."
    ),
    "goodbye": (
        "Goodbye! Best wishes for your studies and career."
    ),
    "acknowledgement": (
        "Let me know if you have any other questions."
    )
}


# ---------------- CAMPUS PATTERNS ----------------

UNIVERSITY_PATTERN = re.compile(
    r"\b(sastra|university|college|campus|"
    r"our institute|my institute)\b",
    re.IGNORECASE
)

CAMPUS_TOPIC_PATTERN = re.compile(
    r"\b(attendance|condonation|hostel|hostels|"
    r"mess fees|tuition fees|academic calendar|"
    r"academic regulations|exam rules|"
    r"examination rules|semester dates|"
    r"campus facilities|library timings|"
    r"passing marks|minimum marks|"
    r"malpractice|internal marks|"
    r"placement eligibility|admission rules|"
    r"university fees|hostel fees|"
    r"exam timetable|semester timetable)\b",
    re.IGNORECASE
)

CAMPUS_FACT_PATTERN = re.compile(
    r"\b(what|when|where|how much|how many|"
    r"minimum|required|allowed|rules|"
    r"eligibility|deadline|timings|fees|"
    r"regulations|policy|schedule)\b",
    re.IGNORECASE
)


# ---------------- COMMUNITY PATTERNS ----------------

COMMUNITY_PATTERN = re.compile(
    r"\b(senior|seniors|campusbridge|"
    r"community posts|community answers|"
    r"community discussions|previous batches|"
    r"student experiences|students' experiences|"
    r"our students|our alumni|"
    r"interview experiences|interview experience)\b",
    re.IGNORECASE
)

PLACEMENT_PATTERN = re.compile(
    r"\b(interview|interviews|placement|placements|"
    r"recruitment|hiring|internship|internships|"
    r"coding round|technical round|"
    r"hr round|online assessment|"
    r"selection process|interview questions)\b",
    re.IGNORECASE
)

PAST_EXPERIENCE_PATTERN = re.compile(
    r"\b(were asked|was asked|"
    r"what happened|previous interview|"
    r"last year|previous year|"
    r"shared by|posted by|"
    r"according to|based on)\b",
    re.IGNORECASE
)


# ---------------- GENERAL QUESTION PATTERNS ----------------

GENERAL_PATTERN = re.compile(
    r"^(explain|define|describe|"
    r"what is|what are|"
    r"difference between|"
    r"write a|write an|"
    r"implement|solve|"
    r"give me an example|"
    r"how does|how do)\b",
    re.IGNORECASE
)

GUIDANCE_PATTERN = re.compile(
    r"\b(how should i|how can i|"
    r"how to prepare|preparation plan|"
    r"study plan|roadmap|"
    r"recommend|suggest|advise|"
    r"improve|practice strategy)\b",
    re.IGNORECASE
)

COMBINED_TASK_PATTERN = re.compile(
    r"\b(and also|also explain|"
    r"and explain|and suggest|"
    r"and recommend|and give|"
    r"along with|as well as)\b",
    re.IGNORECASE
)


# ---------------- INTENT RESULT ----------------

@dataclass
class IntentResult:
    intent: str
    confidence: float
    source_groups: list[str] = field(default_factory=list)
    reason: str = ""
    direct_response: str = ""
    used_llm_router: bool = False
    routing_method: str = "rule"

    @property
    def requires_retrieval(self) -> bool:
        return self.intent in (
            "campus",
            "placement",
            "mixed"
        )

    @property
    def requires_generation(self) -> bool:
        return not bool(self.direct_response)

    def to_dict(self) -> dict:
        result = asdict(self)

        result["requires_retrieval"] = (
            self.requires_retrieval
        )

        result["requires_generation"] = (
            self.requires_generation
        )

        return result


# ---------------- DETECT GREETING ----------------

def detect_greeting(query: str) -> IntentResult | None:

    for greeting_type, pattern in GREETING_PATTERNS.items():

        if pattern.fullmatch(query):

            return IntentResult(
                intent="greeting",
                confidence=1.0,
                reason="Matched a predefined conversational pattern",
                direct_response=GREETING_RESPONSES[greeting_type]
            )

    return None


# ---------------- DETECT QUESTION SIGNALS ----------------

def detect_signals(query: str) -> dict:

    return {
        "university": bool(
            UNIVERSITY_PATTERN.search(query)
        ),
        "campus_topic": bool(
            CAMPUS_TOPIC_PATTERN.search(query)
        ),
        "campus_fact": bool(
            CAMPUS_FACT_PATTERN.search(query)
        ),
        "community": bool(
            COMMUNITY_PATTERN.search(query)
        ),
        "placement": bool(
            PLACEMENT_PATTERN.search(query)
        ),
        "past_experience": bool(
            PAST_EXPERIENCE_PATTERN.search(query)
        ),
        "general": bool(
            GENERAL_PATTERN.search(query)
        ),
        "guidance": bool(
            GUIDANCE_PATTERN.search(query)
        ),
        "combined_task": bool(
            COMBINED_TASK_PATTERN.search(query)
        )
    }


# ---------------- DETECT KNOWLEDGE GROUPS ----------------

def detect_knowledge_groups(signals: dict) -> list[str]:

    groups = []

    campus_required = (
        signals["campus_topic"]
        and (
            signals["university"]
            or signals["campus_fact"]
        )
    )

    community_required = (
        signals["community"]
        or (
            signals["placement"]
            and signals["past_experience"]
        )
    )

    if campus_required:
        groups.append("campus")

    if community_required:
        groups.append("community")

    return groups


# ---------------- RULE-BASED CLASSIFICATION ----------------

def classify_with_rules(
    query: str
) -> IntentResult | None:

    greeting = detect_greeting(query)

    if greeting is not None:
        return greeting

    signals = detect_signals(query)

    groups = detect_knowledge_groups(signals)

    # Questions requiring both knowledge groups.
    if len(groups) == 2:

        return IntentResult(
            intent="mixed",
            confidence=0.90,
            source_groups=groups,
            reason="Both campus and community knowledge detected"
        )

    # Knowledge retrieval combined with general guidance.
    if groups and (
        signals["guidance"]
        or signals["combined_task"]
    ):

        return IntentResult(
            intent="mixed",
            confidence=0.90,
            source_groups=groups,
            reason="Knowledge retrieval and general guidance detected"
        )

    # Explicit university-specific factual question.
    if groups == ["campus"]:

        return IntentResult(
            intent="campus",
            confidence=0.92,
            source_groups=["campus"],
            reason="University-specific information detected"
        )

    # Explicit community or interview experience question.
    if groups == ["community"]:

        return IntentResult(
            intent="placement",
            confidence=0.92,
            source_groups=["community"],
            reason="Community knowledge or past experiences detected"
        )

    # Clear general explanation or preparation question.
    if (
        not signals["university"]
        and not signals["campus_topic"]
        and not signals["community"]
        and (
            signals["general"]
            or signals["guidance"]
        )
    ):

        return IntentResult(
            intent="general",
            confidence=0.88,
            reason="General explanation or guidance detected"
        )

    # Ambiguous questions are classified by Gemini.
    return None


# ---------------- PARSE CLASSIFICATION RESPONSE ----------------

def parse_router_response(response: str) -> IntentResult:

    if not isinstance(response, str):
        raise ValueError("Invalid router response")

    response = response.strip()

    if not response:
        raise ValueError("Empty router response")

    if len(response) > ROUTER_MAX_OUTPUT_LENGTH:
        raise ValueError("Router response exceeds maximum length")

    # Handle optional JSON code fences.
    if response.startswith("```"):

        response = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            response,
            flags=re.IGNORECASE
        ).strip()

    try:
        data = json.loads(response)

    except json.JSONDecodeError as error:
        raise ValueError(
            "Router returned invalid JSON"
        ) from error

    if not isinstance(data, dict):
        raise ValueError("Router response must be an object")

    intent = data.get("intent")
    confidence = data.get("confidence")
    source_groups = data.get("source_groups")
    reason = data.get("reason", "")

    if intent not in SUPPORTED_INTENTS:
        raise ValueError("Unsupported intent")

    if (
        isinstance(confidence, bool)
        or not isinstance(confidence, (int, float))
        or not math.isfinite(confidence)
        or not 0 <= confidence <= 1
    ):
        raise ValueError("Invalid router confidence")

    if not isinstance(source_groups, list):
        raise ValueError("Invalid source groups")

    for group in source_groups:

        if group not in SUPPORTED_SOURCE_GROUPS:
            raise ValueError("Unsupported source group")

    source_groups = list(dict.fromkeys(source_groups))

    # Enforce consistent intent and source combinations.
    if intent in ("general", "greeting"):

        if source_groups:
            raise ValueError(
                "General and greeting intents cannot require retrieval"
            )

    elif intent == "campus":

        if source_groups != ["campus"]:
            raise ValueError("Invalid campus source groups")

    elif intent == "placement":

        if source_groups != ["community"]:
            raise ValueError("Invalid placement source groups")

    elif intent == "mixed":

        if not source_groups:
            raise ValueError(
                "Mixed intent requires at least one source group"
            )

    if not isinstance(reason, str):
        reason = ""

    return IntentResult(
        intent=intent,
        confidence=float(confidence),
        source_groups=source_groups,
        reason=reason[:300],
        used_llm_router=True,
        routing_method="llm"
    )


# ---------------- LLM-BASED CLASSIFICATION ----------------

def classify_with_llm(query: str) -> IntentResult:

    prompt = json.dumps(
        {"user_message": query},
        ensure_ascii=False
    )

    response = generate_response(
        prompt=prompt,
        system_instruction=INTENT_SYSTEM_PROMPT
    )

    if not response.get("success"):
        raise RuntimeError("Intent classification failed")

    return parse_router_response(
        response.get("text", "")
    )


# ---------------- FALLBACK CLASSIFICATION ----------------

def classify_with_fallback(
    query: str,
    used_llm_router: bool = False
) -> IntentResult:

    signals = detect_signals(query)

    groups = detect_knowledge_groups(signals)

    # Prefer grounded retrieval for uncertain local questions.
    if signals["university"] and not groups:
        groups.append("campus")

    if signals["community"] and "community" not in groups:
        groups.append("community")

    if (
        signals["campus_topic"]
        and "campus" not in groups
    ):
        groups.append("campus")

    if (
        signals["placement"]
        and not signals["guidance"]
        and not signals["general"]
        and "community" not in groups
    ):
        groups.append("community")

    if len(groups) == 2:

        intent = "mixed"

    elif groups and (
        signals["guidance"]
        or signals["combined_task"]
    ):

        intent = "mixed"

    elif groups == ["campus"]:

        intent = "campus"

    elif groups == ["community"]:

        intent = "placement"

    else:

        # Unknown questions are not automatically sent
        # to general generation.
        return IntentResult(
            intent="general",
            confidence=0.40,
            reason="Unable to confidently determine intent",
            direct_response=(
                "Could you clarify your question? "
                "Are you asking about university information, "
                "CampusBridge community experiences, "
                "or a general topic?"
            ),
            used_llm_router=used_llm_router,
            routing_method="fallback"
        )

    return IntentResult(
        intent=intent,
        confidence=0.50,
        source_groups=groups,
        reason="Conservative fallback classification",
        used_llm_router=used_llm_router,
        routing_method="fallback"
    )


# ---------------- APPLY ROUTING SAFETY ----------------

def apply_routing_safety(
    query: str,
    result: IntentResult
) -> IntentResult:

    signals = detect_signals(query)

    groups = detect_knowledge_groups(signals)

    if signals["university"] and signals["campus_fact"]:

        if "campus" not in groups:
            groups.append("campus")

    if (
        groups
        and not set(groups).issubset(
            result.source_groups
        )
    ):

        return classify_with_fallback(
            query,
            used_llm_router=result.used_llm_router
        )

    if (
        result.intent == "general"
        and not RAG_ENABLE_GENERAL_CHAT
        and not result.direct_response
    ):

        result.direct_response = (
            "General AI questions are currently disabled. "
            "I can help you with university information "
            "and CampusBridge community knowledge."
        )

    return result


# ---------------- INTELLIGENT INTENT ROUTER ----------------

class IntentRouter:

    def route(
        self,
        query: str,
        use_llm: bool = True
    ) -> IntentResult:

        query = validate_query(query)

        # Step 1: Try local rule-based classification.
        result = classify_with_rules(query)

        if result is not None:

            return apply_routing_safety(
                query,
                result
            )

        # Step 2: Use Gemini for ambiguous questions.
        if use_llm:

            try:

                result = classify_with_llm(query)

                if result.confidence >= MIN_ROUTER_CONFIDENCE:

                    return apply_routing_safety(
                        query,
                        result
                    )

            except Exception:
                # A classifier failure must not crash the chatbot.
                pass

        # Step 3: Conservative local fallback.
        result = classify_with_fallback(
            query,
            used_llm_router=use_llm
        )

        return apply_routing_safety(
            query,
            result
        )


# ---------------- GET INTENT ROUTER ----------------

def get_intent_router() -> IntentRouter:

    return IntentRouter()