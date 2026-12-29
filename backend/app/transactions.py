"""One way to run a Firestore transaction when several people act at once."""

from __future__ import annotations

import random
import time
from collections.abc import Callable

from google.api_core.exceptions import Aborted
from google.cloud import firestore
from google.cloud.firestore import Client, Transaction

from app.errors import AppError

ROUNDS = 8


def run_transaction[T](db: Client, work: Callable[[Transaction], T]) -> T:
    """Run ``work`` atomically, retrying when another transaction got in the way.

    Firestore's own retry starts again at once and does not cover reads, so two
    simultaneous purchases could keep blocking each other. A short random wait
    lets one of them finish. An aborted transaction has written nothing.
    """
    for round_number in range(ROUNDS):
        try:
            return firestore.transactional(work)(db.transaction(max_attempts=1))
        except Aborted:
            pass
        except ValueError as exc:
            # The library wraps the last Aborted commit in a ValueError.
            if not isinstance(exc.__cause__, Aborted):
                raise
        time.sleep(random.uniform(0.02, 0.1 * (round_number + 1)))  # noqa: S311
    raise AppError(503, "busy", "This is busy right now. Nothing was charged. Please try again.")
