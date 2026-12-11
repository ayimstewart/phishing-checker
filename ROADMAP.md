# Update plan

| Target | Update | How to verify it |
|---|---|---|
| Released in 1.3.0 | Replace the alert with a keyboard-accessible in-page dialog that shows the destination and matched rules. Redesign the popup to check the page on open and show a clear verdict. | The browser test detects the dialog for each blocked case. The dialog uses a modal `<dialog>`, so focus moves into it and Escape closes it. |
| Released in 1.2.1 | Check every enabled submit control on each visible password form in the toolbar popup. | The lab's normal, alternate-origin, and lookalike buttons are represented in the popup. The regression test confirms both destination origins and the lookalike warning. |
| Next patch | Exercise site-permission denial, revocation, and browser restart using Chrome’s scripting samples as an API reference. | Add repeatable tests for denied and accepted access, disabling protection, and reloading a previously protected tab. |
| Next feature release | Add an expected sign-in destination setting for legitimate cross-origin sign-in workflows. | A trusted destination on one site passes. Unlisted destinations and lookalike variants still trigger the expected warnings. |
| Detection improvements | Use the Public Suffix List to improve registered-domain comparisons. Add internationalized domain examples and test the detectable limits of standard forms. | Use local fixtures for `co.uk`, shared hosting suffixes, Unicode confusables, and script-driven sign-ins. Keep exact-origin warnings for form destinations. |
| Distribution | Prepare Chrome Web Store listing assets and submit under the owner's developer account after registration. | Upload the release ZIP, provide the permission and privacy disclosures, complete review, and verify installation from the listing. |

For each release, run the controlled browser checks, record any change in expected behavior, and update the Excel results workbook and release notes. Repeat public-page observations when refreshing the report, using read-only visits. See [related projects](RESEARCH.md) for the references behind the next updates.
