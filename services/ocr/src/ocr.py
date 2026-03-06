"""OCR processing using Google Cloud Vision API."""

import hashlib
import io
from google.cloud import vision


def compute_image_hash(image_bytes: bytes) -> str:
    """SHA256 hash of image content for deduplication."""
    return hashlib.sha256(image_bytes).hexdigest()


async def extract_text_from_image(image_bytes: bytes) -> tuple[str, float]:
    """
    Send image to Google Cloud Vision and return extracted text + confidence.

    Returns:
        tuple of (extracted_text, average_confidence)
    """
    client = vision.ImageAnnotatorClient()

    image = vision.Image(content=image_bytes)
    response = client.text_detection(image=image)

    if response.error.message:
        raise RuntimeError(f"Vision API error: {response.error.message}")

    if not response.text_annotations:
        return ("", 0.0)

    # First annotation is the full text
    full_text = response.text_annotations[0].description

    # Compute average confidence from individual word detections
    confidences = []
    for page in response.full_text_annotation.pages:
        for block in page.blocks:
            confidences.append(block.confidence)

    avg_confidence = sum(confidences) / len(confidences) if confidences else 0.5

    return (full_text, round(avg_confidence, 2))
