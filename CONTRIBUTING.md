# Contributing

Work on a feature branch. Inspect Git status and diff; never reset user work. Use an isolated database for tests. Make forward-only transactional migrations. Do not commit credentials, user databases, test answer keys from private production content or backups. Run `npm test` and target Docker checks before merging grading changes. Review permissions and data isolation for each new route. Update docs and require explicit approval for production deployment and payments.
