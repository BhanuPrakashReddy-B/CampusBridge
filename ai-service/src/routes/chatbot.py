import logging

from fastapi import APIRouter, Depends, HTTPException

from config.rag_config import (
    RAG_ENABLE_GENERAL_CHAT,
    RAG_MAX_HISTORY_MESSAGES,
    RAG_MAX_QUESTION_LENGTH,
    RAG_COLLECTION_NAME,
    RAG_EMBEDDING_MODEL
)

from src.middleware.auth import verify_service_secret

from src.schemas.chatbot import (
    ChatRequest,
    ChatResponse
)

from src.chatbot.chatbot import get_chatbot


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/chatbot",
    tags=["Chatbot"],
    dependencies=[Depends(verify_service_secret)]
)


# ---------------- CHATBOT STATUS ----------------

@router.get("/status")
def chatbot_status():

    return {
        "success": True,
        "message": "CampusBridge AI Assistant is available",
        "data": {
            "service": "CampusBridge AI Assistant",
            "general_chat_enabled": RAG_ENABLE_GENERAL_CHAT,
            "collection_name": RAG_COLLECTION_NAME,
            "embedding_model": RAG_EMBEDDING_MODEL,
            "max_history_messages": RAG_MAX_HISTORY_MESSAGES,
            "max_question_length": RAG_MAX_QUESTION_LENGTH,
            "supported_intents": [
                "greeting",
                "campus",
                "placement",
                "general",
                "mixed"
            ]
        }
    }


# ---------------- GENERATE CHAT RESPONSE ----------------

@router.post(
    "/chat",
    response_model=ChatResponse
)
def chat(request: ChatRequest):

    try:

        chatbot = get_chatbot()

        history = [
            message.model_dump()
            for message in request.history
        ]

        result = chatbot.chat(
            question=request.question,
            history=history
        )

        response = ChatResponse.model_validate(
            result.to_dict()
        )

        if response.status == "generation_error":

            raise HTTPException(
                status_code=503,
                detail="AI generation is temporarily unavailable"
            )

        return response

    except HTTPException:
        raise

    except ValueError:

        raise HTTPException(
            status_code=400,
            detail="Invalid chatbot request"
        )

    except Exception as error:

        logger.error(
            "Chatbot API failed: %s",
            type(error).__name__
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to process chatbot request"
        )