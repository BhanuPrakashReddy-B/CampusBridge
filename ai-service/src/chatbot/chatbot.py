import logging
import time

from dataclasses import dataclass

from config.rag_config import RAG_RETRIEVAL_K

from src.chatbot.memory import ConversationMemory

from src.generation.query_rewriter import (
    RewriteResult,
    get_query_rewriter
)

from src.generation.intent_router import (
    IntentResult,
    get_intent_router,
    detect_greeting
)

from src.generation.rag_chain import (
    GenerationResult,
    get_rag_chain,
    generation_error_result
)

from src.generation.general_chain import get_general_chain

from src.retrieval.retriever import (
    get_knowledge_retriever,
    validate_query
)


logger = logging.getLogger(__name__)


CLARIFICATION_MESSAGE = (
    "Could you clarify what you are referring to? "
    "Please include the topic, company or university "
    "information you want to know about."
)


# ---------------- CHATBOT RESPONSE ----------------

@dataclass
class ChatbotResponse:
    question: str
    search_query: str
    generation: GenerationResult
    routing: IntentResult
    rewriting: RewriteResult
    processing_time_ms: float = 0.0

    def to_dict(self) -> dict:

        return {
            **self.generation.to_dict(),
            "question": self.question,
            "search_query": self.search_query,
            "routing": self.routing.to_dict(),
            "rewriting": self.rewriting.to_dict(),
            "processing_time_ms": self.processing_time_ms
        }


# ---------------- DIRECT RESPONSE ----------------

def create_direct_response(
    route: IntentResult
) -> GenerationResult:

    if route.intent == "greeting":
        status = "answered"

    elif route.confidence < 0.65:
        status = "clarification_required"

    else:
        status = "disabled"

    return GenerationResult(
        answer=route.direct_response,
        intent=route.intent,
        status=status,
        grounded=False
    )


# ---------------- CHATBOT ORCHESTRATOR ----------------

class CampusBridgeChatbot:

    def __init__(self):

        self.intent_router = get_intent_router()
        self.query_rewriter = get_query_rewriter()
        self.rag_chain = get_rag_chain()
        self.general_chain = get_general_chain()

        # Initialize retrieval only when it is required.
        self.retriever = None

    # ---------------- GET RETRIEVER ----------------

    def get_retriever(self):

        if self.retriever is None:

            self.retriever = get_knowledge_retriever()

        return self.retriever

    # ---------------- RETRIEVE KNOWLEDGE ----------------

    def retrieve_knowledge(
        self,
        query: str,
        source_groups: list[str]
    ) -> list:

        retriever = self.get_retriever()

        documents = []
        seen_chunks = set()

        for source_group in source_groups:

            result = retriever.retrieve(
                query=query,
                source_group=source_group
            )

            group_documents = result.documents[
                :RAG_RETRIEVAL_K
            ]

            for item in group_documents:

                document = item.document
                metadata = document.metadata

                # Prevent accidental cross-group retrieval.
                if metadata.get("source_group") != source_group:
                    continue

                chunk_id = (
                    document.id
                    or metadata.get("chunk_id")
                )

                if chunk_id and chunk_id in seen_chunks:
                    continue

                # Our university PDF loader uses one-based pages.
                # Normalize metadata for the Part 9 citation manager.
                if (
                    metadata.get("source_type") == "university_pdf"
                    and "page_number" not in metadata
                    and type(metadata.get("page")) is int
                    and metadata["page"] >= 1
                ):

                    document = document.model_copy(
                        update={
                            "metadata": {
                                **metadata,
                                "page_number": metadata["page"]
                            }
                        }
                    )

                    from dataclasses import replace

                    item = replace(
                        item,
                        document=document
                    )

                documents.append(item)

                if chunk_id:
                    seen_chunks.add(chunk_id)

        documents.sort(
            key=lambda item: item.similarity_score,
            reverse=True
        )

        return documents

    # ---------------- GENERATE RESPONSE ----------------

    def generate_answer(
        self,
        query: str,
        route: IntentResult
    ) -> GenerationResult:

        if route.direct_response:

            return create_direct_response(route)

        if route.intent == "greeting":

            return GenerationResult(
                answer=(
                    "Hello! I'm CampusBridge AI Assistant. "
                    "How can I help you?"
                ),
                intent="greeting",
                status="answered"
            )

        if route.intent == "general":

            return self.general_chain.generate(query)

        if route.requires_retrieval:

            documents = self.retrieve_knowledge(
                query=query,
                source_groups=route.source_groups
            )

            return self.rag_chain.generate(
                question=query,
                documents=documents,
                intent=route.intent
            )

        raise ValueError("Unsupported chatbot intent")

    # ---------------- PROCESS CHAT MESSAGE ----------------

    def chat(
        self,
        question: str,
        history: list[dict] | None = None
    ) -> ChatbotResponse:

        start_time = time.perf_counter()

        question = validate_query(question)

        memory = ConversationMemory(history)

        rewriting = RewriteResult(
            original_query=question,
            rewritten_query=question
        )

        # Step 1: Handle simple greetings without API calls.
        greeting = detect_greeting(question)

        if greeting is not None:

            route = greeting

            generation = create_direct_response(route)

        else:

            # Step 2: Rewrite context-dependent questions.
            rewriting = self.query_rewriter.rewrite(
                query=question,
                memory=memory
            )

            search_query = rewriting.rewritten_query

            if rewriting.needs_clarification:

                route = IntentResult(
                    intent="general",
                    confidence=0.0,
                    reason="Conversation reference could not be resolved",
                    direct_response=CLARIFICATION_MESSAGE,
                    routing_method="fallback"
                )

                generation = GenerationResult(
                    answer=CLARIFICATION_MESSAGE,
                    intent="general",
                    status="clarification_required"
                )

            else:

                # Step 3: Classify the standalone question.
                route = self.intent_router.route(
                    search_query
                )

                # Step 4: Retrieve knowledge and generate answer.
                try:

                    generation = self.generate_answer(
                        query=search_query,
                        route=route
                    )

                except Exception as error:

                    logger.warning(
                        "Chatbot processing failed: %s",
                        type(error).__name__
                    )

                    generation = generation_error_result(
                        intent=route.intent
                    )

        processing_time = (
            time.perf_counter() - start_time
        ) * 1000

        return ChatbotResponse(
            question=question,
            search_query=rewriting.rewritten_query,
            generation=generation,
            routing=route,
            rewriting=rewriting,
            processing_time_ms=round(
                processing_time, 2
            )
        )


# ---------------- GET CHATBOT ----------------

def get_chatbot() -> CampusBridgeChatbot:

    return CampusBridgeChatbot()