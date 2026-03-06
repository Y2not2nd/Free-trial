"""FastAPI OCR service for FreeTR."""

from fastapi import FastAPI, UploadFile, File, HTTPException, Header
from pydantic import BaseModel

from .ocr import extract_text_from_image, compute_image_hash
from .extractor import extract_trial_data

app = FastAPI(title="FreeTR OCR Service", version="1.0.0")

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


class ExtractionResponse(BaseModel):
    image_hash: str
    raw_text: str
    service_name: str | None = None
    service_name_confidence: float | None = None
    end_date: str | None = None
    end_date_confidence: float | None = None
    price: str | None = None
    price_confidence: float | None = None
    currency: str = "USD"
    trial_days: str | None = None
    overall_confidence: float = 0.0
    matched_keywords: list[str] = []


class TextExtractionRequest(BaseModel):
    """For extracting from raw text (DOM content) without OCR."""
    text: str
    page_title: str = ""
    page_url: str = ""


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ocr"}


@app.post("/extract/image", response_model=ExtractionResponse)
async def extract_from_image(
    file: UploadFile = File(...),
    x_page_title: str = Header(default="", alias="x-page-title"),
    x_page_url: str = Header(default="", alias="x-page-url"),
):
    """Extract trial data from a screenshot image via OCR."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    image_bytes = await file.read()
    if len(image_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")

    image_hash = compute_image_hash(image_bytes)

    # OCR
    raw_text, ocr_confidence = await extract_text_from_image(image_bytes)

    if not raw_text.strip():
        return ExtractionResponse(
            image_hash=image_hash,
            raw_text="",
            overall_confidence=0.0,
        )

    # Extract structured data
    result = extract_trial_data(raw_text, page_title=x_page_title, page_url=x_page_url)

    return ExtractionResponse(
        image_hash=image_hash,
        raw_text=result.raw_text[:2000],
        service_name=result.service_name.value if result.service_name else None,
        service_name_confidence=result.service_name.confidence if result.service_name else None,
        end_date=result.end_date.value if result.end_date else None,
        end_date_confidence=result.end_date.confidence if result.end_date else None,
        price=result.price.value if result.price else None,
        price_confidence=result.price.confidence if result.price else None,
        currency=result.currency,
        trial_days=result.trial_days.value if result.trial_days else None,
        overall_confidence=min(result.overall_confidence, ocr_confidence) if ocr_confidence > 0 else result.overall_confidence,
        matched_keywords=result.matched_keywords,
    )


@app.post("/extract/text", response_model=ExtractionResponse)
async def extract_from_text(body: TextExtractionRequest):
    """Extract trial data from raw text (e.g., DOM content from browser extension)."""
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    image_hash = compute_image_hash(body.text.encode())
    result = extract_trial_data(body.text, page_title=body.page_title, page_url=body.page_url)

    return ExtractionResponse(
        image_hash=image_hash,
        raw_text=result.raw_text[:2000],
        service_name=result.service_name.value if result.service_name else None,
        service_name_confidence=result.service_name.confidence if result.service_name else None,
        end_date=result.end_date.value if result.end_date else None,
        end_date_confidence=result.end_date.confidence if result.end_date else None,
        price=result.price.value if result.price else None,
        price_confidence=result.price.confidence if result.price else None,
        currency=result.currency,
        trial_days=result.trial_days.value if result.trial_days else None,
        overall_confidence=result.overall_confidence,
        matched_keywords=result.matched_keywords,
    )
