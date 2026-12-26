---
name: Computer Vision
description: Build deterministic skin-tone and colour analysis with MediaPipe/OpenCV, robust CIELAB sampling and honest confidence.
---

# Computer Vision

## Activate When
- Working on T3.1/T3.2/T3.4, face/skin detection, lighting normalisation, undertone/tone classification or palette inputs.

## Read First
- `PLAYBOOK.md` section 8 Phase 3 and 8A; `docs/ai-evaluation.md`; palette data module; fixture descriptions.

## Context
- Detection is classical CV only; no custom ML training. Gemini may only phrase an explanation later and is never required for deterministic palette output.
- Confidence is an image-quality indicator, not a calibrated accuracy percentage and never random.

## Implementation Rules
- Detect face landmarks with MediaPipe, sample cheek/forehead patches, exclude eyes/lips/hair/glasses/shadow and handle no-face/multiple-faces cleanly.
- Convert pixels to CIELAB, use robust statistics (median/trimmed mean), compute ITA and undertone from a*/b*, and apply neutral white-balance where available.
- Return deterministic tone, undertone, confidence, ITA and palette; low confidence returns retake guidance instead of a guess.
- Keep manual overrides separate from detection; palette recomputation must be instant and require no Gemini call.

## Required Tools
- Python 3.12, MediaPipe, OpenCV, Pillow, NumPy, scikit-image, synthetic fixtures across the tone range, pytest.

## Validation
- Test known synthetic swatches, dark/bright lighting, no face, multiple faces, fairness across dark-to-light fixtures, and deterministic output.
- Verify manual reset restores original detection and sliders make no network/Gemini calls.

## Common Failure Cases
- Sampled region includes hair, lips or glasses.
- Returning low-confidence guesses.
- Claiming objective seasonal diagnosis.
- Importing CV libraries before they are needed or failing to document version issues.

## Definition of Done
- Deterministic service, endpoint/UI integration, fixtures/tests and honest confidence/limitations docs are complete.
