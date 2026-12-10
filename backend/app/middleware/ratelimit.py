"""Limitation des tentatives (OWASP A07, CWE-307) : force brute, bourrage d'identifiants, inscriptions en masse.

Compteur en mémoire, propre à chaque processus. Avec plusieurs workers ou plusieurs serveurs,
le remplacer par un stockage partagé (Redis, Flask-Limiter) : la logique d'appel reste la même.
"""

import threading
import time
from collections import deque


class AttemptLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def _recent(self, key: str, window: int, now: float) -> deque[float]:
        hits = self._hits.setdefault(key, deque())
        while hits and now - hits[0] > window:
            hits.popleft()
        return hits

    def retry_after(self, key: str, limit: int, window: int) -> int:
        """0 si l'action est permise, sinon le nombre de secondes à attendre."""
        now = time.monotonic()
        with self._lock:
            hits = self._recent(key, window, now)
            if len(hits) < limit:
                return 0
            return max(1, int(window - (now - hits[0])))

    def register(self, key: str, window: int) -> None:
        now = time.monotonic()
        with self._lock:
            self._recent(key, window, now).append(now)
            if len(self._hits) > 20000:  # évite une croissance sans fin sous attaque
                for stale in [k for k, v in self._hits.items() if not v or now - v[-1] > window]:
                    self._hits.pop(stale, None)

    def clear(self, key: str) -> None:
        with self._lock:
            self._hits.pop(key, None)


limiter = AttemptLimiter()
