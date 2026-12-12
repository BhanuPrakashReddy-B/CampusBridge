from langchain_core.documents import Document
from src.retrieval.retriever import RetrievedDocument
from src.generation.citation_manager import create_citation


def test_native_pdf_page_is_one_based():
    document = Document(page_content="Test", metadata={
        "source_type": "university_pdf", "source_group": "campus",
        "source_id": "507f1f77bcf86cd799439011", "title": "Test",
        "filename": "test.pdf", "page": 1
    })
    citation = create_citation(RetrievedDocument(document, 0.9, 0.1), 1)
    assert citation.page == 1
