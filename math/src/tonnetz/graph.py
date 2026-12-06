"""Tonnetz grafında uzaklıklar ve çap."""

from __future__ import annotations

from collections import deque

from .core import Tonnetz


def distances_from(t: Tonnetz, x: int) -> list[int]:
    """x düğümünden bütün düğümlere en kısa yol uzunlukları (BFS)."""
    dist = [-1] * t.N
    dist[x % t.N] = 0
    queue = deque([x % t.N])
    while queue:
        u = queue.popleft()
        for v in t.neighbors(u):
            if dist[v] < 0:
                dist[v] = dist[u] + 1
                queue.append(v)
    return dist


def diameter(t: Tonnetz) -> int:
    """Grafın çapı: iki düğüm arasındaki en büyük en kısa yol uzunluğu."""
    # Graf ötelemeler altında simetriktir, tek kaynaktan BFS yeter.
    return max(distances_from(t, 0))
