# OAuth quizzes

Multiple-choice quizzes on OAuth 2.0, from the basics to the details:

- **OAuth basics** (`intro.html`): the four roles, what OAuth is for, public and confidential clients, scopes and consent, and which grant to use.
- **Token basics** (`basics.html`): opaque tokens and JWTs, how a JWT is built, and the standard claims.
- **Browser flow** (`index.html`): how a browser app gets, scopes and keeps access tokens: PKCE, `state`, resource indicators (`aud`), silent auth with `prompt=none`, `postMessage` and token storage.
- **Client authentication** (`client-auth.html`): how confidential clients prove who they are at the token endpoint: `client_secret_basic`, `client_secret_post`, `client_secret_jwt`, `private_key_jwt` and mutual TLS.
- **Tokens in practice** (`tokens.html`): validating tokens, introspection, ID vs access tokens, refresh and revocation.

Live: https://ziggy-az.github.io/oauth-quiz/

Static pages sharing `quiz.js` and `quiz.css`, no dependencies. Answers stay in your browser.
