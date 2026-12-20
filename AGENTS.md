# Repository guidance

For pond changes follow `.github/workflows/profile-checks.yml`: install pond requirements and FFmpeg, run `python -m unittest discover -s pond -v` and `bash pond/smoke_export.sh`. Check changed browser scripts and preview artwork. Keep project claims tied to evidence.
Define an observable completion criterion before a behavior change. Use a small regression test or a real interaction when it provides meaningful evidence. Report checks actually run and any blockers; do not weaken checks to obtain a pass.

Keep persistent instructions limited to project facts, constraints and commands that are not reliably discoverable. Put enforceable requirements in tests or CI, and read detailed documentation only when relevant.
