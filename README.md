# outsourcing-quote-helper MCP server

MCP server (Streamable HTTP, stateless) for the "외주 견적 도우미" agent, 2026 Be My Agent contest entry (team STLEE).

- Endpoint: `/mcp`, health check: `/health`
- Port: `PORT` env (default 8000 in the Dockerfile)
- Tools: match_features, list_feature_catalog, get_wage_rates, estimate_project, check_missing_info, render_quote, review_quote
- Wage basis: KOSA 2026 SW기술자 평균임금 (public data)
