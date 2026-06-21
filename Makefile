.PHONY: tokens
tokens: ## Regenerate WoojTokens.swift + tokens.css from tokens.json
	@node build.mjs
