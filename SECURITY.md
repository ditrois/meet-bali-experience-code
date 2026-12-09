# Security and data boundaries

Keep customer/payment records, credentials, database exports, private source
documents and personal contact lists out of this repository and its issues.
Report suspected secret exposure privately to the repository owner.

PR/main CI uses standard GitHub-hosted Ubuntu, read-only tokens, pinned actions
and nonpersistent checkout credentials. It never uses private organization runners
or production secrets. Tests, type checking, build and the full dependency audit
are required by the final gate; no check is bypassed for publication.

The Workers test plugin disables remote binding proxies. Unit/integration tests
reset local D1 between tests and reject unmocked fetch requests. Browser tests use
the local example database/bucket and simulated payments.

This is a clean code export with independent history, not a clone or mirror of the
original private repository. Internal history and documents remain private.
