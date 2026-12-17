from typing import Protocol
import numpy as np


class EmbedderProtocol(Protocol):
    """Interface for text embedding similarity computation."""

    model_name: str
    is_loaded: bool

    def cosine_similarity(self, text_a: str, text_b: str) -> float:
        """Return cosine similarity clipped to [0.0, 1.0]."""
        ...


class SentenceTransformerEmbedder:
    """Wrapper around sentence-transformers loaded once at app startup."""

    def __init__(self, model_name: str = "all-MiniLM-L6-v2") -> None:
        self.model_name = model_name
        self._model = None

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    def load(self) -> None:
        if self._model is None:
            from sentence_transformers import SentenceTransformer

            self._model = SentenceTransformer(self.model_name)

    def cosine_similarity(self, text_a: str, text_b: str) -> float:
        if self._model is None:
            self.load()

        embeddings = self._model.encode(
            [text_a, text_b],
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False,
        )
        vec_a = embeddings[0]
        vec_b = embeddings[1]
        raw_sim = float(np.dot(vec_a, vec_b))
        return float(np.clip(raw_sim, 0.0, 1.0))
