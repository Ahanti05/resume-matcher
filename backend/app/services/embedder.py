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
    """Runs the all-MiniLM-L6-v2 sentence-transformers model through ONNX (fastembed).

    Loaded once at app startup. Uses much less memory than PyTorch.
    """

    def __init__(self, model_name: str = "all-MiniLM-L6-v2") -> None:
        if "/" not in model_name:
            model_name = f"sentence-transformers/{model_name}"
        self.model_name = model_name
        self._model = None

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    def load(self) -> None:
        if self._model is None:
            from fastembed import TextEmbedding

            self._model = TextEmbedding(model_name=self.model_name)

    def cosine_similarity(self, text_a: str, text_b: str) -> float:
        if self._model is None:
            self.load()

        vec_a, vec_b = [
            np.asarray(v, dtype=np.float32)
            for v in self._model.embed([text_a, text_b])
        ]
        norm = np.linalg.norm(vec_a) * np.linalg.norm(vec_b)
        if norm == 0:
            return 0.0
        raw_sim = float(np.dot(vec_a, vec_b) / norm)
        return float(np.clip(raw_sim, 0.0, 1.0))