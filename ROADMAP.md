# Update plan

| Target | Update | How to verify it |
|---|---|---|
| Next patch | Exercise site-permission denial, revocation, and browser restart. Explain what happens on existing tabs when protection changes. | Add repeatable tests for denied and accepted access, disabling protection, and reloading a previously protected tab. |
| Next feature release | Add an expected sign-in destination setting for legitimate cross-origin sign-in workflows. | A trusted destination on one site passes. Unlisted destinations and lookalike variants still trigger the expected warnings. |
| Next feature release | Replace the alert with a keyboard-accessible warning that shows the destination and matched rule. | Verify focus, Escape behavior, and screen-reader output in the practice labs. |
| Detection improvements | Add internationalized domain examples and test the detectable limits of standard forms. | Use local fixtures for Unicode confusables and script-driven sign-ins. Publish which cases are covered and why. |
| Distribution | Prepare Chrome Web Store listing assets and submit under the owner's developer account after registration. | Upload the release ZIP, provide the permission and privacy disclosures, complete review, and verify installation from the listing. |

For each release, run the controlled browser checks, record any change in expected behavior, and update the results dashboard and release notes. Repeat public-page observations when refreshing the dashboard, using read-only visits.
